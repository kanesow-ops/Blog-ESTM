import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/molecules/login-form/login-form";
import { getCurrentUser } from "@/features/auth/auth-repository";
import styles from "./connexion.module.css";

type ConnexionPageProps = {
  searchParams: Promise<{ next?: string; inscription?: string }>;
};

export const instant = false;

export default async function ConnexionPage({ searchParams }: ConnexionPageProps) {
  const store = await cookies();
  const token = store.get("estm_session")?.value;
  if (token) {
    const user = await getCurrentUser(token).catch(() => undefined);
    if (user) redirect("/");
    store.delete("estm_session");
  }

  const { next, inscription } = await searchParams;
  const returnTo = next?.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <main className={styles.page}>
      <h1>Se connecter</h1>
      {inscription === "ok" ? <p role="status">Votre compte est créé. Connectez-vous pour continuer.</p> : null}
      <p>Utilisez les identifiants de votre compte ESTM.</p>
      <LoginForm returnTo={returnTo} />
      <p className={styles.signupLink}>Pas encore de compte ? <a href="/inscription">Créer un compte</a></p>
    </main>
  );
}
