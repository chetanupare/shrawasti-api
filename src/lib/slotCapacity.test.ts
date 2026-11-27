import assert from "node:assert/strict";
import test from "node:test";
import { decideSlot, isAbandonedOnline, isOverCapacity, withAvailability } from "./slotCapacity";

const slots = [
  { id: "a", slotTime: "09:00 AM - 11:00 AM", maxCapacity: 2, isActive: true },
  { id: "b", slotTime: "11:00 AM - 01:00 PM", maxCapacity: 2, isActive: true },
  { id: "c", slotTime: "Closed window", maxCapacity: 2, isActive: false },
];

test("a full window stays closed when pending and confirmed bookings use every seat", () => {
  const bookings = [
    { scheduleTime: "09:00 AM - 11:00 AM", status: "confirmed" },
    { scheduleTime: "09:00 am - 11:00 am", status: "confirmed" },
    { scheduleTime: "09:00 AM - 11:00 AM", status: "pending" },
  ];
  const [morning] = withAvailability(slots, bookings);
  assert.equal(morning.booked, 3);
  assert.equal(morning.remaining, 0);
  assert.equal(morning.isAvailable, false);
  assert.deepEqual(decideSlot(slots, bookings, "09:00 AM - 11:00 AM"), {
    ok: false,
    error: "This arrival window is full.",
  });
  assert.equal(isOverCapacity(slots, bookings, "09:00 AM - 11:00 AM"), true);
  assert.equal(isOverCapacity(slots, bookings.slice(0, 2), "09:00 AM - 11:00 AM"), false);
});

test("a cancelled booking does not take a seat", () => {
  const bookings = [
    { scheduleTime: "11:00 AM - 01:00 PM", status: "confirmed" },
    { scheduleTime: "11:00 AM - 01:00 PM", status: "cancelled" },
  ];
  const afternoon = withAvailability(slots, bookings)[1];
  assert.equal(afternoon.remaining, 1);
  assert.equal(afternoon.isAvailable, true);
  assert.equal(decideSlot(slots, bookings, "11:00 AM - 01:00 PM").ok, true);
});

test("an unpaid online booking releases its seat after 15 minutes", () => {
  const old = new Date(Date.now() - 16 * 60 * 1000).toISOString();
  const fresh = new Date().toISOString();
  const bookings = [
    { scheduleTime: "09:00 AM - 11:00 AM", status: "pending", paymentMethod: "online", paymentStatus: "pending", createdAt: old },
    { scheduleTime: "09:00 AM - 11:00 AM", status: "pending", paymentMethod: "cash", paymentStatus: "pending", createdAt: old },
    { scheduleTime: "09:00 AM - 11:00 AM", status: "pending", paymentMethod: "online", paymentStatus: "paid", createdAt: old },
    { scheduleTime: "09:00 AM - 11:00 AM", status: "pending", paymentMethod: "upi", paymentStatus: "pending", createdAt: fresh },
  ];
  assert.equal(isAbandonedOnline(bookings[0]), true);
  assert.equal(isAbandonedOnline(bookings[1]), false);
  const morning = withAvailability(slots, bookings)[0];
  assert.equal(morning.booked, 3);
  assert.equal(morning.remaining, 0);
});

test("a time that is not an open window is rejected", () => {
  assert.deepEqual(decideSlot(slots, [], "08:00 AM - 09:00 AM"), {
    ok: false,
    error: "This arrival window is not open.",
  });
  assert.deepEqual(decideSlot(slots, [], "Closed window"), {
    ok: false,
    error: "This arrival window is not open.",
  });
});
