import type { Page } from "@playwright/test";
import { answerBox, expect, guess, roundResult, roundScore, startGame, test } from "../fixtures";

/**
 * Starts listening for the next answer the page posts. Call it before the action that ends the
 * round, so the request isn't missed, and await the result afterwards.
 */
function nextAnswerPosted(page: Page) {
  return page.waitForRequest(
    (request) => request.method() === "POST" && /\/rounds\/\d+\/answers$/.test(request.url()),
  );
}

// The numbers come from model/Scoring: a correct round starts at 20 and loses 2 per hint (so 18 with one),
// and a revealed round or one that ran out of guesses (5 for Tripoint) earns 0, however many answers were found.
test("a Tripoint game with a hint, a reveal and running out of guesses", async ({ page, api }) => {
  const id = await startGame(page, "Tripoints", 3);

  // Round 1: one hint, then the right answers.
  await expect(answerBox(page)).toBeVisible();
  const first = await api.round(id, 0);
  await page.getByRole("button", { name: /^Use a hint/ }).click();
  await expect(page.getByRole("button", { name: /^Use a hint/ })).toBeVisible();
  await guess(page, first.answers[0].name);
  const firstPosted = nextAnswerPosted(page);
  for (const answer of first.answers.slice(1)) {
    await guess(page, answer.name);
  }
  expect((await firstPosted).postDataJSON()).toEqual({
    answerState: "CORRECT",
    hintsUsed: 1,
    wrongGuesses: 0,
    answersFound: 3,
  });
  await expect(roundResult(page)).toHaveText(/✓/);
  await expect(roundScore(page)).toHaveText("18");
  await page.getByRole("button", { name: "Next round" }).click();

  // Round 2: find one of the three, then give up. The button asks for a second click.
  await expect(answerBox(page)).toBeVisible();
  const second = await api.round(id, 1);
  await guess(page, second.answers[0].name);
  await page.getByRole("button", { name: "Give up", exact: true }).click();
  const secondPosted = nextAnswerPosted(page);
  await page.getByRole("button", { name: "Tap again to give up" }).click();
  expect((await secondPosted).postDataJSON()).toEqual({
    answerState: "GAVE_UP",
    hintsUsed: 0,
    wrongGuesses: 0,
    answersFound: 1,
  });
  await expect(roundResult(page)).toHaveText(/× Answer revealed\s*\+0/);
  await expect(page.getByRole("img", { name: "0 of 20 points" })).toBeVisible();
  for (const answer of second.answers) {
    await expect(page.getByRole("group", { name: /Answers:/ })).toContainText(answer.name);
  }
  await page.getByRole("button", { name: "Next round" }).click();

  // Round 3: wrong guesses of real countries until the limit ends the round.
  await expect(answerBox(page)).toBeVisible();
  const third = await api.round(id, 2);
  const answerNames = new Set(
    third.answers.flatMap((a) => [a.name, ...a.additionalNames]).map((n) => n.toLowerCase()),
  );
  const wrong = (await api.countries())
    .map((country) => country.name)
    .filter((name) => /^[A-Za-z ]+$/.test(name) && !answerNames.has(name.toLowerCase()))
    .slice(0, 5);
  // 5 is GameType.TRIPOINT's guess limit, and what the round reports as its wrong guesses.
  expect(third.guessLimit).toBe(5);
  expect(wrong).toHaveLength(5);
  let thirdPosted: ReturnType<typeof nextAnswerPosted> | undefined;
  for (const [i, name] of wrong.entries()) {
    if (i === 4) {
      thirdPosted = nextAnswerPosted(page);
    }
    await guess(page, name);
    if (i < 4) {
      await expect(
        page.getByRole("img", { name: `${4 - i} of 5 lives left, 1 point each` }),
      ).toBeVisible();
    }
  }
  expect((await thirdPosted!).postDataJSON()).toEqual({
    answerState: "OUT_OF_GUESSES",
    hintsUsed: 0,
    wrongGuesses: third.guessLimit,
    answersFound: 0,
  });
  await expect(roundResult(page)).toHaveText(/× Out of guesses\s*\+0/);
  await page.getByRole("button", { name: "See results" }).click();

  // The summary.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your score" })).toHaveText(/18\s*out of 60/);
  await expect(page.getByText("Perfect rounds")).toBeVisible();
  await expect(page.getByText("0 of 3")).toBeVisible();
  const rounds = page.getByRole("button").filter({ hasText: /^\d\d/ });
  await expect(rounds).toHaveCount(3);
  await expect(rounds.nth(0)).toContainText("1 hint");
  await expect(rounds.nth(0)).toContainText(/18$/);
  await expect(rounds.nth(1)).toContainText(/0$/);
  await expect(rounds.nth(2)).toContainText("Out of lives");
  await expect(rounds.nth(2)).toContainText(/0$/);

  // Wide: the round table is beside the score, level with the heading. Narrow: it is below the actions.
  const heading = page.getByRole("heading", { name: "Round by round" });
  const h1 = page.getByRole("heading", { level: 1 });
  await page.setViewportSize({ width: 1280, height: 900 });
  const score = (await page.getByRole("region", { name: "Your score" }).boundingBox())!;
  const wide = (await heading.boundingBox())!;
  expect(wide.x).toBeGreaterThan(score.x + score.width);
  expect(Math.abs(wide.y - (await h1.boundingBox())!.y)).toBeLessThan(80);
  await page.setViewportSize({ width: 390, height: 900 });
  const actions = (await page.getByRole("button", { name: "Play another" }).boundingBox())!;
  expect((await heading.boundingBox())!.y).toBeGreaterThan(actions.y);
});
