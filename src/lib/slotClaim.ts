import { pool } from "@/lib/db";
import { decideSlot, isAbandonedOnline, normalizeSlotLabel, SlotBooking, SlotInput } from "@/lib/slotCapacity";

type BookingInsert = {
  user_id: string;
  vehicle_id: string | null;
  location_snapshot: unknown;
  vehicle_snapshot: unknown;
  services: unknown;
  schedule_date: string;
  schedule_time: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  idempotency_key: string | null;
};

function activeSlots(rows: { id: string; slot_time?: string; max_capacity?: number }[]) {
  const seen = new Set<string>();
  const slots: SlotInput[] = [];
  for (const row of rows) {
    const slotTime = String(row.slot_time || "").trim();
    const key = slotTime.toLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    slots.push({ id: row.id, slotTime, maxCapacity: row.max_capacity ?? 2, isActive: true });
  }
  return slots;
}

export async function insertWithinCapacity(row: BookingInsert) {
  if (!process.env.DATABASE_URL) return { fallback: true as const };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      `${row.schedule_date}|${normalizeSlotLabel(row.schedule_time)}`,
    ]);

    const slotRows = await client.query(
      "SELECT id, slot_time, max_capacity FROM public.booking_slots WHERE is_active = true ORDER BY id"
    );
    const bookingRows = await client.query(
      `SELECT id, schedule_time, status, payment_method, payment_status, created_at
       FROM public.bookings WHERE schedule_date = $1`,
      [row.schedule_date]
    );
    const bookings: SlotBooking[] = bookingRows.rows.map((item: any) => ({
      id: item.id,
      scheduleTime: String(item.schedule_time || ""),
      status: String(item.status || ""),
      paymentMethod: item.payment_method,
      paymentStatus: item.payment_status,
      createdAt: item.created_at,
    }));
    const staleIds = bookings.filter((item) => item.id && isAbandonedOnline(item)).map((item) => item.id);
    if (staleIds.length) {
      await client.query(
        "UPDATE public.bookings SET status = 'cancelled', updated_at = now() WHERE id = ANY($1::uuid[])",
        [staleIds]
      );
      for (const item of bookings) {
        if (staleIds.includes(item.id)) item.status = "cancelled";
      }
    }

    const slots = activeSlots(slotRows.rows);
    const decision = decideSlot(slots, bookings, row.schedule_time);
    if (!decision.ok) {
      await client.query("ROLLBACK");
      return { fallback: false as const, error: decision.error, status: 409 };
    }

    const inserted = await client.query(
      `INSERT INTO public.bookings (
        user_id, vehicle_id, location_snapshot, vehicle_snapshot, services,
        schedule_date, schedule_time, payment_method, payment_status,
        subtotal, discount, total, status, idempotency_key
      ) VALUES (
        $1, $2, $3::jsonb, $4::jsonb, $5::jsonb,
        $6, $7, $8, $9, $10, $11, $12, $13, $14
      ) RETURNING id, user_id, status, payment_status, total, created_at, schedule_date, schedule_time`,
      [
        row.user_id,
        row.vehicle_id,
        JSON.stringify(row.location_snapshot ?? null),
        JSON.stringify(row.vehicle_snapshot ?? null),
        JSON.stringify(row.services ?? []),
        row.schedule_date,
        decision.slot.slotTime,
        row.payment_method,
        row.payment_status,
        row.subtotal,
        row.discount,
        row.total,
        row.status,
        row.idempotency_key,
      ]
    );
    await client.query("COMMIT");
    return { fallback: false as const, booking: inserted.rows[0] };
  } catch (err: any) {
    try { await client.query("ROLLBACK"); } catch { /* already closed */ }
    if (err?.code === "23505") return { fallback: false as const, duplicate: true as const };
    const msg = String(err?.message || "");
    const isPoolOrConnErr =
      !process.env.DATABASE_URL ||
      ["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "53300", "XX000"].includes(err?.code) ||
      /max client|session mode|EMAXCONNSESSION|timeout/i.test(msg);
    if (isPoolOrConnErr) {
      console.warn("[slotClaim] Falling back to Supabase REST due to PG pool/conn error:", msg);
      return { fallback: true as const };
    }
    return { fallback: false as const, error: err.message || "Could not save the booking", status: 500 };
  } finally {
    client.release();
  }
}
