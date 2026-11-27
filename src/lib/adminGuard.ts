import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export async function requireAdminResponse(request: Request) {
  const { error, status } = await requireAdminUser(request);
  if (error) return NextResponse.json({ error }, { status });
  return null;
}
