"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./signup-form.module.css";

type SignupFormProps = {
  initialEmail?: string;
};

export function SignupForm({ initialEmail = "" }: SignupFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [stage, setStage] = useState<"email" | "confirm" | "done">("email");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);
    const form = new FormData(event.currentTarget);
    const submittedEmail = String(form.get("email") ?? "").trim();

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: submittedEmail }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Impossible d’envoyer la demande. Réessayez plus tard.");
        setPending(false);
        return;
      }

      setEmail(submittedEmail);
      setStage("confirm");
    } catch {
      setError("Service indisponible. Vérifiez votre connexion puis réessayez.");
    }
    setPending(false);
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");

    try {
      const response = await fetch("/api/auth/signup/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          code: form.get("code"),
          displayName: form.get("displayName"),
          password,
        }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Impossible de confirmer l’inscription.");
        setPending(false);
        return;
      }

      setStage("done");
    } catch {
      setError("Service indisponible. Vérifiez votre connexion puis réessayez.");
    }
    setPending(false);
  }

  return (
    <div>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {stage === "email" ? (
        <form className={styles.form} onSubmit={requestCode}>
          <label htmlFor="signup-email">Adresse électronique</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={320}
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
          />
          <button type="submit" disabled={pending}>{pending ? "Envoi…" : "Recevoir un code"}</button>
        </form>
      ) : null}
      {stage === "confirm" ? (
        <section>
          <h2>Confirmer l’inscription</h2>
          <p>
            Si cette adresse est disponible, un code vous sera envoyé. Il est valable dix minutes.
          </p>
          <p className={styles.email}>{email}</p>
          <form className={styles.form} onSubmit={confirm}>
            <label htmlFor="signup-code">Code reçu</label>
            <input id="signup-code" name="code" autoComplete="one-time-code" maxLength={128} required />
            <label htmlFor="signup-name">Nom affiché</label>
            <input id="signup-name" name="displayName" autoComplete="name" minLength={1} maxLength={120} required />
            <label htmlFor="signup-password">Mot de passe (12 caractères minimum)</label>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              required
            />
            <button type="submit" disabled={pending}>{pending ? "Confirmation…" : "Confirmer l’inscription"}</button>
          </form>
          <button className={styles.secondary} type="button" onClick={() => { setError(undefined); setStage("email"); }}>
            Modifier l’adresse
          </button>
        </section>
      ) : null}
      {stage === "done" ? (
        <section aria-live="polite">
          <h2>Compte créé</h2>
          <p>Votre compte membre est créé. Vous pouvez maintenant vous connecter.</p>
          <Link href="/connexion?inscription=ok">Se connecter</Link>
        </section>
      ) : null}
    </div>
  );
}
