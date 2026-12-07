import { answerBox, expect, test } from "../fixtures";

test("a new browser is offered the intro, plays it on /intro and is not asked again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the intro" }).click();

  await expect(page).toHaveURL(/\/intro$/);
  await expect(answerBox(page)).toBeVisible();
  await expect(page.getByText("Intro round", { exact: true })).toBeVisible();
  // The round tracker holds the five rounds.
  await expect(page.getByRole("button", { name: /^Round \d/ })).toHaveCount(5);

  // The jar serves /intro itself, so a reload resumes the game.
  await page.reload();
  await expect(answerBox(page)).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Geoggernaut" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "New here?" })).toHaveCount(0);
});
