import { supabaseAdmin } from "@/lib/supabase";
import { decideSlot, isAbandonedOnline, isOverCapacity, SlotBooking, SlotInput, withAvailability } from "@/lib/slotCapacity";

function getIstNow() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  const dateIso = ist.toISOString().slice(0, 10);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return { dateIso, minutes };
}

function parseTimeMinutes(part: string): number | null {
  const match = part.trim().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = match[3].toLowerCase();
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

function isSlotPassed(date: string, slotTime: string): boolean {
  const { dateIso: todayIst, minutes: nowIstMinutes } = getIstNow();
  if (date < todayIst) return true;
  if (date > todayIst) return false;

  const parts = slotTime.split(/[-–—]/);
  const endMinutes = parts.length > 1 ? parseTimeMinutes(parts[1]) : null;
  const startMinutes = parseTimeMinutes(parts[0] || slotTime);
  const cutoff = endMinutes ?? startMinutes;
  if (cutoff === null) return false;
  return nowIstMinutes >= cutoff;
}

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

  const availability = withAvailability(slots, bookings).map((slot) => {
    if (isSlotPassed(date, slot.slotTime)) {
      return { ...slot, remaining: 0, isAvailable: false };
    }
    return slot;
  });

  let decision = scheduleTime ? decideSlot(slots, bookings, scheduleTime) : null;
  if (decision && decision.ok && scheduleTime && isSlotPassed(date, scheduleTime)) {
    decision = { ok: false as const, error: "This arrival window has already passed." };
  }

  return {
    slots: availability,
    decision,
    overCapacity: scheduleTime ? isOverCapacity(slots, bookings, scheduleTime) : false,
  };
}
