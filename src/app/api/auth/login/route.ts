import { NextResponse } from "next/server";
import { AuthApiError, login } from "@/features/auth/auth-repository";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  const payload = await request.json() as { email?: string; password?: string; returnTo?: string };
  const email = payload.email?.trim();
  const passphrase = payload.password;

  if (!email || !passphrase) {
    return NextResponse.json({ error: "Saisissez votre adresse et votre mot de passe." }, { status: 422 });
  }

  try {
    const token = await login(email, passphrase);
    const response = NextResponse.json({ ok: true });
    response.cookies.set("estm_session", token.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: token.expires_in,
    });
    return response;
  } catch (error) {
    if (error instanceof AuthApiError) {
      if (error.status === 401) return NextResponse.json({ error: "Adresse ou mot de passe incorrect." }, { status: 401 });
      if (error.status === 422) return NextResponse.json({ error: "Informations de connexion invalides." }, { status: 422 });
      if (error.status === 429) return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
      return NextResponse.json({ error: "Le service de connexion est indisponible." }, { status: 503 });
    }
    return NextResponse.json({ error: "Le service de connexion est indisponible." }, { status: 503 });
  }
}
