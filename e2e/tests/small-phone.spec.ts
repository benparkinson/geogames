import type { Locator, Page } from "@playwright/test";
import { answerBox, expect, GAME_TYPES, guess, startGame, test } from "../fixtures";

const WIDTH = 360;
const HEIGHT = 640;
const KEYBOARD_HEIGHT = 352;

// Every game type (client/src/test/game-types.json), with the list its guesses come from. Games are started from the
// home page, never as the daily, so a run doesn't depend on its date. The rounds are random, so the layout has to hold
// for any of them.
const GAMES = GAME_TYPES.map(({ type, title, placeKind }) => ({ type, title, list: placeKind.toLowerCase() }));

test.use({ viewport: { width: WIDTH, height: HEIGHT } });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  expect(found).not.toBeNull();
  return found!;
}

function guessRow(page: Page, name: string) {
  return page.getByRole("listitem").filter({ has: page.getByText(name, { exact: true }) });
}

// The newest guess row must end above the lives row and be the element drawn there. Polled: the list scrolls
// after it has been resized.
async function expectLastGuessClear(page: Page, name: string) {
  const row = guessRow(page, name);
  await expect(async () => {
    const rowBox = await box(row);
    const status = await box(page.getByTestId("round-status"));
    expect(rowBox.y + rowBox.height).toBeLessThanOrEqual(status.y + 1);
    const onTop = await row.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return hit !== null && element.contains(hit);
    });
    expect(onTop).toBe(true);
  }).toPass({ timeout: 5_000 });
}

// Fakes the on-screen keyboard through the visual viewport, which GameLayout watches.
async function fakeKeyboard(page: Page) {
  await page.addInitScript(() => {
    const original = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height")!;
    Object.defineProperty(VisualViewport.prototype, "height", {
      get() {
        return (window as unknown as { __vvh?: number }).__vvh ?? original.get!.call(this);
      },
    });
  });
  return (height: number | null) =>
    page.evaluate(h => {
      (window as unknown as { __vvh?: number }).__vvh = h ?? undefined;
      window.visualViewport!.dispatchEvent(new Event("resize"));
    }, height);
}

for (const { type, title, list } of GAMES) {
  test(`${type}: on a small phone the map keeps its room and the newest guess stays in view`, async ({
    page,
    api,
    request,
  }) => {
    const setKeyboard = await fakeKeyboard(page);
    const id = await startGame(page, title, 3);
    await expect(answerBox(page)).toBeVisible();
    const round = await api.round(id, 0);
    const answers = round.answers.map(answer => answer.name);

    // The longest names are the worst case: their rows are the widest and can wrap.
    const names: { name: string }[] = await (await request.get(`/api/${list}`)).json();
    const wrong = names
      .map(place => place.name)
      .filter(name => !answers.includes(name))
      .sort((a, b) => b.length - a.length || a.localeCompare(b))
      .slice(0, Math.min(3, round.guessLimit - 1));
    for (const name of wrong) {
      await guess(page, name);
      await expect(guessRow(page, name)).toBeVisible();
    }
    // Hints come after the guesses: each one takes room from the list that already shows them.
    // Once the last is used the button reads "No hints left" and is disabled.
    // A hint takes two taps: the first changes the button's label.
    const hint = page.getByRole("button", { name: /^(Use a hint|Tap again to spend a hint|No hints left)/ });
    while (await hint.isEnabled()) {
      await hint.click();
    }

    const lastWrong = wrong[wrong.length - 1];
    await expectLastGuessClear(page, lastWrong);

    const map = page.locator("main");
    expect((await box(map)).height).toBeGreaterThanOrEqual(0.45 * HEIGHT - 1);
    for (const target of [answerBox(page), page.getByRole("button", { name: "Guess", exact: true })]) {
      const found = await box(target);
      expect(found.y).toBeGreaterThanOrEqual(0);
      expect(found.y + found.height).toBeLessThanOrEqual(HEIGHT);
      expect(found.x + found.width).toBeLessThanOrEqual(WIDTH);
    }

    await setKeyboard(KEYBOARD_HEIGHT);
    await expect(page.getByRole("navigation", { name: "Rounds" })).toBeHidden();
    expect((await box(map)).height).toBeGreaterThanOrEqual(0.28 * KEYBOARD_HEIGHT - 1);
    const input = await box(answerBox(page));
    expect(input.y).toBeGreaterThanOrEqual(0);
    expect(input.y + input.height).toBeLessThanOrEqual(KEYBOARD_HEIGHT);
    await expect(page.getByTestId("round-status")).toBeVisible();
    await expectLastGuessClear(page, lastWrong);
    const newest = await box(guessRow(page, lastWrong));
    expect(newest.y + newest.height).toBeLessThanOrEqual(KEYBOARD_HEIGHT);
    await setKeyboard(null);

    for (const name of answers) {
      await guess(page, name);
    }
    const next = page.getByRole("button", { name: /Next round/ });
    await expect(next).toBeVisible();
    const found = await box(next);
    // Within a pixel: the panel's fractional heights can put the button's edge a fraction below the screen.
    expect(found.y + found.height).toBeLessThanOrEqual(HEIGHT + 1);
  });
}

