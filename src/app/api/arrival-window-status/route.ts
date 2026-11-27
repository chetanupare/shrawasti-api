import { NextResponse } from "next/server";
import { evaluateSchedule } from "@/lib/slotGate";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || new Date().toISOString().split("T")[0];
    const { slots } = await evaluateSchedule(date);

    const windows = slots.map((slot) => ({
      id: slot.id,
      slotTime: slot.slotTime,
      maxCapacity: slot.maxCapacity,
      booked: slot.booked,
      remaining: slot.remaining,
      isAvailable: slot.isAvailable,
      status: !slot.isActive ? "inactive" : slot.remaining <= 0 ? "full" : "available",
    }));

    return NextResponse.json(
      {
        date,
        windows,
        slots: windows,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Could not fetch arrival window status" },
      { status: 500 }
    );
  }
}
