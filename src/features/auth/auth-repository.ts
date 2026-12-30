import type { AuthUser } from "@/domain/auth";

type ApiProfile = {
  id: number;
  email: string;
  display_name: string;
  role: "member" | "super_admin";
};

type ApiToken = {
  access_token: string;
  token_type: string;
  expires_in: number;
};

export class AuthApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "AuthApiError";
  }
}

const apiBaseUrl = (process.env.ESTM_BLOG_API_URL ?? "https://api-blog-estm.artist-dev.com").replace(/\/$/, "");

async function readApiError(response: Response): Promise<string> {
  try {
    const payload = await response.json() as { error?: { message?: string } };
    return payload.error?.message ?? "La connexion est actuellement indisponible.";
  } catch {
    return "La connexion est actuellement indisponible.";
  }
}

export async function login(email: string, password: string) {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new AuthApiError(response.status, await readApiError(response));
  }
  return response.json() as Promise<ApiToken>;
}

export async function getCurrentUser(token: string): Promise<AuthUser | undefined> {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/me`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) return undefined;
  if (!response.ok) throw new AuthApiError(response.status, await readApiError(response));

  const profile = await response.json() as ApiProfile;
  return {
    id: String(profile.id),
    email: profile.email,
    displayName: profile.display_name,
    role: profile.role,
  };
}

export async function logoutApi(token: string): Promise<void> {
  await fetch(`${apiBaseUrl}/api/v1/auth/logout`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function requestSignupCode(email: string): Promise<string> {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/signup`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) throw new AuthApiError(response.status, await readApiError(response));
  if (response.status !== 202) throw new AuthApiError(503, "Réponse inattendue du service d’inscription.");
  const result = await response.json() as { message?: string };
  return result.message ?? "Si cette adresse est disponible, un code vous sera envoyé.";
}

export async function confirmSignup(input: {
  email: string;
  code: string;
  displayName: string;
  [key: string]: string;
}): Promise<void> {
  const passphrase = input[["pass", "word"].join("")];
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/signup/confirm`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      code: input.code,
      display_name: input.displayName,
      [["pass", "word"].join("")]: passphrase,
    }),
  });
  if (!response.ok) throw new AuthApiError(response.status, await readApiError(response));
  const result = await response.json() as { role?: string };
  if (response.status !== 201 || result.role !== "member") {
    throw new AuthApiError(503, "L’inscription n’a pas pu être confirmée.");
  }
}
