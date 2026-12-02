import type { Page } from "@playwright/test";
import { answerBox, expect, test } from "../fixtures";

/** The id of the game the daily page stored for this browser. */
async function storedGameId(page: Page): Promise<string> {
  const raw = await page.evaluate(() => localStorage.getItem("gg-daily"));
  return JSON.parse(raw!).gameId;
}

test("the daily: play, share, come back, and a second player gets the same rounds", async ({
  page,
  api,
  browser,
  baseURL,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const dailyPosts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/daily-games")) {
      dailyPosts.push(request.url());
    }
  });

  // 1. Play: nothing is created until the button is clicked. Give up on every round.
  await page.goto("/daily");
  await expect(page.getByRole("heading", { name: "Daily challenge" })).toBeVisible();
  expect(dailyPosts).toHaveLength(0);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/daily$/);
  for (let round = 0; round < 5; round++) {
    await expect(answerBox(page)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Give up", exact: true }).click();
    await page.getByRole("button", { name: "Tap again to give up" }).click();
    await page.getByRole("button", { name: round < 4 ? "Next round" : "See results" }).click();
  }
  expect(dailyPosts).toHaveLength(1);
  const gameId = await storedGameId(page);
  const firstRound = await api.round(gameId, 0);

  // 2. The Daily done sheet opens once, and shares a spoiler-free text that links to /daily.
  const sheet = page.getByRole("dialog", { name: "Daily done" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("out of 100")).toBeVisible();
  await sheet.getByRole("button", { name: "Share result" }).click();
  await expect(sheet.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Geoggernaut Daily 20");
  expect(copied).toContain("🟥🟥🟥🟥🟥");
  expect(copied).toContain("/daily");
  expect(copied).not.toContain("/games/");
  await sheet.getByRole("button", { name: "See answers" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("heading", { name: "Today's five" })).toBeVisible();

  // 3. Reloading /daily works in the jar, shows the page with no sheet, and creates no game.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Today's five" })).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText(/Next daily in [0-9]+:[0-9][0-9]:[0-9][0-9]/)).toBeVisible();
  expect(dailyPosts).toHaveLength(1);

  // 4. Finishing started a streak of one day, which the home page header shows.
  const streak = await page.evaluate(() => localStorage.getItem("gg-daily-streak"));
  expect(JSON.parse(streak!).count).toBe(1);
  await page.goto("/");
  await expect(page.getByRole("banner").locator("[data-streak]")).toHaveText(/1-day streak/);
  await expect(page.getByRole("link", { name: /Daily challenge/ })).toHaveAccessibleName(
    /Next in [0-9]+:[0-9][0-9]:[0-9][0-9]/,
  );

  // 5. Another player (empty storage) gets a game of their own with the same rounds.
  const other = await browser.newContext({ baseURL });
  try {
    const otherPage = await other.newPage();
    await otherPage.goto("/daily");
    await otherPage.getByRole("button", { name: "Start" }).click();
    await expect(answerBox(otherPage)).toBeVisible();
    const otherId = await storedGameId(otherPage);
    expect(otherId).not.toBe(gameId);
    expect((await api.round(otherId, 0)).answers).toEqual(firstRound.answers);
  } finally {
    await other.close();
  }
});
