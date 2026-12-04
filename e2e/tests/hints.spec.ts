import { answerBox, expect, guess, reloadGamePage, roundResult, roundScore, startGame, test } from "../fixtures";

// The numbers come from model/Scoring: each hint costs 2 points, so a correct round with one hint scores 18.
test("a refresh keeps a hint taken, and its cost", async ({ page, api }) => {
  const id = await startGame(page, "Tripoints", 3);
  await expect(answerBox(page)).toBeVisible();
  const { answers } = await api.round(id, 0);

  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/hints") && response.ok(),
  );
  await expect(page.getByRole("img", { name: "3 of 3 hints left, 2 points each" })).toBeVisible();
  await page.getByRole("button", { name: "Use a hint (−2)" }).click();
  await page.getByRole("button", { name: "Tap again to spend a hint" }).click();
  await expect(page.getByRole("img", { name: "2 of 3 hints left, 2 points each" })).toBeVisible();
  await saved;

  await reloadGamePage(page, id);

  await expect(answerBox(page)).toBeVisible();
  await expect(page.getByRole("img", { name: "2 of 3 hints left, 2 points each" })).toBeVisible();

  for (const answer of answers) {
    await guess(page, answer.name);
  }
  await expect(roundResult(page)).toHaveText(/✓/);
  await expect(roundScore(page)).toHaveText("18");
});
