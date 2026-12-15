import { describe, expect, it } from "vitest";
import { evaluateCatalogue } from "@/components/tours/catalogueEngine";
import {
  getHolidayDays,
  MAX_HOLIDAY_DAYS,
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
} from "@/components/tours/catalogueFilters";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { toTourIndex } from "@/lib/tourIndex";

const catalog = await getLocalizedCatalogService("en");
const index = toTourIndex(catalog.getAllTours());

const run = (query: Record<string, string>) =>
  evaluateCatalogue(index, parseInitialCatalogueFilters(query), "duration", "en");
const ids = (entries: { tour: { id: string } }[]) =>
  entries.map(({ tour }) => tour.id).sort();

describe("holiday date range in the catalogue", () => {
  it("lists every day of the stay, both ends included", () => {
    expect(getHolidayDays("2027-07-05", "")).toEqual(["2027-07-05"]);
    expect(getHolidayDays("2027-07-05", "2027-07-07")).toEqual([
      "2027-07-05",
      "2027-07-06",
      "2027-07-07",
    ]);
    // Over a month end.
    expect(getHolidayDays("2027-07-30", "2027-08-02")).toHaveLength(4);
  });

  it("falls back to the single date for an end that is not a valid stay", () => {
    expect(getHolidayDays("2027-07-05", "2027-07-05")).toEqual(["2027-07-05"]);
    expect(getHolidayDays("2027-07-05", "2027-07-01")).toEqual(["2027-07-05"]);
    expect(getHolidayDays("2027-07-05", "not-a-date")).toEqual(["2027-07-05"]);
    expect(getHolidayDays("", "2027-07-07")).toEqual([]);
    const tooLong = `2027-07-${String(5 + MAX_HOLIDAY_DAYS).padStart(2, "0")}`;
    expect(getHolidayDays("2027-07-05", tooLong)).toEqual(["2027-07-05"]);
  });

  it("keeps the end date in the URL only with a valid start", () => {
    const valid = parseInitialCatalogueFilters({
      date: "2027-07-05",
      until: "2027-07-11",
    });
    expect(valid.until).toBe("2027-07-11");
    expect(serializeCatalogueFilters(valid).get("until")).toBe("2027-07-11");

    expect(parseInitialCatalogueFilters({ until: "2027-07-11" }).until).toBe("");
    expect(
      parseInitialCatalogueFilters({ date: "2027-07-05", until: "2027-07-01" })
        .until,
    ).toBe("");
    expect(
      serializeCatalogueFilters({ ...valid, date: "" }).has("until"),
    ).toBe(false);
  });

  it("returns exactly the trips that run on at least one day of the stay", () => {
    const days = getHolidayDays("2027-01-04", "2027-01-10");
    const stay = run({ date: days[0], until: days[days.length - 1] });

    const perDay = days.map((date) => ({
      date,
      ids: new Set(ids(run({ date }).availableTours)),
    }));
    const union = [...new Set(perDay.flatMap(({ ids: set }) => [...set]))].sort();

    expect(ids(stay.availableTours)).toEqual(union);
    // Nothing is listed both as running and as not running.
    const running = new Set(ids(stay.availableTours));
    expect(stay.unavailableOnDate.some(({ tour }) => running.has(tour.id))).toBe(
      false,
    );
    expect(stay.availableTours.length + stay.unavailableOnDate.length).toBe(
      run({}).availableTours.length,
    );

    for (const { tour, matchingDates } of stay.availableTours) {
      const expected = perDay
        .filter(({ ids: set }) => set.has(tour.id))
        .map(({ date }) => date);
      expect(matchingDates).toEqual(expected);
    }
  });

  it("respects the town as the single-date search does", () => {
    const stay = run({
      city: "tunis",
      date: "2027-07-05",
      until: "2027-07-11",
    });
    const singles = getHolidayDays("2027-07-05", "2027-07-11").flatMap((date) =>
      ids(run({ city: "tunis", date }).availableTours),
    );
    expect(ids(stay.availableTours)).toEqual([...new Set(singles)].sort());
  });
});

describe("operator credentials", () => {
  it("shows nothing the operator has not supplied", async () => {
    const { resolveOperatorCredentials } = await import("@/config/brand");
    expect(resolveOperatorCredentials({})).toEqual({
      legalEntity: null,
      licence: null,
      insurance: null,
    });
    expect(
      resolveOperatorCredentials({ NEXT_PUBLIC_OPERATOR_LICENCE: "  " }).licence,
    ).toBeNull();
    expect(
      resolveOperatorCredentials({ NEXT_PUBLIC_OPERATOR_LICENCE: "ONTT 123" })
        .licence,
    ).toBe("ONTT 123");
  });
});
