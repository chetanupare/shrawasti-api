export type SlotInput = {
  id: string;
  slotTime: string;
  maxCapacity: number;
  isActive?: boolean;
};

export type SlotBooking = {
  id?: string;
  scheduleTime: string;
  status: string;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  createdAt?: string | null;
};

export const ONLINE_HOLD_MS = 15 * 60 * 1000;

const ONLINE_METHODS = new Set(["online", "card", "upi"]);

export function isAbandonedOnline(booking: SlotBooking, now = Date.now()) {
  const status = String(booking.status || "").trim().toLowerCase();
  if (status !== "pending") return false;
  if (!ONLINE_METHODS.has(String(booking.paymentMethod || "").trim().toLowerCase())) return false;
  if (String(booking.paymentStatus || "").trim().toLowerCase() === "paid") return false;
  const created = new Date(booking.createdAt || "").getTime();
  return Number.isFinite(created) && now - created > ONLINE_HOLD_MS;
}

export function normalizeSlotLabel(value: string) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function holdsSlot(booking: SlotBooking | string | null | undefined, now = Date.now()) {
  if (typeof booking === "string" || booking == null) {
    const value = String(booking || "").trim().toLowerCase();
    return value !== "cancelled" && value !== "canceled";
  }
  const value = String(booking.status || "").trim().toLowerCase();
  if (value === "cancelled" || value === "canceled") return false;
  if (isAbandonedOnline(booking, now)) return false;
  return true;
}

export function withAvailability(slots: SlotInput[], bookings: SlotBooking[]) {
  const counts = new Map<string, number>();
  for (const booking of bookings) {
    if (!holdsSlot(booking)) continue;
    const key = normalizeSlotLabel(booking.scheduleTime);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return slots.map((slot) => {
    const capacity = Math.max(0, Number(slot.maxCapacity) || 0);
    const booked = counts.get(normalizeSlotLabel(slot.slotTime)) || 0;
    const active = slot.isActive !== false;
    const remaining = Math.max(0, capacity - booked);
    return {
      id: slot.id,
      slotTime: slot.slotTime,
      maxCapacity: capacity,
      isActive: active,
      booked,
      remaining,
      isAvailable: active && remaining > 0,
    };
  });
}

export function decideSlot(slots: SlotInput[], bookings: SlotBooking[], scheduleTime: string) {
  const match = withAvailability(slots, bookings).find(
    (slot) => slot.isActive && normalizeSlotLabel(slot.slotTime) === normalizeSlotLabel(scheduleTime)
  );
  if (!match) return { ok: false as const, error: "This arrival window is not open." };
  if (!match.isAvailable) return { ok: false as const, error: "This arrival window is full." };
  return { ok: true as const, slot: match };
}

export function isOverCapacity(slots: SlotInput[], bookings: SlotBooking[], scheduleTime: string) {
  const match = withAvailability(slots, bookings).find(
    (slot) => normalizeSlotLabel(slot.slotTime) === normalizeSlotLabel(scheduleTime)
  );
  return !!match && match.booked > match.maxCapacity;
}
