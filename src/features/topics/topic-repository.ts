import { demoTopics } from "@/data/demo-content";
import type { Comment, Topic } from "@/domain/blog";

export interface TopicRepository {
  list(): Promise<Topic[]>;
  findBySlug(slug: string): Promise<Topic | undefined>;
  listComments(topicId: string): Promise<Comment[]>;
}

export const demoTopicRepository: TopicRepository = {
  async list() { return demoTopics; },
  async findBySlug(slug) { return demoTopics.find((topic) => topic.slug === slug); },
  async listComments() { return []; },
};

type ApiCategory = {
  id: number;
  code: string;
  name: string;
  color_hex: string;
};

type ApiAuthor = {
  id: number;
  username: string;
  display_name: string;
};

type ApiTopic = {
  id: number;
  title: string;
  body: string;
  category: ApiCategory;
  author: ApiAuthor;
  created_at: string;
};

type ApiComment = {
  id: number;
  topic_id?: number;
  body: string;
  author: ApiAuthor;
  parent_id?: number | null;
  created_at: string;
};

export class ApiRequestError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

const apiBaseUrl = (process.env.ESTM_BLOG_API_URL ?? "https://api-blog-estm.artist-dev.com").replace(/\/$/, "");

async function readApiMessage(response: Response): Promise<string> {
  try {
    const payload = await response.json() as { error?: { message?: string } };
    return payload.error?.message ?? "La publication est actuellement indisponible.";
  } catch {
    return "La publication est actuellement indisponible.";
  }
}

export type CreateTopicInput = {
  title: string;
  body: string;
  categoryId: number;
};

export async function createTopic(token: string, input: CreateTopicInput): Promise<Topic> {
  const response = await fetch(`${apiBaseUrl}/api/v1/topics`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: input.title,
      body: input.body,
      category_id: input.categoryId,
    }),
  });
  if (!response.ok) throw new ApiRequestError(response.status, await readApiMessage(response));
  return mapTopic(await response.json() as ApiTopic);
}

export type CreateCommentInput = {
  topicId: number;
  body: string;
  parentId?: number;
};

export async function createComment(token: string, input: CreateCommentInput): Promise<Comment> {
  const response = await fetch(`${apiBaseUrl}/api/v1/topics/${input.topicId}/comments`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      body: input.body,
      ...(input.parentId ? { parent_id: input.parentId } : {}),
    }),
  });
  if (!response.ok) throw new ApiRequestError(response.status, await readApiMessage(response));
  const comment = await response.json() as ApiComment;
  return {
    id: String(comment.id),
    topicId: String(comment.topic_id ?? input.topicId),
    author: {
      id: String(comment.author.id),
      displayName: comment.author.display_name,
    },
    body: comment.body,
    parentId: comment.parent_id == null ? null : String(comment.parent_id),
    publishedAt: comment.created_at,
  };
}

async function getApiJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status, `Requete API echouee (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function topicSlug(title: string, id: number | string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${slug || "sujet"}-${id}`;
}

function mapTopic(topic: ApiTopic): Topic {
  return {
    id: String(topic.id),
    slug: topicSlug(topic.title, topic.id),
    title: topic.title,
    excerpt: topic.body.length > 180 ? `${topic.body.slice(0, 177)}...` : topic.body,
    body: topic.body,
    author: {
      id: String(topic.author.id),
      displayName: topic.author.display_name,
    },
    category: {
      id: String(topic.category.id),
      slug: topic.category.code,
      name: topic.category.name,
      color: topic.category.color_hex,
    },
    publishedAt: topic.created_at,
    commentCount: 0,
  };
}

export const apiTopicRepository: TopicRepository = {
  async list() {
    const payload = await getApiJson<{ items: ApiTopic[] }>("/api/v1/topics");
    return payload.items.map(mapTopic);
  },

  async findBySlug(slug: string) {
    const topics = await this.list();
    const topic = topics.find((item) => item.slug === slug || item.id === slug);
    if (!topic) return undefined;
    if (topic.id === slug) return topic;

    const detail = await getApiJson<ApiTopic>(`/api/v1/topics/${topic.id}`);
    return mapTopic(detail);
  },

  async listComments(topicId: string) {
    const payload = await getApiJson<ApiComment[] | { items: ApiComment[] }>(
      `/api/v1/topics/${encodeURIComponent(topicId)}/comments`,
    );
    const comments = Array.isArray(payload) ? payload : payload.items;
    return comments.map((comment) => ({
      id: String(comment.id),
      topicId: String(comment.topic_id ?? topicId),
      author: {
        id: String(comment.author.id),
        displayName: comment.author.display_name,
      },
      body: comment.body,
      parentId: comment.parent_id == null ? null : String(comment.parent_id),
      publishedAt: comment.created_at,
    }));
  },
};
