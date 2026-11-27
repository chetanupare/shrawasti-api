import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireProviderUser } from "@/lib/auth";
import { isOpenForTechnician } from "@/lib/jobAccept";

function jobView(booking: any, customer: { name?: string | null; phone?: string | null } | null, mine: boolean) {
  return {
    id: booking.id,
    userId: booking.user_id,
    customerName: customer?.name || "",
    customerPhone: mine ? customer?.phone || "" : "",
    locationSnapshot: booking.location_snapshot,
    vehicleSnapshot: booking.vehicle_snapshot,
    services: booking.services,
    scheduleDate: booking.schedule_date,
    scheduleTime: booking.schedule_time,
    paymentMethod: booking.payment_method,
    paymentStatus: booking.payment_status,
    subtotal: booking.subtotal,
    discount: booking.discount,
    total: booking.total,
    status: booking.status,
    assignedProviderId: booking.assigned_provider_id,
    serviceProof: booking.service_proof || null,
    createdAt: booking.created_at,
    updatedAt: booking.updated_at,
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, status: authStatus, provider } = await requireProviderUser(request);
    if (authError || !provider) {
      return NextResponse.json({ error: authError }, { status: authStatus });
    }

    const { id } = await params;
    const { data: booking, error } = await supabaseAdmin.from("bookings").select("*").eq("id", id).maybeSingle();
    if (error || !booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

    const mine = booking.assigned_provider_id === provider.id;
    const open = isOpenForTechnician(booking);
    if (!mine && !open) return NextResponse.json({ error: "This job is not yours" }, { status: 403 });

    const { data: customer } = await supabaseAdmin
      .from("users")
      .select("name, phone")
      .eq("id", booking.user_id)
      .maybeSingle();

    return NextResponse.json({ job: jobView(booking, customer, mine) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
