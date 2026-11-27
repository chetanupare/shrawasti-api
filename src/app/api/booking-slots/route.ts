import { NextResponse } from "next/server";
import { evaluateSchedule } from "@/lib/slotGate";

export async function GET(request: Request) {
  try {
    const date = new URL(request.url).searchParams.get("date") || "";
    const { slots } = await evaluateSchedule(date);
    return NextResponse.json({
      slots: slots.map((slot) => ({
        id: slot.id,
        slotTime: slot.slotTime,
        maxCapacity: slot.maxCapacity,
        booked: slot.booked,
        remaining: slot.remaining,
        isAvailable: slot.isAvailable,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
