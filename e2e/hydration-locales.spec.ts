import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// Server and browser must render the same text in every language. Bosnian
// dates and prices once differed because Chrome has no Bosnian Intl data.
const LOCALES = ["en", "pl", "fr", "de", "it", "bs"];
const PAGES = [
  "",
  "/tours",
  "/circuits",
  "/tours/el-jem-kairouan-monastir-heritage",
  "/circuits/ten-day-grand-tour-of-tunisia",
  "/destinations/djerba",
  "/build-your-trip",
  "/price-list",
  "/map",
];

for (const lang of LOCALES) {
  test(`no hydration or page errors on key pages (${lang})`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => {
      // WebKit reports a refused router prefetch (a "_rsc" request) as a page
      // error. It also happens on the 7b411a7 deployment and the click-through
      // navigation still works, so it is not a rendering or hydration fault.
      if (/_rsc=.*due to access control checks/.test(error.message)) return;
      errors.push(`${page.url()}: ${error.message}`);
    });
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat|#418|#423|#425|did not match/i.test(message.text())) {
        errors.push(`${page.url()}: ${message.text()}`);
      }
    });
    for (const path of PAGES) {
      await page.goto(`/${lang}${path}`);
      await waitForInteractive(page);
    }
    expect(errors).toEqual([]);
  });
}

test("Bosnian dates and prices use Bosnian forms in the browser", async ({ page }) => {
  await page.goto("/bs/price-list");
  await waitForInteractive(page);
  const formatted = await page.evaluate(() => [
    new Intl.DateTimeFormat("sr-Latn-BA", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 11, 1))),
    new Intl.NumberFormat("sr-Latn-BA", { style: "currency", currency: "EUR" }).format(1234.5),
  ]);
  expect(formatted).toEqual(["decembar", "1.234,50\u00a0€"]);
  await expect(page.locator("body")).not.toContainText(/\bM1[0-2]\b|\bM0[1-9]\b/);
});

// Pages are prerendered at build time. A guest opening them days later must not
// get a different first render: anything that depends on today waits for the
// browser's date (once the source of React error #418 on tour and planner pages).
test("no hydration error when a page is opened days after the build", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install({ time: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000) });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|#418|#423|#425|did not match/i.test(message.text())) {
      errors.push(`${page.url()}: ${message.text()}`);
    }
  });
  for (const path of ["/it", "/it/tours/el-jem-kairouan-monastir-heritage", "/en/build-your-trip", "/en/circuits/ten-day-grand-tour-of-tunisia", "/it/price-list?region=monastir&hotel=monastir-habib", "/pl/packages/essential-tunisia"]) {
    await page.goto(path);
    await waitForInteractive(page);
  }
  expect(errors).toEqual([]);
});
