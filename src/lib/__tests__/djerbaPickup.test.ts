import { describe, expect, it } from "vitest";
import pickupData from "../../../data/djerba-pickup.json";
import excursions from "../../../data/excursions.json";
import {
  ACTIVE_EXCURSION_TYPES,
  LISTED_HOTELS,
  describePickupSelection,
  getListedHotel,
  hasPickupSchedule,
  pickupRangeFor,
  pickupSessionsFor,
  resolvePickup,
  searchPickupHotels,
} from "../djerbaPickup";

/**
 * The operator's timetable, read off the rendered document independently of
 * the data file: one row per excursion type, one time per printed column.
 */
const PRINTED: Record<string, string[]> = {
  "island-tour-morning": ["07:00", "07:05", "07:10", "07:15", "07:20", "07:25", "07:30", "07:35", "07:45", "07:50", "07:40", "07:30", "07:25", "07:15"],
  "boat-excursion": ["08:30", "08:25", "08:20", "08:15", "08:10", "08:05", "08:00", "07:50", "07:45", "07:35", "07:45", "07:35", "07:30", "07:25"],
  "south-two-day": ["05:55", "06:00", "06:10", "06:15", "06:20", "06:30", "06:35", "06:45", "06:55", "07:00", "06:45", "06:40", "06:35", "06:15"],
  "matmata-douz": ["05:55", "06:00", "06:10", "06:15", "06:20", "06:30", "06:35", "06:45", "06:55", "07:00", "06:45", "06:40", "06:35", "06:15"],
  "djerba-explore-morning": ["09:00", "09:05", "09:10", "09:15", "09:20", "09:25", "09:30", "09:40", "09:50", "10:00", "09:30", "09:20", "09:10", "09:00"],
  "ksar-ghilane": ["05:55", "06:00", "06:10", "06:15", "06:20", "06:30", "06:35", "06:45", "06:55", "07:00", "06:45", "06:40", "06:35", "06:15"],
  "island-tour-afternoon": ["13:15", "13:20", "13:25", "13:30", "13:35", "13:40", "13:45", "13:55", "14:05", "14:15", "13:35", "13:25", "13:20", "13:15"],
  "djerba-explore-afternoon": ["13:50", "13:55", "14:00", "14:05", "14:05", "14:10", "14:15", "14:20", "14:25", "14:35", "14:15", "14:05", "14:05", "14:00"],
  "djerbian-evening": ["17:55", "18:00", "18:05", "18:10", "18:15", "18:20", "18:25", "18:30", "18:40", "18:45", "18:20", "18:15", "18:10", "18:00"],
};

/** Hotels per printed column, as written in the document. */
const COLUMNS: string[][] = [
  ["SUN CLUB", "Holiday beach", "RADISON", "ULYSSE"],
  ["PETIT PALAIS", "CARIBBEN WORLD", "LES DUNES", "FIESTA"],
  ["V.RESORT", "BAYA B", "V.DAR MIDOUN", "KSAR"],
  ["CEDRIANA", "DJERBA BEACH", "VENICE", "MENINX", "RIADH MENINX", "ALDIANA"],
  ["D.AQUA RESORT", "CESAR PALACE", "PALAIS DES ILES"],
  ["ROYAL GARDEN", "YADIS", "MAHARI", "GOLF"],
  ["DAR JERBA"],
  ["CALIMERA", "RIM BEACH", "HELIOS BEACH", "ILYADE"],
  ["MOURADI MENZEL", "GOLF BEACH", "HARI", "R.KARTAGO"],
  ["PALMA ZUR", "CATILLE"],
  ["ODYSSE", "OASIS MARINE", "SANGO ZARZIS", "JEKTIS"],
  ["EDEN STAR", "LELLA MARIEM"],
  ["DIANA BEACH"],
  ["ZEPHIR ZARZIS", "ZITA BEACH"],
];

const tours = excursions as { slug: string; departureCitySlugs: string[] }[];

