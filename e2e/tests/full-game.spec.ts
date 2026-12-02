import type { Page } from "@playwright/test";
import { answerBox, expect, guess, roundResult, startGame, test } from "../fixtures";

/**
 * Starts listening for the next answer the page posts. Call it before the action that ends the
 * round, so the request isn't missed, and await the result afterwards.
 */
function nextAnswerPosted(page: Page) {
  return page.waitForRequest(
    (request) => request.method() === "POST" && /\/rounds\/\d+\/answers$/.test(request.url()),
  );
}

// The numbers come from model/Scoring: a correct round is worth 100, hints share a 50-point penalty
// between the type's hints (1 of Tripoint's 3 costs 17, so 83), a revealed round and a round that ran
// out of guesses (5 for Tripoint) earn their share of that, found answers out of 3 (1 of 3 is 33), so 0 with none found.
test("a Tripoint game with a hint, a reveal and running out of guesses", async ({ page, api }) => {
  const id = await startGame(page, "Tripoints", 3);

  // Round 1: one hint, then the right answers.
  await expect(answerBox(page)).toBeVisible();
  const first = await api.round(id, 0);
  await page.getByRole("button", { name: /Hint .*· 3 left/ }).click();
  await expect(page.getByRole("button", { name: /Hint .*· 2 left/ })).toBeVisible();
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
  await expect(roundResult(page)).toHaveText(/Correct!\s*\+18/);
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
  await expect(roundResult(page)).toHaveText(/Answer revealed\s*\+2/);
  await expect(page.getByRole("img", { name: /Found 1 of 3/ })).toBeVisible();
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
        page.getByRole("status", { name: i === 3 ? "1 life left" : `${4 - i} lives left` }),
      ).toBeVisible();
    }
  }
  expect((await thirdPosted!).postDataJSON()).toEqual({
    answerState: "OUT_OF_GUESSES",
    hintsUsed: 0,
    wrongGuesses: third.guessLimit,
    answersFound: 0,
  });
  await expect(roundResult(page)).toHaveText(/Out of guesses\s*\+0/);
  await page.getByRole("button", { name: "See results" }).click();

  // The summary.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your score" })).toHaveText(/11\s*out of 30/);
  await expect(page.getByText("Perfect rounds")).toBeVisible();
  await expect(page.getByText("0 of 3")).toBeVisible();
  const rounds = page.getByRole("button").filter({ hasText: /^\d\d/ });
  await expect(rounds).toHaveCount(3);
  await expect(rounds.nth(0)).toContainText("1 hint");
  await expect(rounds.nth(0)).toContainText(/9$/);
  await expect(rounds.nth(1)).toContainText(/2$/);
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
