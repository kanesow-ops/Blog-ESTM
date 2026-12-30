import type { Category } from "@/domain/blog";
import { ApiRequestError } from "./topic-repository";

type ApiCategory = {
  id: number;
  code: string;
  name: string;
  color_hex: string;
};

const apiBaseUrl = (process.env.ESTM_BLOG_API_URL ?? "https://api-blog-estm.artist-dev.com").replace(/\/$/, "");

export const apiCategoryRepository = {
  async list(): Promise<Category[]> {
    const response = await fetch(`${apiBaseUrl}/api/v1/categories`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ApiRequestError(response.status, `Requete API echouee (${response.status})`);
    }
    const payload = await response.json() as ApiCategory[] | { value: ApiCategory[] };
    const categories = Array.isArray(payload) ? payload : payload.value;
    return categories.map((category) => ({
      id: String(category.id),
      slug: category.code,
      name: category.name,
      color: category.color_hex,
    }));
  },
};
