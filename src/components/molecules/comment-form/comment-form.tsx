"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./comment-form.module.css";

type CommentFormProps = {
  topicId: string;
};

export function CommentForm({ topicId }: CommentFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const response = await fetch(`/api/topics/${topicId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ body: formData.get("body") }),
    });

    const payload = await response.json() as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Impossible de publier le commentaire.");
      setPending(false);
      return;
    }

    form.reset();
    setPending(false);
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <label htmlFor="comment-body">Ajouter un commentaire</label>
      <textarea id="comment-body" name="body" minLength={1} maxLength={5000} rows={4} required />
      <button type="submit" disabled={pending}>{pending ? "Publication…" : "Publier le commentaire"}</button>
    </form>
  );
}
