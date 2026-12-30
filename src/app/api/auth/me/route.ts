import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/auth-repository";

export async function GET() {
  const store = await cookies();
  const token = store.get("estm_session")?.value;
  if (!token) return NextResponse.json({ user: null }, { status: 200 });

  try {
    const user = await getCurrentUser(token);
    if (!user) store.delete("estm_session");
    return NextResponse.json({ user: user ?? null });
  } catch {
    return NextResponse.json({ error: "Le compte est actuellement indisponible." }, { status: 503 });
  }
}
