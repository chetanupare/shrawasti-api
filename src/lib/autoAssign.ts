import { supabaseAdmin } from "@/lib/supabase";
import { notifyBookingEvent, notifyActiveTechniciansNewBooking } from "@/lib/notifications";

/**
 * Checks if there is only 1 active & online technician available,
 * and if so, automatically assigns the booking to them after 2 seconds.
 */
export async function scheduleAutoAssign(bookingId: string) {
  const runner = async () => {
    // 2-second delay as requested by user
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await autoAssignIfSingleTechnician(bookingId);
  };

  try {
    const { after } = require("next/server");
    if (typeof after === "function") {
      after(runner);
      return;
    }
  } catch {}

  // Fallback timer if after() is unavailable
  setTimeout(runner, 2000);
}

export async function autoAssignIfSingleTechnician(bookingId: string) {
  try {
    // 1. Fetch current booking to ensure it is still unassigned and valid
    const { data: booking, error: bErr } = await supabaseAdmin
      .from("bookings")
      .select("id, user_id, status, assigned_provider_id, payment_method, payment_status, vehicle_snapshot")
      .eq("id", bookingId)
      .maybeSingle();

    if (bErr || !booking) return;

    // Concurrency / state guard: if already assigned or cancelled, do not re-assign
    if (booking.assigned_provider_id) return;
    if (booking.status === "cancelled") return;

    // Booking must be confirmed, paid, or cash on arrival
    const isConfirmed = booking.status === "confirmed";
    const isPaid = booking.payment_status === "paid";
    const isCash = ["cash", "after_service"].includes(String(booking.payment_method || "").toLowerCase());
    if (!isConfirmed && !isPaid && !isCash) return;

    // 2. Query available technicians (status active, and not offline)
    const { data: providers, error: pErr } = await supabaseAdmin
      .from("providers")
      .select("id, name, phone, status, is_online")
      .eq("status", "active")
      .neq("is_online", false);

    if (pErr || !providers) return;

    // Condition: ONLY 1 technician available
    if (providers.length === 1) {
      const soleTechnician = providers[0];

      // 3. Atomically assign booking to the sole technician
      const { data: updatedBooking, error: assignErr } = await supabaseAdmin
        .from("bookings")
        .update({
          assigned_provider_id: soleTechnician.id,
          status: "accepted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", bookingId)
        .is("assigned_provider_id", null) // concurrency protection
        .select()
        .maybeSingle();

      if (assignErr || !updatedBooking) return;

      const vehicleInfo = [booking.vehicle_snapshot?.make, booking.vehicle_snapshot?.model].filter(Boolean).join(" ");

      console.log(`[AutoAssign] Auto-assigned booking ${bookingId} to sole technician ${soleTechnician.name} (${soleTechnician.id})`);

      // 4. Send notifications and push
      try {
        // Customer notification
        if (updatedBooking.user_id) {
          notifyBookingEvent(updatedBooking.user_id, "TECHNICIAN_ASSIGNED", bookingId, {
            techName: soleTechnician.name,
          });
        }

        // Technician push notification (by provider ID)
        notifyBookingEvent(soleTechnician.id, "NEW_JOB_ASSIGNED", bookingId, {
          techName: soleTechnician.name,
          vehicle: vehicleInfo,
          bookingId,
        });

        // Also if technician has a user record with their phone, notify that user ID as well
        const cleanPhone = (soleTechnician.phone || "").replace(/\D/g, "");
        if (cleanPhone.length >= 10) {
          const last10 = cleanPhone.slice(-10);
          const { data: userRecord } = await supabaseAdmin
            .from("users")
            .select("id")
            .ilike("phone", `%${last10}%`)
            .maybeSingle();

          if (userRecord && userRecord.id !== soleTechnician.id) {
            notifyBookingEvent(userRecord.id, "NEW_JOB_ASSIGNED", bookingId, {
              techName: soleTechnician.name,
              vehicle: vehicleInfo,
              bookingId,
            });
          }
        }
      } catch (notifErr) {
        console.warn("[AutoAssign notification error]:", notifErr);
      }
    } else if (providers.length > 1) {
      // Multiple technicians available: notify all active technicians that a new booking is available to accept
      try {
        const vehicleInfo = [booking.vehicle_snapshot?.make, booking.vehicle_snapshot?.model].filter(Boolean).join(" ");
        await notifyActiveTechniciansNewBooking(bookingId, {
          vehicle: vehicleInfo,
          bookingId,
        });
      } catch (broadcastErr) {
        console.warn("[Broadcast available booking error]:", broadcastErr);
      }
    }
  } catch (err) {
    console.error("[AutoAssign error]:", err);
  }
}
