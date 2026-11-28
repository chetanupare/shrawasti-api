import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdminResponse } from "@/lib/adminGuard";

const AUTO_ACCEPT_KEY = "auto_accept_enabled";

export async function GET(request: Request) {
  const denied = await requireAdminResponse(request);
  if (denied) return denied;

  try {
    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("value, updated_at")
      .eq("key", AUTO_ACCEPT_KEY)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const autoAcceptEnabled =
      data?.value === undefined || data?.value === null ? true : Boolean(data.value);

    return NextResponse.json({
      autoAcceptEnabled,
      updatedAt: data?.updated_at || null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdminResponse(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    if (typeof body?.autoAcceptEnabled !== "boolean") {
      return NextResponse.json(
        { error: "autoAcceptEnabled (boolean) is required" },
        { status: 400 }
      );
    }

    const enabled = body.autoAcceptEnabled;
    const now = new Date().toISOString();

    const { error } = await supabaseAdmin
      .from("app_settings")
      .upsert(
        {
          key: AUTO_ACCEPT_KEY,
          value: enabled,
          updated_at: now,
        },
        { onConflict: "key" }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      autoAcceptEnabled: enabled,
      updatedAt: now,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
