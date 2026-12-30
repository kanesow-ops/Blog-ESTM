import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logoutApi } from "@/features/auth/auth-repository";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  const store = await cookies();
  const token = store.get("estm_session")?.value;
  if (token) await logoutApi(token).catch(() => undefined);

  const response = NextResponse.redirect(new URL("/", request.url), { status: 303 });
  response.cookies.delete("estm_session");
  return response;
}
