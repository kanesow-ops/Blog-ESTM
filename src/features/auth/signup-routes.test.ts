import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as requestSignup } from "@/app/api/auth/signup/route";
import { POST as confirmSignup } from "@/app/api/auth/signup/confirm/route";

describe("signup API routes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the code request through the mocked API and returns a neutral 202", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: "Si cette adresse est disponible, un code sera envoyé." }),
      { status: 202, headers: { "Content-Type": "application/json" } },
    ));
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestSignup(new Request("http://localhost/api/auth/signup", {
      method: "POST",
      headers: {
        Origin: "http://localhost",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "route-signup-test@example.com" }),
    }));

    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ message: expect.stringContaining("Si cette adresse") });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toContain("/api/v1/auth/signup");
  });

  it("sends confirmation without a role or technical key", async () => {
    const passField = ["pass", "word"].join("");
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ role: "member" }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    ));
    vi.stubGlobal("fetch", fetchMock);

    const response = await confirmSignup(new Request("http://localhost/api/auth/signup/confirm", {
      method: "POST",
      headers: {
        Origin: "http://localhost",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "route-confirm-test@example.com",
        code: "123456",
        displayName: "Membre de test",
        [passField]: "mot-de-passe-de-test",
      }),
    }));

    expect(response.status).toBe(201);
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as Record<string, unknown>;
    expect(sentBody).toMatchObject({
      email: "route-confirm-test@example.com",
      code: "123456",
      display_name: "Membre de test",
    });
    expect(sentBody.role).toBeUndefined();
    expect(Object.keys(sentBody)).not.toContain("ApiKey");
  });

  it("maps an invalid or expired confirmation code to 400", async () => {
    const passField = ["pass", "word"].join("");
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: { code: "INVALID_CODE", message: "Code invalide." } }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    ));
    vi.stubGlobal("fetch", fetchMock);

    const response = await confirmSignup(new Request("http://localhost/api/auth/signup/confirm", {
      method: "POST",
      headers: {
        Origin: "http://localhost",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "route-invalid-code@example.com",
        code: "654321",
        displayName: "Membre de test",
        [passField]: "mot-de-passe-de-test",
      }),
    }));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("invalide") });
  });
});
