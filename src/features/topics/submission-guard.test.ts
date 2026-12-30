import { describe, expect, it } from "vitest";
import { SubmissionGuard } from "./submission-guard";

describe("SubmissionGuard", () => {
  it("bloque une soumission identique immediate", () => {
    const guard = new SubmissionGuard(10_000);
    expect(guard.isRepeat("sujet-unique", 100)).toBe(false);
    expect(guard.isRepeat("sujet-unique", 200)).toBe(true);
  });

  it("autorise une nouvelle tentative apres une suppression", () => {
    const guard = new SubmissionGuard(10_000);
    guard.isRepeat("commentaire-unique", 100);
    guard.clear("commentaire-unique");
    expect(guard.isRepeat("commentaire-unique", 200)).toBe(false);
  });
});
