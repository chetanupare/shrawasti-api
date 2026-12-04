import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdminResponse } from "@/lib/adminGuard";
import {
  WHATSAPP_TEMPLATE_REGISTRY,
  getAllAppSettingKeysForWhatsApp,
  parseWhatsAppTemplateSettingsRows,
  type WhatsAppTemplateKey,
} from "@/lib/fast2sms";

const AUTO_ACCEPT_KEY = "auto_accept_enabled";

function parseSettingsRows(rows: Array<{ key: string; value: unknown; updated_at?: string | null }>) {
  const autoRow = rows.find((r) => r.key === AUTO_ACCEPT_KEY);
  const autoAcceptEnabled =
    autoRow?.value === undefined || autoRow?.value === null ? true : Boolean(autoRow.value);

  const whatsappTemplates = parseWhatsAppTemplateSettingsRows(rows);
  const updatedAt = rows.find((r) => r.updated_at)?.updated_at || null;

  return {
    autoAcceptEnabled,
    whatsappBookingEnabled: whatsappTemplates.BOOKING_CONFIRMED.enabled,
    whatsappBookingMessageId: whatsappTemplates.BOOKING_CONFIRMED.messageId,
    whatsappTemplates,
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
      .in("key", [AUTO_ACCEPT_KEY, ...getAllAppSettingKeysForWhatsApp()]);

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
        key: WHATSAPP_TEMPLATE_REGISTRY.BOOKING_CONFIRMED.settingEnabledKey,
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
        key: WHATSAPP_TEMPLATE_REGISTRY.BOOKING_CONFIRMED.settingMessageIdKey,
        value: msgId,
        updated_at: now,
      });
    }

    if (body?.whatsappTemplates && typeof body.whatsappTemplates === "object") {
      for (const [rawKey, rawPatch] of Object.entries(body.whatsappTemplates)) {
        const meta = WHATSAPP_TEMPLATE_REGISTRY[rawKey as WhatsAppTemplateKey];
        if (!meta || !rawPatch || typeof rawPatch !== "object") continue;
        const patch = rawPatch as { enabled?: unknown; messageId?: unknown };

        if (patch.enabled !== undefined) {
          if (typeof patch.enabled !== "boolean") {
            return NextResponse.json(
              { error: `${rawKey}.enabled must be a boolean` },
              { status: 400 }
            );
          }
          upserts.push({ key: meta.settingEnabledKey, value: patch.enabled, updated_at: now });
        }

        if (patch.messageId !== undefined) {
          const msgId = String(patch.messageId || "").trim();
          if (!msgId || !/^[a-zA-Z0-9_-]{1,64}$/.test(msgId)) {
            return NextResponse.json(
              { error: `${rawKey}.messageId must be a valid non-empty template ID` },
              { status: 400 }
            );
          }
          upserts.push({ key: meta.settingMessageIdKey, value: msgId, updated_at: now });
        }
      }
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
      .in("key", [AUTO_ACCEPT_KEY, ...getAllAppSettingKeysForWhatsApp()]);

    return NextResponse.json({
      success: true,
      ...parseSettingsRows(refreshed || []),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
