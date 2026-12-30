import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import type { Comment, Topic } from "@/domain/blog";
import { apiTopicRepository, ApiRequestError } from "@/features/topics/topic-repository";
import { getCurrentUser } from "@/features/auth/auth-repository";
import { CategoryLabel } from "@/components/molecules/category-label/category-label";
import { CommentForm } from "@/components/molecules/comment-form/comment-form";
import styles from "./topic.module.css";

export const instant = false;

export async function generateStaticParams() {
  const topics = await apiTopicRepository.list();
  return topics.map((topic) => ({ slug: topic.slug }));
}

type TopicPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function TopicPage({ params }: TopicPageProps) {
  const { slug } = await params;
  let topic: Topic | undefined;
  let comments: Comment[] = [];
  let commentsError = false;
  try {
    topic = await apiTopicRepository.findBySlug(slug);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    return (
      <main className={styles.page}>
        <p role="alert">Ce sujet est actuellement indisponible.</p>
        <p><Link href="/">← Retour aux sujets</Link></p>
      </main>
    );
  }
  if (!topic) notFound();

  try {
    comments = await apiTopicRepository.listComments(topic.id);
  } catch {
    commentsError = true;
  }

  let signedIn = false;
  const token = (await cookies()).get("estm_session")?.value;
  if (token) {
    signedIn = Boolean(await getCurrentUser(token).catch(() => undefined));
  }

  return (
    <main className={styles.page}>
      <Link href="/">← Retour aux sujets</Link>
      <article>
        <CategoryLabel color={topic.category.color} name={topic.category.name} />
        <h1>{topic.title}</h1>
        <p className={styles.meta}>Publié par {topic.author.displayName}</p>
        <p>{topic.body}</p>
      </article>
      <section aria-labelledby="comments-heading" className={styles.comments}>
        <h2 id="comments-heading">Commentaires</h2>
        {commentsError ? (
          <p role="alert">Les commentaires sont actuellement indisponibles.</p>
        ) : comments.length === 0 ? (
          <p>Aucun commentaire pour le moment.</p>
        ) : (
          <ul>
            {comments.map((comment) => (
              <li key={comment.id}>
                <p>{comment.body}</p>
                <p className={styles.meta}>Par {comment.author.displayName}</p>
              </li>
            ))}
          </ul>
        )}
        {signedIn ? (
          <CommentForm topicId={topic.id} />
        ) : (
          <p><Link href={`/connexion?next=${encodeURIComponent(`/topics/${topic.slug}`)}`}>Se connecter pour commenter</Link></p>
        )}
      </section>
    </main>
  );
}
