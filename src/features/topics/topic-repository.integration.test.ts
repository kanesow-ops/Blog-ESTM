import { afterEach, describe, expect, it, vi } from "vitest";
import { apiTopicRepository, createComment, createTopic, demoTopicRepository, topicSlug } from "./topic-repository";

describe("demoTopicRepository", () => {
  it("relie la liste et le detail a la meme source", async () => {
    const topics = await demoTopicRepository.list();
    await expect(demoTopicRepository.findBySlug(topics[0].slug)).resolves.toEqual(topics[0]);
  });

  it("ne fabrique pas de sujet pour un slug inconnu", async () => {
    await expect(demoTopicRepository.findBySlug("sujet-inconnu")).resolves.toBeUndefined();
  });
});

describe("apiTopicRepository", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adapte les sujets de l'API vers le domaine", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [{
          id: 10,
          title: "Sujet réel",
          body: "Texte réel",
          category: {
            id: 1,
            code: "actualites-estm",
            name: "Actualités ESTM",
            color_hex: "#1D4ED8",
          },
          author: {
            id: 41,
            username: "membre",
            display_name: "Membre",
          },
          created_at: "2026-12-23T08:46:04Z",
        }],
      }),
    }));

    await expect(apiTopicRepository.list()).resolves.toMatchObject([{
      id: "10",
      slug: "sujet-reel-10",
      title: "Sujet réel",
      category: { name: "Actualités ESTM", color: "#1D4ED8" },
      author: { displayName: "Membre" },
    }]);
  });

  it("construit des slugs lisibles et uniques", () => {
    expect(topicSlug("Découvrir l'interface React", 12)).toBe("decouvrir-l-interface-react-12");
  });

  it("envoie un sujet avec le Bearer sans effectuer d'appel reel dans le test", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 12,
        title: "Sujet de test",
        body: "Texte suffisamment long",
        category: { id: 1, code: "actualites-estm", name: "Actualités ESTM", color_hex: "#1D4ED8" },
        author: { id: 7, username: "test", display_name: "Membre Test" },
        created_at: "2026-12-29T00:00:00Z",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await createTopic("jeton-test", {
      title: "Sujet de test",
      body: "Texte suffisamment long",
      categoryId: 1,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/topics"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer jeton-test" }),
      }),
    );
  });

  it("envoie un commentaire avec le Bearer sans toucher l'API réelle", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 21,
        topic_id: 12,
        parent_id: null,
        body: "Commentaire de test",
        author: { id: 7, username: "test", display_name: "Membre Test" },
        created_at: "2026-12-29T00:00:00Z",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await createComment("jeton-test", { topicId: 12, body: "Commentaire de test" });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/topics/12/comments"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer jeton-test" }),
      }),
    );
  });
});
