import { supabaseAdmin } from "@/lib/supabase";
import { notifyBookingEvent, notifyProviderIds, notifyActiveTechniciansNewBooking } from "@/lib/notifications";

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

async function isAutoAcceptEnabled(): Promise<boolean> {
  try {
    const { data } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "auto_accept_enabled")
      .maybeSingle();
    if (data?.value === undefined || data?.value === null) return true;
    return Boolean(data.value);
  } catch {
    return true;
  }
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

    const autoAcceptEnabled = await isAutoAcceptEnabled();

    // Condition: auto-accept enabled in Admin Panel AND ONLY 1 technician available
    if (autoAcceptEnabled && providers.length === 1) {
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

      // 4. Send notifications and push (awaited so serverless does not terminate early)
      try {
        const jobs: Promise<unknown>[] = [];
        if (updatedBooking.user_id) {
          jobs.push(
            notifyBookingEvent(updatedBooking.user_id, "TECHNICIAN_ASSIGNED", bookingId, {
              techName: soleTechnician.name,
            })
          );
        }
        jobs.push(
          notifyProviderIds(soleTechnician.id, "NEW_JOB_ASSIGNED", bookingId, {
            techName: soleTechnician.name,
            vehicle: vehicleInfo,
            bookingId,
          })
        );
        await Promise.allSettled(jobs);
      } catch (notifErr) {
        console.warn("[AutoAssign notification error]:", notifErr);
      }
    } else if (providers.length >= 1) {
      // Multiple technicians OR auto-accept disabled: notify all active technicians that a new booking is available to accept
      try {
        const vehicleInfo = [booking.vehicle_snapshot?.make, booking.vehicle_snapshot?.model].filter(Boolean).join(" ");
        await notifyActiveTechniciansNewBooking(bookingId, {
          vehicle: vehicleInfo,
          bookingId,
        });
      } catch (broadcastErr) {
        console.warn("[Broadcast available booking error]:", broadcastErr);
      }
    } else {
      // No active online technicians: alert admins so booking can be manually dispatched
      try {
        const { data: admins } = await supabaseAdmin
          .from("users")
          .select("id")
          .eq("role", "admin");
        if (admins && admins.length > 0) {
          const vehicleInfo = [booking.vehicle_snapshot?.make, booking.vehicle_snapshot?.model].filter(Boolean).join(" ");
          await Promise.allSettled(
            admins.map((admin) =>
              notifyBookingEvent(admin.id, "SYSTEM_ALERT", bookingId, {
                title: "No Technicians Online",
                body: `New booking ${vehicleInfo ? `(${vehicleInfo}) ` : ""}needs manual assignment — 0 technicians online.`,
                actionUrl: `/bookings/${bookingId}`,
                idempotencyKey: `NO_TECH_ALERT:${bookingId}:${admin.id}`,
              })
            )
          );
        }
      } catch (adminErr) {
        console.warn("[No-technician admin alert error]:", adminErr);
      }
    }
  } catch (err) {
    console.error("[AutoAssign error]:", err);
  }
}
