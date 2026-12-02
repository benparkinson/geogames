import { answerBox, expect, GAME_TYPES, guess, roundResult, roundScore, startGame, test } from "../fixtures";

// Every game type (client/src/test/game-types.json) plus RANDOM, the mix of all of them.
const GAMES = [...GAME_TYPES, { type: "RANDOM", title: "Mixed" }];

// The home page's smallest game is 3 rounds, so each game is played for 3 rounds (30 points).
const ROUNDS = 3;

for (const { type, title } of GAMES) {
  test(`${type}: play every round right first time`, async ({ page, api }) => {
    const id = await startGame(page, title, ROUNDS);
    await expect(page.locator(".leaflet-container")).toBeVisible();

    for (let round = 0; round < ROUNDS; round++) {
      // The answer box is only there once this round has loaded and is still being played.
      await expect(answerBox(page)).toBeVisible();
      const { answers } = await api.round(id, round);

      for (const answer of answers) {
        await guess(page, answer.name);
      }
      await expect(roundResult(page)).toHaveText(/✓ (Correct!|Both|All three)/);
      await expect(roundScore(page)).toHaveText("20");

      await page
        .getByRole("button", { name: round < ROUNDS - 1 ? "Next round" : "See results" })
        .click();
    }

    // Full marks, and every round perfect.
    const max = ROUNDS * 20;
    await expect(page.getByRole("region", { name: "Your score" })).toContainText(
      new RegExp(`${max}\\s*out of ${max}`),
    );
    await expect(
      page.getByRole("definition").filter({ hasText: `${ROUNDS} of ${ROUNDS}` }),
    ).toBeVisible();
  });
}
