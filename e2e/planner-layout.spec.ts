import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// "Plan your own": excursions to choose on one side, the plan and its price always beside them.
const EL_JEM = "el-jem-kairouan-monastir-heritage";
const TUNIS = "tunis-medina-carthage-sidi-bou-said";
const euros = (text: string) => Number(/€\s?([\d,.]+)/.exec(text)![1].replace(",", ""));

async function open(page: Page, url = "/en/build-your-trip") {
  await page.goto(url);
  await waitForInteractive(page);
}

test("on a laptop the plan and its total stay beside the list while choosing", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page);
  const list = (await page.getByTestId("tb-catalogue").boundingBox())!;
  const plan = (await page.getByTestId("tb-plan-column").boundingBox())!;
  expect(plan.x).toBeGreaterThanOrEqual(list.x + list.width);
  expect(list.width).toBeGreaterThan(plan.width * 1.6);

  await page.getByTestId(`tb-add-${EL_JEM}`).click();
  const party = page.getByTestId("tb-party-total");
  await expect(party).toContainText("€98 for 2 Adults");
  await page.getByTestId("tb-picker-show-all").click();
  await page.getByTestId(`tb-add-${TUNIS}`).click();
  await expect(page.getByTestId(`tb-item-${TUNIS}`)).toHaveCount(1);
  // At the end of the list, the total and the button are still on screen.
  await page.getByTestId("tb-catalogue").locator("article").last().scrollIntoViewIfNeeded();
  await expect(party).toBeInViewport();
  await expect(page.getByTestId("tb-estimate-request")).toBeInViewport({ ratio: 1 });

  const before = euros(await party.innerText());
  await page.getByTestId("tb-adults-increment").click();
  await expect.poll(async () => euros(await party.innerText())).toBe(before * 1.5);
});

test("the button that adds a trip also takes it out again", async ({ page }) => {
  await open(page);
  const add = page.getByTestId(`tb-add-${EL_JEM}`);
  await expect(add).toHaveAttribute("aria-pressed", "false");
  await add.click();
  await expect(add).toHaveAttribute("aria-pressed", "true");
  await add.click();
  await expect(page.getByTestId(`tb-item-${EL_JEM}`)).toHaveCount(0);
  await expect(add).toHaveAttribute("aria-pressed", "false");
});

test("on a phone the excursions and the plan are two short views with the total in reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const trips = page.getByTestId("tb-view-trips");
  const plan = page.getByTestId("tb-view-plan");
  await expect(trips).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tb-plan-column")).toBeHidden();
  // The first excursion is on the first screen.
  const first = (await page.getByTestId("tb-catalogue").locator("article").first().boundingBox())!;
  expect(first.y).toBeLessThan(844);

  await page.getByTestId(`tb-add-${EL_JEM}`).click();
  // Choosing goes on in the list; the bar carries the total.
  await expect(page.getByTestId("tb-catalogue")).toBeVisible();
  await expect(page.getByTestId("tb-mobile-sticky-bar")).toContainText("€98");
  await expect(plan).toContainText("1");
  await plan.click();
  await expect(page.getByTestId("tb-catalogue")).toBeHidden();
  await expect(page.getByTestId(`tb-item-${EL_JEM}`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("a plan that is opened with trips in it shows the plan first on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, `/en/build-your-trip?tours=${EL_JEM}`);
  await expect(page.getByTestId(`tb-item-${EL_JEM}`)).toBeVisible();
});

test("contact, hotel and note are on one sheet, and the hotel may stay open", async ({ page }) => {
  await open(page, `/en/build-your-trip?tours=${EL_JEM}`);
  await page.getByTestId("tb-estimate-request").click();
  const sheet = page.getByTestId("tb-request-sheet");
  for (const id of ["#tb-first-name", "#tb-email", "#tb-phone", "#tb-notes"]) await expect(sheet.locator(id)).toBeVisible();
  await expect(sheet.getByTestId("tb-hotel-input")).toBeVisible();
  await expect(sheet).not.toContainText("Interests");
  // Contact comes first.
  const name = (await sheet.locator("#tb-first-name").boundingBox())!;
  const hotel = (await sheet.getByTestId("tb-hotel-input").boundingBox())!;
  expect(name.y).toBeLessThan(hotel.y);
  await sheet.locator("#tb-first-name").fill("Amira");
  await sheet.locator("#tb-last-name").fill("Ben Salem");
  await sheet.locator("#tb-email").fill("amira@example.com");
  await sheet.locator("#tb-phone").fill("+216 55 123 456");
  await page.getByTestId("tb-submit-quote").click();
  await expect(page.getByTestId("tb-quote-confirmation")).toBeVisible();
});
