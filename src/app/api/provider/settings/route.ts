import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireProviderUser } from "@/lib/auth";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

function asDays(value: unknown) {
  const days = Array.isArray(value) ? value.map(day => String(day).toLowerCase()) : [];
  return DAYS.filter(day => days.includes(day));
}

function toSettings(row: any) {
  return {
    isOnline: Boolean(row?.is_online),
    workDays: Array.isArray(row?.work_days) && row.work_days.length ? row.work_days : ["mon", "tue", "wed", "thu", "fri", "sat"],
    workStart: row?.work_start || "09:00",
    workEnd: row?.work_end || "18:00",
    bankAccountName: row?.bank_account_name || "",
    bankAccountNumber: row?.bank_account_number || "",
    bankIfsc: row?.bank_ifsc || "",
    serviceIds: Array.isArray(row?.service_ids) ? row.service_ids : [],
    status: row?.status || "active",
    rating: row?.rating == null ? null : Number(row.rating),
    name: row?.name || "",
  };
}

export async function GET(request: Request) {
  try {
    const { error: authError, status: authStatus, provider } = await requireProviderUser(request);
    if (authError || !provider) {
      return NextResponse.json({ error: authError }, { status: authStatus });
    }

    const { data, error } = await supabaseAdmin
      .from("providers")
      .select("name, status, rating, is_online, work_days, work_start, work_end, bank_account_name, bank_account_number, bank_ifsc, service_ids")
      .eq("id", provider.id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ settings: toSettings(data || provider) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { error: authError, status: authStatus, provider } = await requireProviderUser(request);
    if (authError || !provider) {
      return NextResponse.json({ error: authError }, { status: authStatus });
    }

    const body = await request.json();
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (body.isOnline !== undefined) updates.is_online = Boolean(body.isOnline);

    if (body.workDays !== undefined) {
      const days = asDays(body.workDays);
      if (!days.length) return NextResponse.json({ error: "Choose at least one working day" }, { status: 422 });
      updates.work_days = days;
    }

    if (body.workStart !== undefined || body.workEnd !== undefined) {
      const start = String(body.workStart || "");
      const end = String(body.workEnd || "");
      if (!CLOCK.test(start) || !CLOCK.test(end) || start >= end) {
        return NextResponse.json({ error: "Enter a start time before the end time" }, { status: 422 });
      }
      updates.work_start = start;
      updates.work_end = end;
    }

    if (body.bankAccountName !== undefined || body.bankAccountNumber !== undefined || body.bankIfsc !== undefined) {
      const name = String(body.bankAccountName || "").trim();
      const number = String(body.bankAccountNumber || "").replace(/\s/g, "");
      const ifsc = String(body.bankIfsc || "").trim().toUpperCase();
      const any = name || number || ifsc;
      if (any && (name.length < 2 || !/^\d{9,18}$/.test(number) || !IFSC.test(ifsc))) {
        return NextResponse.json({ error: "Enter the account name, a 9 to 18 digit account number, and a valid IFSC" }, { status: 422 });
      }
      updates.bank_account_name = name || null;
      updates.bank_account_number = number || null;
      updates.bank_ifsc = ifsc || null;
    }

    if (body.serviceIds !== undefined) {
      const ids = Array.isArray(body.serviceIds) ? body.serviceIds.map((id: unknown) => String(id)) : [];
      if (ids.some((id: string) => !/^[0-9a-f-]{36}$/i.test(id))) {
        return NextResponse.json({ error: "Choose services from the catalog" }, { status: 422 });
      }
      updates.service_ids = ids;
    }

    const { data, error } = await supabaseAdmin
      .from("providers")
      .update(updates)
      .eq("id", provider.id)
      .select("name, status, rating, is_online, work_days, work_start, work_end, bank_account_name, bank_account_number, bank_ifsc, service_ids")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ settings: toSettings(data) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
