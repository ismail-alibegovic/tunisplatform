import { expect, test } from "@playwright/test";
import { pickBookingDate, waitForInteractive } from "./helpers/ready";

const TOUR = "/en/tours/el-jem-kairouan-monastir-heritage?city=monastir";

test("the calendar opens over the card, offers departure days only and closes after the choice", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(TOUR);
  await waitForInteractive(page);
  const card = page.getByTestId("desktop-booking-module");
  await expect(card.locator("input[type='date']")).toHaveCount(0);
  const button = card.getByTestId("booking-date-button");
  const submit = card.getByTestId("booking-submit-btn");
  const before = await submit.boundingBox();
  await button.click();
  const calendar = card.getByTestId("booking-calendar");
  await expect(calendar).toBeVisible();
  // Nothing in the card moves.
  expect((await submit.boundingBox())!.y).toBeCloseTo(before!.y, 0);

  await calendar.getByTestId("booking-calendar-month").selectOption("2027-03");
  // Monday, Tuesday, Thursday and Saturday; never a Wednesday.
  await expect(calendar.locator('[data-iso="2027-03-10"]')).toBeDisabled();
  await expect(calendar.getByTestId("booking-calendar-day-2027-03-11")).toBeEnabled();
  await calendar.getByTestId("booking-calendar-day-2027-03-11").click();
  await expect(calendar).toHaveCount(0);
  await expect(button).toHaveAttribute("data-date", "2027-03-11");
  await expect(button).toBeFocused();
  await expect(submit).toBeEnabled();
});

test("the keyboard moves between departures; Escape and a press outside close it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${TOUR}&date=2027-03-11`);
  await waitForInteractive(page);
  const card = page.getByTestId("desktop-booking-module");
  await card.getByTestId("booking-date-button").click();
  await expect(card.getByTestId("booking-calendar-day-2027-03-11")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(card.getByTestId("booking-calendar-day-2027-03-13")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(card.getByTestId("booking-calendar")).toHaveCount(0);
  await card.getByTestId("booking-date-button").click();
  await page.locator("h1").first().click();
  await expect(card.getByTestId("booking-calendar")).toHaveCount(0);
});

test("on a phone it fits the sheet, and Escape closes only the calendar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(TOUR);
  await waitForInteractive(page);
  await page.getByTestId("mobile-booking-open-btn").click();
  const sheet = page.locator('[role="dialog"]').last();
  await pickBookingDate(sheet, "2027-03-11");
  await sheet.getByTestId("booking-date-button").click();
  const calendar = sheet.getByTestId("booking-calendar");
  const box = (await calendar.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  const day = (await calendar.getByTestId("booking-calendar-day-2027-03-13").boundingBox())!;
  expect(Math.min(day.width, day.height)).toBeGreaterThanOrEqual(40);
  await page.keyboard.press("Escape");
  await expect(calendar).toHaveCount(0);
  await expect(sheet).toBeVisible();
});
