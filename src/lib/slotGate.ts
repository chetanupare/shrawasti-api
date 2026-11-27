import { supabaseAdmin } from "@/lib/supabase";
import { decideSlot, isAbandonedOnline, isOverCapacity, SlotBooking, SlotInput, withAvailability } from "@/lib/slotCapacity";

function activeSlots(rows: { id: string; slot_time?: string; max_capacity?: number }[]) {
  const seen = new Set<string>();
  const slots: SlotInput[] = [];
  for (const row of rows) {
    const slotTime = String(row.slot_time || "").trim();
    const key = slotTime.toLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    slots.push({
      id: row.id,
      slotTime,
      maxCapacity: row.max_capacity ?? 2,
      isActive: true,
    });
  }
  return slots;
}

export async function evaluateSchedule(date: string, scheduleTime?: string) {
  const { data: slotRows, error: slotError } = await supabaseAdmin
    .from("booking_slots")
    .select("id, slot_time, max_capacity, is_active")
    .eq("is_active", true)
    .order("id", { ascending: true });

  if (slotError) throw new Error(slotError.message);

  const slots = activeSlots(slotRows || []);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const closed = withAvailability(slots, []).map((slot) => ({ ...slot, remaining: 0, isAvailable: false }));
    return {
      slots: closed,
      decision: scheduleTime ? { ok: false as const, error: "This arrival window is not open." } : null,
      overCapacity: false,
    };
  }

  const { data: bookingRows, error: bookingError } = await supabaseAdmin
    .from("bookings")
    .select("id, schedule_time, status, payment_method, payment_status, created_at")
    .eq("schedule_date", date);

  if (bookingError) throw new Error(bookingError.message);

  const bookings: SlotBooking[] = (bookingRows || []).map((row) => ({
    id: row.id,
    scheduleTime: String(row.schedule_time || ""),
    status: String(row.status || ""),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
  }));

  const staleIds = bookings.filter((row) => row.id && isAbandonedOnline(row)).map((row) => row.id as string);
  if (staleIds.length) {
    await supabaseAdmin.from("bookings").update({
      status: "cancelled",
      updated_at: new Date().toISOString(),
    }).in("id", staleIds);
    for (const row of bookings) {
      if (row.id && staleIds.includes(row.id)) row.status = "cancelled";
    }
  }

  return {
    slots: withAvailability(slots, bookings),
    decision: scheduleTime ? decideSlot(slots, bookings, scheduleTime) : null,
    overCapacity: scheduleTime ? isOverCapacity(slots, bookings, scheduleTime) : false,
  };
}
