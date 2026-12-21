import { describe, expect, it } from "vitest";
import { ACTIVE_LOCALES } from "@/config/locales";
import { isDateAvailableForTour } from "@/lib/availability";
import { DEPARTURE_MINIMUM, getDepartureRuleCopy, needsDepartureMinimum } from "@/lib/departureRule";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { fitPackage } from "@/lib/packageFit";
import { PACKAGES, getPackage, matchingPackage, packageCities, packagePartyTotal, quotePackage } from "@/lib/packages";
import { spanOf } from "@/lib/planEdit";

const tours = new Map((await getLocalizedCatalogService("en")).getAllTours().map((t) => [t.slug, t]));
const now = new Date(2026, 11, 21, 12);
const essential = getPackage("essential-tunisia")!;
const fit = (slug: string, from: string, to: string, city = "monastir" as const) =>
  fitPackage(getPackage(slug)!, tours, city, from, to, now);

describe("the package price for a party", () => {
  const quote = quotePackage(essential, tours, "monastir")!;
  it("is the per-adult price times adults, with children at half", () => {
    expect(packagePartyTotal(quote, 2, 0)).toEqual({ perAdult: 202, perChild: 101, total: 404 });
    expect(packagePartyTotal(quote, 2, 1)).toEqual({ perAdult: 202, perChild: 101, total: 505 });
  });
  it("does not depend on how many adults come", () => {
    expect([1, 2, 4].map((adults) => packagePartyTotal(quote, adults, 0).perAdult)).toEqual([202, 202, 202]);
  });
});

describe("fitting a package into the stay", () => {
  it("needs as many days as the package has", () => {
    expect(fit("essential-tunisia", "2027-01-10", "2027-01-11")).toEqual({ ok: false, reason: "short" });
  });
  it("names the season when an excursion does not run then", () => {
    expect(fit("short-escapes", "2027-01-10", "2027-01-20")).toEqual({ ok: false, reason: "season" });
  });
  it("gives every excursion its own running day inside the stay", () => {
    for (const pkg of PACKAGES) {
      const month = pkg.slug === "short-escapes" ? "05" : "03";
      for (const city of packageCities(pkg, tours)) {
        const result = fitPackage(pkg, tours, city, `2027-${month}-01`, `2027-${month}-21`, now);
        expect(result.ok, `${pkg.slug} from ${city}`).toBe(true);
        if (!result.ok) continue;
        expect(result.days.map((d) => d.slug).sort()).toEqual([...pkg.tours].sort());
        const taken = result.days.flatMap((d) => spanOf(d.date, tours.get(d.slug)!.durationDays));
        expect(new Set(taken).size).toBe(taken.length);
        expect(taken.every((d) => d >= `2027-${month}-01` && d <= `2027-${month}-21`)).toBe(true);
        for (const d of result.days) {
          expect(isDateAvailableForTour(tours.get(d.slug)!, d.date, city, now).available, `${d.slug} ${d.date}`).toBe(true);
        }
      }
    }
  });
  it("uses another order when the package's own does not fit", () => {
    // Tuesday to Saturday: with the desert trip last it would return on Sunday, so it moves forward.
    expect(fit("essential-tunisia", "2027-01-12", "2027-01-16")).toEqual({
      ok: true,
      days: [
        { slug: "el-jem-kairouan-day", date: "2027-01-12" },
        { slug: "two-day-sahara-express", date: "2027-01-14" },
        { slug: "tunis-medina-carthage-sidi-bou-said", date: "2027-01-16" },
      ],
    });
  });
  it("says when no combination of running days fits", () => {
    expect(fit("essential-tunisia", "2027-01-12", "2027-01-15")).toEqual({ ok: false, reason: "days" });
  });
});

describe("finding the package a plan already holds", () => {
  it("needs all of its excursions", () => {
    expect(matchingPackage(essential.tours)?.slug).toBe("essential-tunisia");
    expect(matchingPackage([...essential.tours, "hergla-zriba-el-oulia"])?.slug).toBe("essential-tunisia");
    expect(matchingPackage(essential.tours.slice(1))).toBeUndefined();
  });
});

describe("the four-person departure rule", () => {
  it("covers shared one and two-day trips only", () => {
    expect(DEPARTURE_MINIMUM).toBe(4);
    expect(needsDepartureMinimum({ tier: "standard", durationDays: 1 })).toBe(true);
    expect(needsDepartureMinimum({ tier: "standard", durationDays: 2 })).toBe(true);
    expect(needsDepartureMinimum({ tier: "standard", durationDays: 3 })).toBe(false);
    expect(needsDepartureMinimum({ tier: "vip", durationDays: 1 })).toBe(false);
  });
  it("says so in every language, without promising another date", () => {
    for (const locale of ACTIVE_LOCALES) {
      const { line, below } = getDepartureRuleCopy(locale);
      expect(line).toContain("4");
      expect(below).toContain("4");
      expect(`${line} ${below}`).not.toMatch(/another date|drugi termin|innego terminu|anderen Termin|autre date|altra data/i);
    }
  });
});
