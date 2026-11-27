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
  if (!value) return "";
  let s = String(value).trim().toLowerCase();
  s = s.replace(/[\u2012\u2013\u2014\u2015]/g, "-");
  s = s.replace(/\s+/g, " ");

  const parts = s.split("-").map((p) => p.trim());
  const formatPart = (p: string) => {
    const m = p.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
    if (!m) return p;
    const hour = parseInt(m[1], 10);
    const min = m[2] || "00";
    const mer = (m[3] || "").toLowerCase();
    const hh = String(hour).padStart(2, "0");
    return mer ? `${hh}:${min} ${mer}` : `${hh}:${min}`;
  };

  return parts.map(formatPart).join(" - ");
}

export function slotMatches(slotLabelA: string, slotLabelB: string) {
  const normA = normalizeSlotLabel(slotLabelA);
  const normB = normalizeSlotLabel(slotLabelB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const startA = normA.split("-")[0].trim();
  const startB = normB.split("-")[0].trim();
  return startA === startB;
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
  const activeBookings = bookings.filter((b) => holdsSlot(b));

  return slots.map((slot) => {
    const capacity = Math.max(0, Number(slot.maxCapacity) || 0);
    const booked = activeBookings.filter((b) => slotMatches(slot.slotTime, b.scheduleTime)).length;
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
    (slot) => slot.isActive && slotMatches(slot.slotTime, scheduleTime)
  );
  if (!match) return { ok: false as const, error: "This arrival window is not open." };
  if (!match.isAvailable) return { ok: false as const, error: "This arrival window is full." };
  return { ok: true as const, slot: match };
}

export function isOverCapacity(slots: SlotInput[], bookings: SlotBooking[], scheduleTime: string) {
  const match = withAvailability(slots, bookings).find(
    (slot) => slotMatches(slot.slotTime, scheduleTime)
  );
  return !!match && match.booked > match.maxCapacity;
}
