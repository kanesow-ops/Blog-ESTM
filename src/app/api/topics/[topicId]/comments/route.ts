import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiRequestError, createComment } from "@/features/topics/topic-repository";
import { SubmissionGuard } from "@/features/topics/submission-guard";

const submissionGuard = new SubmissionGuard();

export async function POST(request: Request, context: { params: Promise<{ topicId: string }> }) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Requête interdite." }, { status: 403 });
  }

  const token = (await cookies()).get("estm_session")?.value;
  if (!token) return NextResponse.json({ error: "Reconnectez-vous pour commenter." }, { status: 401 });

  const { topicId } = await context.params;
  const numericTopicId = Number(topicId);
  if (!Number.isInteger(numericTopicId) || numericTopicId < 1) {
    return NextResponse.json({ error: "Sujet introuvable." }, { status: 404 });
  }

  const payload = await request.json() as { body?: string };
  const body = payload.body?.trim();
  if (!body || body.length > 5000) {
    return NextResponse.json({ error: "Le commentaire doit contenir entre 1 et 5 000 caractères." }, { status: 422 });
  }

  const key = JSON.stringify([token, numericTopicId, body]);
  if (submissionGuard.isRepeat(key)) {
    return NextResponse.json({ error: "Ce commentaire vient d’être envoyé. Patientez avant de réessayer." }, { status: 429 });
  }

  try {
    const comment = await createComment(token, { topicId: numericTopicId, body });
    submissionGuard.clear(key);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRequestError) {
      if (error.status === 401) return NextResponse.json({ error: "Votre session a expiré. Reconnectez-vous." }, { status: 401 });
      if (error.status === 403) return NextResponse.json({ error: "Vous n’avez pas le droit de commenter." }, { status: 403 });
      if (error.status === 404) return NextResponse.json({ error: "Ce sujet n’existe plus." }, { status: 404 });
      if (error.status === 422) return NextResponse.json({ error: error.message }, { status: 422 });
      if (error.status === 429) return NextResponse.json({ error: "Trop de tentatives. Patientez avant de réessayer." }, { status: 429 });
      return NextResponse.json({ error: "Le service de commentaires est indisponible." }, { status: 503 });
    }
    return NextResponse.json({ error: "Le service de commentaires est indisponible." }, { status: 503 });
  }
}
