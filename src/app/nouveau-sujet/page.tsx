import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/auth-repository";
import { apiCategoryRepository } from "@/features/topics/category-repository";
import { TopicForm } from "@/components/molecules/topic-form/topic-form";
import styles from "./nouveau-sujet.module.css";

export const instant = false;

export default async function NouveauSujetPage() {
  const token = (await cookies()).get("estm_session")?.value;
  if (!token) redirect("/connexion?next=/nouveau-sujet");

  const user = await getCurrentUser(token).catch(() => undefined);
  if (!user) redirect("/connexion?next=/nouveau-sujet");

  const categories = await apiCategoryRepository.list();
  return (
    <main className={styles.page}>
      <h1>Nouveau sujet</h1>
      <TopicForm categories={categories} />
    </main>
  );
}