describe("operator pickup timetable data", () => {
  it("holds all nine printed rows with a time for each of the 14 columns", () => {
    expect(Object.keys(pickupData.times).sort()).toEqual(Object.keys(PRINTED).sort());
    for (const [row, times] of Object.entries(PRINTED)) {
      expect(pickupData.times[row as keyof typeof pickupData.times], row).toEqual(times);
    }
  });

  it("keeps every hotel in the column it is printed in", () => {
    expect(pickupData.groups).toHaveLength(14);
    pickupData.groups.forEach((group, i) => {
      expect(group.column).toBe(i + 1);
      expect(group.hotels.map((h) => h.sourceLabel), `column ${i + 1}`).toEqual(COLUMNS[i]);
    });
  });

  it("gives a hotel the time of its own column, not its neighbour's", () => {
    // Dar Jerba stands alone in column 7: island tour morning 07:30.
    expect(resolvePickup({ tourSlug: "djerba-hidden-gems-half-day", hotelId: "g07-dar-jerba", session: "morning" })).toMatchObject({
      kind: "scheduled",
      time: "07:30",
    });
    // Sun Club (column 1) and Mouradi Menzel (column 9) differ for the same row.
    const at = (id: string) =>
      resolvePickup({ tourSlug: "djerba-crocodile-park-heritage-museum", hotelId: id, session: "morning" });
    expect(at("g01-sun-club")).toMatchObject({ time: "09:00" });
    expect(at("g09-mouradi-menzel")).toMatchObject({ time: "09:50" });
    // Column 10 is typed "07:50" in the source; it is read as 07:50.
    expect(
      resolvePickup({ tourSlug: "djerba-hidden-gems-half-day", hotelId: "g10-palma-zur", session: "morning" }),
    ).toMatchObject({ time: "07:50" });
  });

  it("holds the Zarzis columns back: no hotel there is offered or given a time", () => {
    const held = pickupData.groups.filter((g) => g.status === "held");
    expect(held.map((g) => g.column)).toEqual([11, 12, 13, 14]);
    for (const group of held) {
      for (const hotel of group.hotels) {
        expect(getListedHotel(hotel.id)).toBeUndefined();
        expect(
          resolvePickup({ tourSlug: "djerba-crocodile-park-heritage-museum", hotelId: hotel.id, session: "morning" }),
        ).toEqual({ kind: "guide-confirmed", reason: "hotel-not-listed" });
      }
    }
    expect(LISTED_HOTELS.every((h) => h.column <= 10)).toBe(true);
    expect(searchPickupHotels("zarzis")).toEqual([]);
    expect(searchPickupHotels("zita")).toEqual([]);
  });

  it("never offers the boat excursion", () => {
    expect(ACTIVE_EXCURSION_TYPES.map((t) => t.id)).not.toContain("boat-excursion");
    const boat = pickupData.excursionTypes.find((t) => t.id === "boat-excursion");
    expect(boat?.status).toBe("excluded");
    expect(boat?.productSlugs).toEqual([]);
  });

  it("does not turn the evening row into a product without a supplier listing", () => {
    const evening = pickupData.excursionTypes.find((t) => t.id === "djerbian-evening");
    expect(evening?.status).toBe("unmatched");
    expect(evening?.productSlugs).toEqual([]);
  });

  it("is labelled as last season's operator reference, to be reconfirmed", () => {
    expect(pickupData.source.season).toBe(2025);
    expect(pickupData.source.provenance).toBe("operator-supplied");
    expect(pickupData.source.confirmation).toBe("unconfirmed-for-next-season");
  });

  it("points only at Djerba island products that exist", () => {
    for (const type of ACTIVE_EXCURSION_TYPES) {
      for (const slug of type.productSlugs) {
        const tour = tours.find((t) => t.slug === slug);
        expect(tour, `${type.id} → ${slug}`).toBeDefined();
        expect(tour!.departureCitySlugs).toEqual(["djerba"]);
      }
    }
  });
});

