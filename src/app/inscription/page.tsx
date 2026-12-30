import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/molecules/signup-form/signup-form";
import { getCurrentUser } from "@/features/auth/auth-repository";
import styles from "./inscription.module.css";

export const instant = false;

export default async function InscriptionPage() {
  const cookieStore = await cookies();
  const sessionValue = cookieStore.get("estm_session")?.value;
  if (sessionValue) {
    const user = await getCurrentUser(sessionValue).catch(() => undefined);
    if (user) redirect("/");
    cookieStore.delete("estm_session");
  }

  return (
    <main className={styles.page}>
      <h1>Créer un compte</h1>
      <p>Inscrivez-vous depuis le site avec votre adresse électronique.</p>
      <SignupForm />
    </main>
  );
}
