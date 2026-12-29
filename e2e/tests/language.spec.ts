import { answerBox, expect, test, type Answer } from "../fixtures";

test.describe("a German browser", () => {
  test.use({ locale: "de-DE" });

  test("sees the home page in German, and the Language setting can switch back", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("group", { name: "Wähle ein Spiel" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Daily" })).toBeVisible();

    await page.getByRole("button", { name: "Einstellungen" }).click();
    // Click the option's visible label: its radio is hidden.
    await page
      .getByRole("group", { name: "Sprache" })
      .getByText("English", { exact: true })
      .click();
    await expect(page.getByRole("group", { name: "Choose a game" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("a country typed in German is accepted as that answer and shown in German", async ({
    page,
    api,
  }) => {
    const countries = (await api.countries()) as (Answer & {
      translations?: Record<string, string[]>;
    })[];
    const germanName = (name: string) =>
      countries.find((country) => country.name === name)?.translations?.de?.[0];

    // Start Tripoints games until an answer's German name differs from its English names (most do,
    // such as Deutschland). A cap keeps a data change from looping forever.
    const MAX_GAMES = 10;
    let found: { german: string } | undefined;
    for (let attempt = 0; attempt < MAX_GAMES && !found; attempt++) {
      await page.goto("/");
      await page
        .getByRole("button")
        .filter({ has: page.getByText("Tripoints", { exact: true }) })
        .click();
      await page.getByRole("group", { name: "Runden" }).getByText("3", { exact: true }).click();
      await page.getByRole("button", { name: "Spiel starten" }).click();
      await expect(page).toHaveURL(/\/games\/[0-9a-f-]{36}$/);
      const id = page.url().split("/").pop()!;

      const { answers } = await api.round(id, 0);
      for (const answer of answers) {
        const german = germanName(answer.name);
        const english = [answer.name, ...answer.additionalNames].map((n) => n.toLowerCase());
        if (german && !english.includes(german.toLowerCase())) found = { german };
      }
    }
    expect(found, `no tripoint with a German country name in ${MAX_GAMES} games`).toBeDefined();

    await answerBox(page).fill(found!.german);
    await page.getByRole("button", { name: "Raten", exact: true }).click();
    await expect(page.getByRole("group", { name: "Antworten: 1 von 3 gefunden" })).toContainText(
      found!.german,
    );
  });
});
