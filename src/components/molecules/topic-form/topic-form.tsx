"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category } from "@/domain/blog";
import styles from "./topic-form.module.css";

type TopicFormProps = {
  categories: Category[];
};

export function TopicForm({ categories }: TopicFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);

    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        body: form.get("body"),
        categoryId: Number(form.get("category")),
      }),
    });

    const payload = await response.json() as { error?: string; topic?: { slug: string } };
    if (!response.ok) {
      setError(payload.error ?? "Impossible de publier le sujet.");
      setPending(false);
      return;
    }

    router.push(payload.topic ? `/topics/${payload.topic.slug}` : "/");
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <label htmlFor="title">Titre</label>
      <input id="title" name="title" minLength={4} maxLength={180} required />
      <label htmlFor="category">Catégorie</label>
      <select id="category" name="category" required defaultValue="">
        <option value="" disabled>Choisir une catégorie</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
      </select>
      <label htmlFor="body">Texte</label>
      <textarea id="body" name="body" minLength={10} maxLength={20000} rows={10} required />
      <button type="submit" disabled={pending}>{pending ? "Publication…" : "Publier le sujet"}</button>
    </form>
  );
}
