import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdminResponse } from "@/lib/adminGuard";
import { FAST2SMS_BOOKING_CONFIG } from "@/lib/fast2sms";

const AUTO_ACCEPT_KEY = "auto_accept_enabled";
const WHATSAPP_BOOKING_ENABLED_KEY = "whatsapp_booking_enabled";
const WHATSAPP_BOOKING_MESSAGE_ID_KEY = "whatsapp_booking_message_id";

function parseSettingsRows(rows: Array<{ key: string; value: unknown; updated_at?: string | null }>) {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const autoRow = byKey.get(AUTO_ACCEPT_KEY);
  const waEnabledRow = byKey.get(WHATSAPP_BOOKING_ENABLED_KEY);
  const waMsgRow = byKey.get(WHATSAPP_BOOKING_MESSAGE_ID_KEY);

  const autoAcceptEnabled =
    autoRow?.value === undefined || autoRow?.value === null ? true : Boolean(autoRow.value);
  const whatsappBookingEnabled =
    waEnabledRow?.value === undefined || waEnabledRow?.value === null ? true : Boolean(waEnabledRow.value);
  const whatsappBookingMessageId =
    typeof waMsgRow?.value === "string" && waMsgRow.value.trim()
      ? waMsgRow.value.trim()
      : FAST2SMS_BOOKING_CONFIG.MESSAGE_ID;

  const updatedAt =
    autoRow?.updated_at || waEnabledRow?.updated_at || waMsgRow?.updated_at || null;

  return {
    autoAcceptEnabled,
    whatsappBookingEnabled,
    whatsappBookingMessageId,
    updatedAt,
  };
}

export async function GET(request: Request) {
  const denied = await requireAdminResponse(request);
  if (denied) return denied;

  try {
    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("key, value, updated_at")
      .in("key", [
        AUTO_ACCEPT_KEY,
        WHATSAPP_BOOKING_ENABLED_KEY,
        WHATSAPP_BOOKING_MESSAGE_ID_KEY,
      ]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(parseSettingsRows(data || []));
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdminResponse(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const now = new Date().toISOString();
    const upserts: Array<{ key: string; value: unknown; updated_at: string }> = [];

    if (body?.autoAcceptEnabled !== undefined) {
      if (typeof body.autoAcceptEnabled !== "boolean") {
        return NextResponse.json(
          { error: "autoAcceptEnabled must be a boolean" },
          { status: 400 }
        );
      }
      upserts.push({ key: AUTO_ACCEPT_KEY, value: body.autoAcceptEnabled, updated_at: now });
    }

    if (body?.whatsappBookingEnabled !== undefined) {
      if (typeof body.whatsappBookingEnabled !== "boolean") {
        return NextResponse.json(
          { error: "whatsappBookingEnabled must be a boolean" },
          { status: 400 }
        );
      }
      upserts.push({
        key: WHATSAPP_BOOKING_ENABLED_KEY,
        value: body.whatsappBookingEnabled,
        updated_at: now,
      });
    }

    if (body?.whatsappBookingMessageId !== undefined) {
      const msgId = String(body.whatsappBookingMessageId || "").trim();
      if (!msgId || !/^[a-zA-Z0-9_-]{1,64}$/.test(msgId)) {
        return NextResponse.json(
          { error: "whatsappBookingMessageId must be a valid non-empty template ID" },
          { status: 400 }
        );
      }
      upserts.push({
        key: WHATSAPP_BOOKING_MESSAGE_ID_KEY,
        value: msgId,
        updated_at: now,
      });
    }

    if (upserts.length === 0) {
      return NextResponse.json(
        { error: "At least one valid setting field is required" },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from("app_settings")
      .upsert(upserts, { onConflict: "key" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: refreshed } = await supabaseAdmin
      .from("app_settings")
      .select("key, value, updated_at")
      .in("key", [
        AUTO_ACCEPT_KEY,
        WHATSAPP_BOOKING_ENABLED_KEY,
        WHATSAPP_BOOKING_MESSAGE_ID_KEY,
      ]);

    return NextResponse.json({
      success: true,
      ...parseSettingsRows(refreshed || []),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
