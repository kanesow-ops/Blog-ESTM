import { expect, test } from "@playwright/test";

test("le lien d'evitement place le focus sur le contenu", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator("#contenu")).toBeFocused();
  await expect(page).toHaveURL(/#contenu$/);
});

test("parcourt la liste puis le detail d'un sujet", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  const topicLink = page.getByRole("article").first().getByRole("link");
  await expect(topicLink).toBeVisible();
  await page.waitForLoadState("networkidle");
  const title = await topicLink.textContent();
  await Promise.all([
    page.waitForURL(/\/topics\//),
    topicLink.click(),
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title ?? "");
  await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible();
});

test("affiche un etat explicite pour un sujet inconnu", async ({ page }) => {
  await page.goto("/topics/sujet-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: /introuvable/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /revenir aux sujets/i })).toBeVisible();
});

test("refuse une connexion avec des identifiants invalides", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByLabel("Adresse électronique").fill("invalide@example.com");
  await page.getByLabel("Mot de passe").fill("mot-de-passe-invalide");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
});

test("redirige un visiteur vers la connexion pour creer un sujet", async ({ page }) => {
  await page.goto("/nouveau-sujet");
  await expect(page).toHaveURL(/\/connexion\?next=\/nouveau-sujet/);
  await expect(page.getByRole("heading", { level: 1, name: /se connecter/i })).toBeVisible();
});

test("refuse les mutations publiques sans session", async ({ page }) => {
  await page.goto("/");
  const topicResponse = await page.request.post("/api/topics", {
    data: { title: "Sujet de test", body: "Texte de test suffisamment long", categoryId: 1 },
  });
  expect(topicResponse.status()).toBe(401);

  const commentResponse = await page.request.post("/api/topics/1/comments", {
    data: { body: "Commentaire de test" },
  });
  expect(commentResponse.status()).toBe(401);
});

test("inscription conserve les champs apres un code refuse puis confirme le membre", async ({ page }) => {
  let confirmationCount = 0;
  await page.route("**/api/auth/signup", async (route) => {
    await route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify({ message: "Si cette adresse est disponible, un code sera envoyé." }),
    });
  });
  await page.route("**/api/auth/signup/confirm", async (route) => {
    confirmationCount += 1;
    const requestBody = route.request().postDataJSON() as Record<string, unknown>;
    expect(requestBody.role).toBeUndefined();
    expect(requestBody.email).toBe("test@example.com");
    await route.fulfill({
      status: confirmationCount === 1 ? 400 : 201,
      contentType: "application/json",
      body: JSON.stringify(confirmationCount === 1
        ? { error: "Code invalide, expiré ou déjà utilisé." }
        : { ok: true }),
    });
  });

  await page.goto("/inscription");
  await page.getByLabel("Adresse électronique").fill("test@example.com");
  await page.getByRole("button", { name: "Recevoir un code" }).click();
  await expect(page.getByText(/si cette adresse est disponible/i)).toBeVisible();
  await page.getByLabel("Code reçu").fill("123456");
  await page.getByLabel("Nom affiché").fill("Membre Test");
  await page.getByLabel(/mot de passe/i).fill("un-mot-de-passe-solide");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.getByText("Code invalide, expiré ou déjà utilisé.")).toBeVisible();
  await expect(page.getByLabel("Code reçu")).toHaveValue("123456");
  await expect(page.getByLabel("Nom affiché")).toHaveValue("Membre Test");
  await expect(page.getByLabel(/mot de passe/i)).toHaveValue("un-mot-de-passe-solide");

  await page.getByLabel("Code reçu").fill("654321");
  await page.getByRole("button", { name: "Confirmer l’inscription" }).click();
  await expect(page.getByText(/votre compte membre est créé/i)).toBeVisible();
  await expect(page.locator('a[href="/connexion?inscription=ok"]')).toBeVisible();
  expect(confirmationCount).toBe(2);
});