describe("hotel search", () => {
  it("finds a hotel by any word of its name, ignoring case, accents and punctuation", () => {
    expect(searchPickupHotels("calimera")[0].hotel.id).toBe("g08-calimera");
    expect(searchPickupHotels("PALAIS des îles")[0].hotel.id).toBe("g05-palais-des-iles");
    expect(searchPickupHotels("r kartago")[0].hotel.id).toBe("g09-r-kartago");
    expect(searchPickupHotels("midoun")[0].hotel.id).toBe("g03-v-dar-midoun");
  });

  it("accepts the common spelling of a misspelt printed name", () => {
    expect(searchPickupHotels("radisson")[0].hotel.id).toBe("g01-radisson");
    expect(searchPickupHotels("caribbean")[0].hotel.id).toBe("g02-caribbean-world");
  });

  it("matches only what is printed: no brand is guessed for an abbreviation", () => {
    expect(searchPickupHotels("vincci")).toEqual([]);
  });

  it("offers close matches as such and never picks one for the guest", () => {
    const results = searchPickupHotels("djerba aqua resort");
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].hotel.id).toBe("g05-d-aqua-resort");
    expect(searchPickupHotels("qqqq")).toEqual([]);
  });

  it("lists every offered hotel alphabetically for an empty query", () => {
    const all = searchPickupHotels("", 100);
    expect(all).toHaveLength(LISTED_HOTELS.length);
    expect(all.map((m) => m.hotel.display)).toEqual([...all.map((m) => m.hotel.display)].sort((a, b) => a.localeCompare(b)));
  });
});

describe("resolving a pickup", () => {
  it("asks for the session when a product runs morning and afternoon", () => {
    expect(
      resolvePickup({ tourSlug: "djerba-crocodile-park-heritage-museum", hotelId: "g03-ksar" }),
    ).toEqual({ kind: "guide-confirmed", reason: "session-needed" });
    expect(
      resolvePickup({ tourSlug: "djerba-crocodile-park-heritage-museum", hotelId: "g03-ksar", session: "afternoon" }),
    ).toMatchObject({ kind: "scheduled", time: "14:00", excursionTypeId: "djerba-explore-afternoon" });
  });

  it("leaves the pickup to the guide when the hotel is not printed, with no time", () => {
    expect(resolvePickup({ tourSlug: "djerba-hidden-gems-half-day", hotelId: "somewhere-else", session: "morning" })).toEqual({
      kind: "guide-confirmed",
      reason: "hotel-not-listed",
    });
    expect(resolvePickup({ tourSlug: "djerba-hidden-gems-half-day", session: "morning" })).toEqual({
      kind: "guide-confirmed",
      reason: "no-hotel-chosen",
    });
  });

  it("gives no time to a product without a timetable row", () => {
    expect(hasPickupSchedule("djerba-cultural-and-berber-heritage-day")).toBe(false);
    expect(resolvePickup({ tourSlug: "djerba-cultural-and-berber-heritage-day", hotelId: "g01-sun-club" })).toEqual({
      kind: "guide-confirmed",
      reason: "no-schedule",
    });
    // Mainland products are not part of the timetable at all.
    expect(hasPickupSchedule("two-day-sahara-express")).toBe(false);
  });

  it("describes a selection for summaries", () => {
    expect(
      describePickupSelection("djerba-hidden-gems-half-day", { hotelId: "g04-aldiana", session: "afternoon" }),
    ).toEqual({ hotel: "Aldiana", time: "13:30" });
    expect(
      describePickupSelection("djerba-hidden-gems-half-day", { hotelText: "  Hotel Nowhere ", session: "morning" }),
    ).toEqual({ hotel: "Hotel Nowhere", time: null });
  });

  it("summarises the earliest and latest pickup for lists", () => {
    expect(pickupRangeFor("djerba-crocodile-park-heritage-museum", "morning")).toEqual([
      { from: "09:00", to: "10:00", session: "morning" },
    ]);
    expect(pickupRangeFor("djerba-crocodile-park-heritage-museum", "afternoon")).toEqual([
      { from: "13:50", to: "14:35", session: "afternoon" },
    ]);
    expect(pickupSessionsFor("djerba-hidden-gems-half-day").map((s) => s.session)).toEqual(["morning", "afternoon"]);
  });

  it("matches the identical early rows to different products without changing the time", () => {
    // Three timetable rows share one set of times, so any of them gives the same pickup.
    const rows = ["south-two-day", "matmata-douz", "ksar-ghilane"].map((r) => pickupData.times[r as keyof typeof pickupData.times]);
    expect(rows[1]).toEqual(rows[0]);
    expect(rows[2]).toEqual(rows[0]);
  });
});
