import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { AuthApiError, requestSignupCode } from "@/features/auth/auth-repository";
import { SubmissionGuard } from "@/features/topics/submission-guard";

const submissions = new SubmissionGuard(10_000);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  let payload: { email?: string };
  try {
    payload = await request.json() as { email?: string };
  } catch {
    return NextResponse.json({ error: "Adresse électronique invalide." }, { status: 422 });
  }

  const email = payload.email?.trim().toLowerCase();
  if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Saisissez une adresse électronique valide." }, { status: 422 });
  }

  const key = createHash("sha256").update(email).digest("hex");
  if (submissions.isRepeat(key)) {
    return NextResponse.json({ error: "Demande déjà envoyée. Patientez avant de réessayer." }, { status: 429 });
  }

  try {
    const message = await requestSignupCode(email);
    return NextResponse.json({ message }, { status: 202 });
  } catch (error) {
    submissions.clear(key);
    if (error instanceof AuthApiError) {
      if (error.status === 422) return NextResponse.json({ error: error.message }, { status: 422 });
      if (error.status === 429) return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
      if (error.status === 502) return NextResponse.json({ error: "L’envoi du code a échoué. Réessayez plus tard." }, { status: 502 });
    }
    return NextResponse.json({ error: "Le service d’inscription ou l’envoi du code est indisponible." }, { status: 503 });
  }
}
