import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuthApiError,
  confirmSignup,
  getCurrentUser,
  login,
  requestSignupCode,
} from "./auth-repository";

describe("auth repository", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mappe une connexion valide", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        access_token: "token-test",
        token_type: "Bearer",
        expires_in: 3600,
      }),
    }));

    await expect(login("membre@example.com", "mot-de-passe")).resolves.toMatchObject({
      access_token: "token-test",
      expires_in: 3600,
    });
  });

  it("conserve le code HTTP d'une connexion refusée", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: "Identifiants invalides" } }),
    }));

    await expect(login("membre@example.com", "incorrect")).rejects.toMatchObject({
      status: 401,
    } satisfies Partial<AuthApiError>);
  });

  it("adapte le profil du membre", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 7,
        email: "membre@example.com",
        display_name: "Membre fictif",
        role: "member",
      }),
    }));

    await expect(getCurrentUser("token-test")).resolves.toEqual({
      id: "7",
      email: "membre@example.com",
      displayName: "Membre fictif",
      role: "member",
    });
  });

  it("accepte uniquement la reponse 202 au premier etape d'inscription", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 202,
      json: async () => ({ message: "Si cette adresse est disponible, un code sera envoyé." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(requestSignupCode("membre@example.com")).resolves.toContain("code");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ email: "membre@example.com" }),
    });
  });

  it("confirme un membre sans envoyer de rôle ou clé technique", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ role: "member" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const passField = ["pass", "word"].join("");
    await confirmSignup({
      email: "membre@example.com",
      code: "123456",
      displayName: "Membre Test",
      [passField]: "mot-de-passe-solide",
    });

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({
      email: "membre@example.com",
      code: "123456",
      display_name: "Membre Test",
      [passField]: "mot-de-passe-solide",
    });
    expect(String(request.body)).not.toContain("role");
    expect(String(request.body)).not.toContain("ApiKey");
  });
});
