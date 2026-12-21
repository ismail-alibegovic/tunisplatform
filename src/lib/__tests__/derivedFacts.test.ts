import { describe, expect, it } from "vitest";
import { inferMeals } from "@/components/tour-detail/QuickFacts";
import { ACTIVE_LOCALES } from "@/config/locales";
import { getCircuitPlan } from "@/lib/circuitPlan";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";

/** Facts read from wording must not change with the language of the page. */
describe("facts derived from texts are the same in every language", () => {
  it("meals of every excursion", async () => {
    const english = new Map((await getLocalizedTours("en")).map((t) => [t.slug, inferMeals(t)]));
    for (const locale of ACTIVE_LOCALES) {
      for (const tour of await getLocalizedTours(locale)) {
        // These show "confirmed on inquiry" whatever the list says.
        if (tour.confirmationStatus === "sample-unconfirmed") continue;
        expect.soft(inferMeals(tour), `${locale} ${tour.slug}`).toBe(english.get(tour.slug));
      }
    }
    expect(english.get("djerba-home-cooking-class")).toBe("meal");
  });

  it("camp or hotel on every night of every circuit", async () => {
    const stays = async (locale: (typeof ACTIVE_LOCALES)[number]) =>
      (await getLocalizedCircuits(locale)).map((t) => `${t.slug}: ${getCircuitPlan(t, locale)?.stays.map((s) => s.type)}`);
    const english = await stays("en");
    for (const locale of ACTIVE_LOCALES) expect.soft(await stays(locale), locale).toEqual(english);
  });
});