test("on a small phone short wrong guesses sit side by side as chips", async ({ page, api, request }) => {
  // On Hard a wrong guess carries no distance clue, so two short names always fit on one line.
  await page.goto("/");
  await page
    .getByRole("button")
    .filter({ has: page.getByText("Tripoints", { exact: true }) })
    .click();
  await page.getByRole("group", { name: "Difficulty" }).getByText("Hard", { exact: true }).click();

  const id = await startGame(page, "Tripoints", 3);
  await expect(answerBox(page)).toBeVisible();
  const answers = (await api.round(id, 0)).answers.map(answer => answer.name);
  const names: { name: string }[] = await (await request.get("/api/countries")).json();
  const short = names
    .map(place => place.name)
    .filter(name => !answers.includes(name))
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .slice(0, 2);

  for (const name of short) {
    await guess(page, name);
    await expect(guessRow(page, name)).toBeVisible();
  }

  expect((await box(guessRow(page, short[0]))).y).toBe((await box(guessRow(page, short[1]))).y);
});

test("on a small phone a lost round shows both answers and the map gives them room", async ({ page, api, request }) => {
  const id = await startGame(page, "Merged Countries", 3);
  await expect(answerBox(page)).toBeVisible();
  const round = await api.round(id, 0);
  const answers = round.answers.map(answer => answer.name);
  const names: { name: string }[] = await (await request.get("/api/countries")).json();
  // The longest names take the most rows.
  const wrong = names
    .map(place => place.name)
    .filter(name => !answers.includes(name))
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .slice(0, round.guessLimit);

  const map = page.locator("main");
  let mapHeight = 0;
  for (const [index, name] of wrong.entries()) {
    mapHeight = (await box(map)).height;
    await guess(page, name);
    // The last wrong guess ends the round, and the result panel lists the guesses on one line instead.
    if (index < wrong.length - 1) {
      await expect(guessRow(page, name)).toBeVisible();
    }
  }
  const next = page.getByRole("button", { name: /Next round/ });
  await expect(next).toBeVisible();

  const answerLine = page.getByRole("group", { name: /Answers:/ });
  await expect(answerLine).toBeVisible();
  await expect(async () => {
    const lineBox = await box(answerLine);
    expect(lineBox.y).toBeGreaterThanOrEqual(0);
    expect(lineBox.y + lineBox.height).toBeLessThanOrEqual((await box(next)).y + 1);
  }).toPass({ timeout: 5_000 });
  // The continue button takes focus without scrolling the answers away.
  await expect(next).toBeFocused();
  const found = await box(next);
  expect(found.y + found.height).toBeLessThanOrEqual(HEIGHT + 1);
  expect((await box(map)).height).toBeLessThan(mapHeight);
});

test("on a small phone the results header stays on one row, with Ko-fi below the results", async ({ page }) => {
  await page.goto("/daily");
  await page.getByRole("button", { name: "Start" }).click();
  for (let round = 0; round < 5; round++) {
    await expect(answerBox(page)).toBeVisible();
    await page.getByRole("button", { name: "Give up", exact: true }).click();
    await page.getByRole("button", { name: "Tap again to give up" }).click();
    await page.getByRole("button", { name: round < 4 ? "Next round" : "See results" }).click();
  }
  await expect(page.getByRole("heading", { level: 1, name: /^Daily challenge/ })).toBeVisible();

  // Finishing started a streak, so the header holds all it can: the title, the streak and the gear.
  const header = page.getByRole("banner");
  await expect(header.locator("[data-streak]")).toBeVisible();
  const title = await box(header.getByRole("link", { name: "Home" }));
  const gear = await box(header.getByRole("button", { name: "Settings" }));
  expect(gear.y).toBeLessThan(title.y + title.height);

  const kofi = page.getByRole("link", { name: /Buy me a coffee/ });
  await expect(kofi).toBeInViewport();
  // At the end of the page, where the sticky bar is no longer over the content.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const results = await box(page.getByRole("link", { name: "Free play" }));
  expect((await box(kofi)).y).toBeGreaterThanOrEqual(results.y + results.height);
});
