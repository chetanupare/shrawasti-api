import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAuthenticatedUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { error: authError, status: authStatus, user } = await requireAuthenticatedUser(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Authentication required" }, { status: authStatus || 401 });
    }

    const body = await request.json();
    const { userId, token, platform } = body;

    if (!token) {
      return NextResponse.json({ error: "token is required" }, { status: 400 });
    }

    if (userId && userId !== user.id) {
      return NextResponse.json({ error: "Forbidden: Cannot register token for another user" }, { status: 403 });
    }

    // Disassociate this physical device token from any previous user on the same device
    await supabaseAdmin
      .from("device_tokens")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("token", token)
      .neq("user_id", user.id);

    const { data, error } = await supabaseAdmin
      .from("device_tokens")
      .upsert(
        {
          user_id: user.id,
          token: token,
          platform: platform || "android",
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id, token" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, token: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { error: authError, status: authStatus, user } = await requireAuthenticatedUser(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Authentication required" }, { status: authStatus || 401 });
    }

    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "token parameter is required" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("device_tokens")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("token", token)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Device token deactivated" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
