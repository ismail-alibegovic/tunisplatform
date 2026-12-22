import { expect, test } from "@playwright/test";

// The team is presented as one: its experience, its languages, no single names.
for (const lang of ["en", "bs", "pl", "de", "fr", "it"]) {
  test(`home and About speak of one team, not of single guides (${lang})`, async ({ page }) => {
    for (const path of ["", "/about"]) {
      await page.goto(`/${lang}${path}`);
      const team = page.getByTestId("team-points");
      await expect(team.getByRole("listitem")).toHaveCount(3);
      await expect(page.locator("main")).toContainText("20+");
      await expect(page.locator("main")).not.toContainText(/Maher|Sghair|Zouhaier/);
    }
  });
}
