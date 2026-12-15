import { expect, test } from "../fixtures";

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
    await page.getByRole("radio", { name: "English" }).click();
    await expect(page.getByRole("group", { name: "Choose a game" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
