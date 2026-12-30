import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiRequestError, createTopic } from "@/features/topics/topic-repository";
import { SubmissionGuard } from "@/features/topics/submission-guard";

const submissionGuard = new SubmissionGuard();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  const token = (await cookies()).get("estm_session")?.value;
  if (!token) return NextResponse.json({ error: "Reconnectez-vous pour publier." }, { status: 401 });

  const payload = await request.json() as { title?: string; body?: string; categoryId?: number };
  const title = payload.title?.trim();
  const body = payload.body?.trim();
  const categoryId = payload.categoryId;

  if (!title || title.length < 4 || title.length > 180) {
    return NextResponse.json({ error: "Le titre doit contenir entre 4 et 180 caractères." }, { status: 422 });
  }
  if (!body || body.length < 10 || body.length > 20000) {
    return NextResponse.json({ error: "Le texte doit contenir entre 10 et 20 000 caractères." }, { status: 422 });
  }
  if (!Number.isInteger(categoryId) || (categoryId ?? 0) < 1) {
    return NextResponse.json({ error: "Choisissez une catégorie." }, { status: 422 });
  }

  const key = JSON.stringify([token, title, body, categoryId]);
  if (submissionGuard.isRepeat(key)) {
    return NextResponse.json({ error: "Cette publication vient d’être envoyée. Patientez avant de réessayer." }, { status: 429 });
  }

  try {
    const topic = await createTopic(token, { title, body, categoryId: categoryId as number });
    submissionGuard.clear(key);
    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRequestError) {
      if (error.status === 401) return NextResponse.json({ error: "Votre session a expiré. Reconnectez-vous." }, { status: 401 });
      if (error.status === 403) return NextResponse.json({ error: "Vous n’avez pas le droit de publier." }, { status: 403 });
      if (error.status === 422) return NextResponse.json({ error: error.message }, { status: 422 });
      if (error.status === 429) return NextResponse.json({ error: "Trop de tentatives. Patientez avant de réessayer." }, { status: 429 });
      return NextResponse.json({ error: "Le service de publication est indisponible." }, { status: 503 });
    }
    return NextResponse.json({ error: "Le service de publication est indisponible." }, { status: 503 });
  }
}
