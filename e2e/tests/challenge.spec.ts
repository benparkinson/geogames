import type { Page } from "@playwright/test";
import { answerBox, expect, startGame, test } from "../fixtures";

/** Plays a three-round game to its results page, giving up on every round. */
async function giveUpEveryRound(page: Page): Promise<void> {
  for (let round = 0; round < 3; round++) {
    await expect(answerBox(page)).toBeVisible();
    await page.getByRole("button", { name: "Give up", exact: true }).click();
    await page.getByRole("button", { name: "Tap again to give up" }).click();
    await page.getByRole("button", { name: round < 2 ? "Next round" : "See results" }).click();
  }
}

test("challenge a friend: finish a game, share the link, and a friend plays the same rounds", async ({
  page,
  api,
  browser,
  baseURL,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);

  // 1. Play a three-round game, giving up on every round.
  const sourceId = await startGame(page, "Tripoints", 3);
  await expect(page.getByText("Free play", { exact: true })).toBeVisible();
  await giveUpEveryRound(page);

  // 2. The summary copies a spoiler-free text with a challenge link.
  await page.getByRole("button", { name: "Challenge a friend" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  // "Copied" sits in the middle of the button, however many lines the label it replaces took.
  const button = (await page.getByRole("button", { name: "Copied" }).boundingBox())!;
  // The text's own box: its element is stretched to the height of the label it replaces.
  const wordMiddle = await page.getByText("Copied", { exact: true }).evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { top, height } = range.getBoundingClientRect();
    return top + height / 2;
  });
  expect(Math.abs(wordMiddle - (button.y + button.height / 2))).toBeLessThan(2);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("can you beat my score?");
  expect(copied).toContain("🟥");
  expect(copied).not.toContain("/games/");
  const link = new URL(copied.split("\n").find((line) => line.includes("/challenge?id="))!);
  expect(link.origin).toBe("https://geoggernaut.com");

  // 3. A friend opens the link (on this server, not the live site): nothing starts until Start round 1, and each one is a
  // new game.
  const friend = await browser.newContext({ baseURL });
  const friendPage = await friend.newPage();
  const gameIds: string[] = [];
  for (let i = 0; i < 2; i++) {
    await friendPage.goto(link.pathname + link.search);
    await expect(
      friendPage.getByText("The same three tripoints on Normal. Can you beat their score?"),
    ).toBeVisible();
    await friendPage.getByRole("button", { name: "Start round 1" }).click();
    await expect(friendPage).toHaveURL(/\/games\/[0-9a-f-]{36}$/);
    await expect(friendPage.getByText("Challenge · Tripoints", { exact: true })).toBeVisible();
    gameIds.push(friendPage.url().split("/").pop()!);
  }
  expect(gameIds[0]).not.toBe(gameIds[1]);
  expect(gameIds[0]).not.toBe(sourceId);

  // 4. The copy has the same round as the original.
  const original = await api.round(sourceId, 0);
  const copy = await api.round(gameIds[0], 0);
  expect(copy).toEqual(original);

  // 5. The friend finishes, takes second place (the earlier entry wins a tie), enters initials and replies with
  // the same link.
  await friend.grantPermissions(["clipboard-read", "clipboard-write"]);
  await giveUpEveryRound(friendPage);
  const table = friendPage.getByRole("list", { name: "Leaderboard" });
  await expect(table.getByRole("listitem")).toHaveCount(2);
  const initials = friendPage.getByRole("textbox", { name: "Your initials for the leaderboard" });
  // The box is closed on all sides: the Save beside it draws no border of its own.
  await expect(initials).toHaveCSS("border-right-style", "solid");
  await initials.fill("abc");
  await friendPage.getByRole("button", { name: "Save" }).click();
  await expect(table.getByRole("listitem").nth(1)).toContainText("ABC");
  await friendPage.getByRole("button", { name: "Share", exact: true }).click();
  await expect(friendPage.getByRole("button", { name: "Pass it on" })).toBeVisible();
  await friendPage.getByRole("button", { name: "Reply with your score" }).click();
  await expect(friendPage.getByRole("button", { name: "Copied" })).toBeVisible();
  const reply = await friendPage.evaluate(() => navigator.clipboard.readText());
  expect(reply).toContain("I matched your score on your Geoggernaut Tripoints challenge!");
  expect(reply).toContain("0 / 60, 2nd of 2\n");
  expect(reply).toContain(link.href);

  // 6. Both browsers have played it now: opening the link again shows the result, not Start round 1.
  for (const played of [friendPage, page]) {
    await played.goto(link.pathname + link.search);
    await expect(
      played.getByRole("heading", { name: "You've played this challenge" }),
    ).toBeVisible();
    await expect(played.getByText("You scored 0 / 60. You're tied for the lead!")).toBeVisible();
    await expect(played.getByRole("button", { name: "Start round 1" })).toHaveCount(0);
  }
  await friend.close();
});

test("challenge a friend before playing: the friend plays first and both reach the leaderboard", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);

  // 1. Tick the box: the game opens on the invite card, not on round 1.
  await page.goto("/");
  await page.getByRole("button", { name: /^Tripoints/ }).click();
  await page.getByRole("radio", { name: "3" }).check({ force: true });
  await page.getByRole("checkbox", { name: "Challenge a friend" }).check();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page).toHaveURL(/\/games\/[0-9a-f-]{36}\?invite=1$/);
  await expect(answerBox(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Copy challenge link" }).click();
  await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(
    "I've set you a Geoggernaut Tripoints challenge: 3 rounds. Can you beat me?",
  );
  const link = new URL(copied.split("\n")[1]);

  // 2. A friend plays to the end before the creator has started.
  const friend = await browser.newContext({ baseURL });
  const friendPage = await friend.newPage();
  await friendPage.goto(link.pathname + link.search);
  await expect(friendPage.getByText("Your friend hasn't played yet")).toBeVisible();
  await friendPage.getByRole("button", { name: "Start round 1" }).click();
  await expect(friendPage.getByText("Challenge · Tripoints", { exact: true })).toBeVisible();
  await giveUpEveryRound(friendPage);

  // 3. The creator starts, finishes and joins the leaderboard.
  await page.getByRole("button", { name: "Start round 1" }).click();
  await expect(page).toHaveURL(/\/games\/[0-9a-f-]{36}$/);
  await giveUpEveryRound(page);
  await expect(page.getByRole("list", { name: "Leaderboard" }).getByRole("listitem")).toHaveCount(
    2,
  );
  await friend.close();
});
