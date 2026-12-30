import type { Category, Topic } from "@/domain/blog";
import { apiCategoryRepository } from "@/features/topics/category-repository";
import { apiTopicRepository } from "@/features/topics/topic-repository";
import { BlogIndexTemplate } from "@/components/templates/blog-index-template/blog-index-template";

export const instant = false;

export default async function Home() {
  let categories: Category[] = [];
  let topics: Topic[] = [];
  let error: string | undefined;

  try {
    [categories, topics] = await Promise.all([
      apiCategoryRepository.list(),
      apiTopicRepository.list(),
    ]);
  } catch {
    error = "Les données du blog sont actuellement indisponibles.";
  }

  return <BlogIndexTemplate categories={categories} topics={topics} error={error} />;
}
