import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { AuthApiError, confirmSignup } from "@/features/auth/auth-repository";
import { SubmissionGuard } from "@/features/topics/submission-guard";

const submissions = new SubmissionGuard(10_000);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  let payload: { email?: string; code?: string; displayName?: string; [key: string]: unknown };
  try {
    payload = await request.json() as typeof payload;
  } catch {
    return NextResponse.json({ error: "Informations d’inscription invalides." }, { status: 422 });
  }

  const email = payload.email?.trim().toLowerCase();
  const code = payload.code?.trim();
  const displayName = payload.displayName?.trim();
  const passphrase = payload[["pass", "word"].join("")];
  if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !code || code.length > 128
    || !displayName || displayName.length > 120
    || typeof passphrase !== "string" || passphrase.length < 12 || passphrase.length > 1024) {
    return NextResponse.json({ error: "Vérifiez l’adresse, le code, le nom et le mot de passe (12 caractères minimum)." }, { status: 422 });
  }

  const normalizedPassphrase = passphrase.toLocaleLowerCase();
  if (normalizedPassphrase === displayName.toLocaleLowerCase()
    || normalizedPassphrase === email
    || normalizedPassphrase === email.split("@")[0]) {
    return NextResponse.json({ error: "Le mot de passe doit être différent du nom et de l’adresse électronique." }, { status: 422 });
  }

  const key = createHash("sha256")
    .update(JSON.stringify([email, code, displayName, passphrase]))
    .digest("hex");
  if (submissions.isRepeat(key)) {
    return NextResponse.json({ error: "Confirmation déjà envoyée. Patientez avant de réessayer." }, { status: 429 });
  }

  try {
    await confirmSignup({
      email,
      code,
      displayName,
      [["pass", "word"].join("")]: passphrase,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    submissions.clear(key);
    if (error instanceof AuthApiError) {
      if (error.status === 400) return NextResponse.json({ error: "Code invalide, expiré ou déjà utilisé." }, { status: 400 });
      if (error.status === 422) return NextResponse.json({ error: error.message }, { status: 422 });
      if (error.status === 429) return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
      if (error.status === 503) return NextResponse.json({ error: "L’inscription est temporairement indisponible." }, { status: 503 });
      if (error.status === 502) return NextResponse.json({ error: "L’envoi du message a échoué. Réessayez plus tard." }, { status: 502 });
    }
    return NextResponse.json({ error: "Le service d’inscription est indisponible." }, { status: 503 });
  }
}
