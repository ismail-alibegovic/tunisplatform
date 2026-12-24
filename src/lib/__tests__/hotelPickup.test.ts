import { describe, expect, it } from "vitest";
import {
  MAINLAND_SHEETS,
  citiesWithPickupSchedule,
  describePickupSelection,
  findListedHotelByName,
  getListedHotel,
  hasPickupSchedule,
  pickupFromQuery,
  pickupRangeFor,
  plannedPickupText,
  resolvePickup,
  searchPickupHotels,
} from "../hotelPickup";

/**
 * The operator's mainland pickup sheets: Monastir, Hammamet and Sousse from the
 * photographs of 20 December 2026, matched by the Word documents of 24 December
 * 2026, which also give the full Mahdia sheet. Typed again from the source, one printed row per line, columns:
 * SUD 2J, TCSBS 01J, KAIR/ELJEM, UDHNA/SIDI BOU, FRIGUIA 1/2, FRIGUIA ZULU, BIZERTE 01J.
 * Each data row must match exactly; a change to the data needs a new source.
 */
const PRINTED: [string, string, string][] = [
  ["monastir", "Habib", "05:45 05:45 05:45 05:45 07:15 13:00 05:45"],
  ["monastir", "Regency", "05:45 05:45 05:45 05:45 07:15 13:00 05:45"],
  ["monastir", "Serail", "06:00 06:00 06:00 06:00 07:30 13:10 06:00"],
  ["monastir", "Rosa Beach", "06:00 06:00 06:00 06:00 07:30 13:10 06:00"],
  ["monastir", "Royal Thalassa", "06:00 06:00 06:00 06:00 07:30 13:10 06:00"],
  ["monastir", "Kuriat Palace", "06:05 06:05 06:05 06:05 07:30 13:15 06:05"],
  ["monastir", "Bella Vista", "06:05 06:05 06:05 06:05 07:30 13:15 06:05"],
  ["monastir", "One resort Jockey", "06:10 06:10 06:10 06:10 07:40 13:20 06:10"],
  ["monastir", "Hilton", "06:10 06:10 06:10 06:10 07:40 13:20 06:10"],
  ["monastir", "Sahara Beach", "06:15 06:15 06:15 06:15 07:45 13:20 06:15"],
  ["monastir", "Tropicana", "06:15 06:15 06:15 06:15 07:45 13:25 06:15"],
  ["monastir", "Neptunia", "06:15 06:15 06:15 06:15 07:50 13:25 06:15"],
  ["monastir", "Liberty", "06:15 06:15 06:15 06:15 07:50 13:25 06:15"],
  ["monastir", "One resort Aqua", "06:20 06:20 06:20 06:20 07:55 13:30 06:20"],
  ["monastir", "Shams Holiday", "06:25 06:25 06:25 06:25 08:00 13:30 06:25"],
  ["monastir", "Caribien world Mon", "06:25 06:25 06:25 06:25 08:00 13:30 06:25"],
  ["monastir", "Houda Golf", "06:30 06:30 06:30 06:30 08:00 13:35 06:30"],
  ["monastir", "Mouradi Skanes", "06:30 06:30 06:30 06:30 08:10 13:35 06:30"],
  ["monastir", "Blue Beach", "06:30 06:30 06:30 06:30 08:10 13:35 06:30"],
  ["hammamet", "Pyramides", "04:30 06:30 04:30 06:30 07:15 12:30 06:30"],
  ["hammamet", "Omar Khayem", "04:30 06:30 04:30 06:30 07:20 12:40 06:30"],
  ["hammamet", "Dar Khayem", "04:30 06:30 04:30 06:30 07:20 12:40 06:30"],
  ["hammamet", "Delphino Beach", "04:40 06:40 04:40 06:40 07:30 12:50 06:40"],
  ["hammamet", "Hammamet Beach", "04:40 06:40 04:40 06:40 07:35 12:55 06:40"],
  ["hammamet", "Zenith", "04:40 06:40 04:40 06:40 07:40 13:00 06:40"],
  ["hammamet", "President", "04:45 06:45 04:45 06:45 07:45 13:05 06:45"],
  ["hammamet", "One resort Premium", "04:50 06:55 04:50 06:55 07:50 13:10 06:55"],
  ["hammamet", "Nozha beach", "05:00 07:00 05:00 07:00 07:50 13:10 07:00"],
  ["hammamet", "Nahrawes", "05:00 07:00 05:00 07:00 07:50 13:10 07:00"],
  ["hammamet", "Aziza", "05:05 07:05 05:05 07:05 07:55 13:15 07:05"],
  ["hammamet", "Mediterranee", "05:05 07:05 05:05 07:05 07:55 13:15 07:05"],
  ["hammamet", "Royal Azur", "05:15 07:15 05:15 07:15 08:00 13:20 07:15"],
  ["hammamet", "Sol Azur", "05:15 07:15 05:15 07:15 08:00 13:20 07:15"],
  ["hammamet", "Bel Azur", "05:15 07:15 05:15 07:15 08:00 13:20 07:15"],
  ["hammamet", "Hammamet Hotel", "05:20 07:20 05:20 07:20 08:10 13:30 07:20"],
  ["hammamet", "Les orangers beach", "05:20 07:20 05:20 07:20 08:10 13:30 07:20"],
  ["hammamet", "Les orangers Garden", "05:20 07:20 05:20 07:20 08:10 13:30 07:20"],
  ["hammamet", "Steigenberger", "05:25 07:25 05:25 07:25 08:15 13:35 07:25"],
  ["hammamet", "Samira", "05:30 07:30 05:30 07:30 08:20 13:40 07:30"],
  ["hammamet", "Mirage", "05:30 07:30 05:30 07:30 08:20 13:45 07:30"],
  ["hammamet", "Marco polo", "05:35 07:35 05:35 07:35 08:25 13:45 07:35"],
  ["hammamet", "Medina Solaria", "05:35 07:35 05:35 07:35 08:25 13:45 07:35"],
  ["hammamet", "Lala Baya", "05:40 07:40 05:40 07:40 08:25 13:45 07:40"],
  ["hammamet", "Mouradi hammamet", "05:40 07:40 05:40 07:40 08:25 13:45 07:40"],
  ["hammamet", "Mouradi Manzah", "05:40 07:40 05:40 07:40 08:25 13:45 07:40"],
  ["hammamet", "Safir", "05:40 07:40 05:40 07:40 08:25 13:45 07:40"],
  ["hammamet", "Diar Lemdina", "05:45 07:50 05:45 07:50 08:30 13:50 07:50"],
  ["hammamet", "Eden yasmin", "05:45 07:50 05:45 07:50 08:30 13:50 07:50"],
  ["hammamet", "Zodiac", "05:45 07:50 05:45 07:50 08:30 13:50 07:50"],
  ["hammamet", "Averoes", "05:45 07:50 05:45 07:50 08:30 13:50 07:50"],
  ["hammamet", "Taj Soltan", "05:50 08:00 05:50 08:00 08:35 14:00 08:00"],
  ["hammamet", "Hambra", "05:50 08:00 05:50 08:00 08:35 14:00 08:00"],
  ["hammamet", "Medina Belisaire", "05:50 08:00 05:50 08:00 08:35 14:00 08:00"],
  ["hammamet", "Blue Marine", "05:50 08:00 05:50 08:00 08:35 14:00 08:00"],
  ["sousse", "Sousse Palace", "06:40 06:25 06:35 06:25 07:20 13:20 06:25"],
  ["sousse", "Residence Boujafer", "06:40 06:25 06:35 06:25 07:20 13:20 06:25"],
  ["sousse", "Riadh Palms/Mövenpick", "06:30 06:30 06:30 06:30 07:30 13:20 06:30"],
  ["sousse", "Marabout", "06:30 06:35 06:35 06:35 07:35 13:30 06:35"],
  ["sousse", "Marhaba Club", "06:35 06:35 06:35 06:35 07:35 13:30 06:35"],
  ["sousse", "Marhaba Beach", "06:40 06:40 06:40 06:40 07:40 13:35 06:40"],
  ["sousse", "Tour Khalaf", "06:40 06:40 06:40 06:40 07:40 13:35 06:40"],
  ["sousse", "Ksar", "06:45 06:45 06:45 06:45 07:45 13:40 06:45"],
  ["sousse", "Royal Salem", "06:45 06:45 06:45 06:45 07:45 13:40 06:45"],
  ["sousse", "Thalassa Sousse", "06:45 06:45 06:45 06:45 07:45 13:40 06:45"],
  ["sousse", "Jinene", "06:45 06:45 06:45 06:45 07:45 13:40 06:45"],
  ["sousse", "Royal Jinene", "06:45 06:45 06:45 06:45 07:45 13:40 06:45"],
  ["sousse", "Golf Residence", "06:15 06:50 06:15 06:50 07:55 13:45 06:50"],
  ["sousse", "Marhaba Palace", "06:10 06:55 06:10 06:55 08:00 13:50 06:55"],
  ["sousse", "Concorde Green Parck", "06:10 06:55 06:10 06:55 08:00 13:50 06:55"],
  ["sousse", "Diar Andalous", "06:05 07:00 06:05 07:00 08:05 13:50 07:00"],
  ["sousse", "Abou Sofiene", "06:05 07:00 06:05 07:00 08:05 13:50 07:00"],
  ["sousse", "Rivera", "06:05 07:00 06:05 07:00 08:05 13:50 07:00"],
  ["sousse", "El Mouradi", "06:00 07:05 06:00 07:05 08:10 13:55 07:05"],
  ["sousse", "Mouradi Palace", "06:00 07:05 06:00 07:05 08:10 13:55 07:05"],
  ["sousse", "El MouradiClub Kantaoui", "06:00 07:05 06:00 07:05 08:10 13:55 07:05"],
  ["sousse", "Palm Marina", "05:55 07:10 05:55 07:10 08:20 14:00 07:10"],
  ["sousse", "Kantaoui Bay", "05:55 07:10 05:55 07:10 08:20 14:00 07:10"],
  ["sousse", "Belle Vue Parck", "05:55 07:10 05:55 07:10 08:20 14:00 07:10"],
  ["mahdia", "Royal Mansour", "07:20 04:50 07:20 04:50 06:25 12:10 04:50"],
  ["mahdia", "El Mehdi", "07:15 04:50 07:15 04:50 06:25 12:10 04:50"],
  ["mahdia", "Borj", "07:15 04:55 07:15 04:55 06:30 12:15 04:55"],
  ["mahdia", "Mouradi Cap Mahdia", "07:15 04:55 07:15 04:55 06:30 12:15 04:55"],
  ["mahdia", "Melia El Mansour", "07:10 05:00 07:10 05:00 06:35 12:20 05:00"],
  ["mahdia", "Thalassa Mahdia", "07:05 05:05 07:05 05:05 06:35 12:20 05:05"],
  ["mahdia", "Mahdia Beach", "06:40 05:10 06:40 05:10 06:40 12:20 05:10"],
  ["mahdia", "El Mouradi Mahdia", "06:45 05:10 06:45 05:10 06:40 12:20 05:10"],
  ["mahdia", "Nour Palace", "06:45 05:15 06:45 05:15 06:45 12:30 05:15"],
  ["mahdia", "Mahdia Palace", "06:50 05:15 06:50 05:15 06:45 12:30 05:15"],
  ["mahdia", "Caribbean world Mahdia", "07:00 05:20 07:00 05:20 06:50 12:30 05:20"],
  ["mahdia", "Thapsus", "07:00 05:20 07:00 05:20 06:50 12:30 05:20"],
];

const sheet = (id: string) => MAINLAND_SHEETS.find((s) => s.id === id)!;

describe("mainland pickup sheets match the printed source", () => {
  it("has one data row per printed row, no duplicates", () => {
    const counts = { monastir: 19, hammamet: 35, sousse: 24, mahdia: 12 };
    for (const [id, n] of Object.entries(counts)) {
      expect(new Set(sheet(id).hotels.map((h) => h.sourceLabel)).size).toBe(n);
    }
    const ids = MAINLAND_SHEETS.flatMap((s) => s.hotels.map((h) => h.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(PRINTED)("%s · %s", (id, label, times) => {
    const rows = sheet(id).hotels.filter((h) => h.sourceLabel === label);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.times.join(" ")).toBe(times);
  });
});

describe("resolving a mainland pickup", () => {
  const pick = (city: string, tourSlug: string, hotel: string) =>
    resolvePickup({ city, tourSlug, hotelId: findListedHotelByName(city, hotel)?.id });

  it("gives the hotel's printed time for the mapped excursion", () => {
    expect(pick("hammamet", "tunis-medina-carthage-sidi-bou-said", "Pyramides")).toMatchObject({ kind: "scheduled", time: "06:30" });
    expect(pick("hammamet", "two-day-sahara-express", "Pyramides")).toMatchObject({ kind: "scheduled", time: "04:30" });
    expect(pick("monastir", "friguia-animal-park-family-safari", "Mouradi Skanes")).toMatchObject({ kind: "scheduled", time: "08:10" });
    expect(pick("monastir", "el-jem-kairouan-day", "Habib")).toMatchObject({ kind: "scheduled", time: "05:45" });
  });

  it("keeps Sousse's different South and Tunis times apart", () => {
    expect(pick("sousse", "two-day-sahara-express", "Golf Residence")).toMatchObject({ time: "06:15" });
    expect(pick("sousse", "tunis-medina-carthage-sidi-bou-said", "Golf Residence")).toMatchObject({ time: "06:50" });
    expect(pick("sousse", "el-jem-kairouan-day", "Sousse Palace")).toMatchObject({ time: "06:35" });
  });

  it("offers the Sousse sheet to Port El Kantaoui guests too", () => {
    expect(pick("port-el-kantaoui", "tunis-medina-carthage-sidi-bou-said", "Kantaoui Bay")).toMatchObject({ time: "07:10" });
  });

  it("maps one printed row to both Riadh Palms and Mövenpick", () => {
    expect(pick("sousse", "el-jem-kairouan-day", "Riadh Palms")).toMatchObject({ time: "06:30" });
    expect(pick("sousse", "el-jem-kairouan-day", "Mövenpick Sousse")).toMatchObject({ time: "06:30" });
  });

  it("never maps the afternoon Friguia Zulu, Oudhna or Bizerte columns to a product", () => {
    for (const s of MAINLAND_SHEETS) {
      for (const id of ["friguia-zulu", "uthina-sidi-bou", "bizerte-01j"]) {
        expect(s.families.find((f) => f.id === id)?.productSlugs).toEqual([]);
      }
    }
  });

  it("finds a hotel only in its own town", () => {
    expect(searchPickupHotels("hammamet", "habib")).toEqual([]);
    expect(findListedHotelByName("monastir", "Pyramides")).toBeUndefined();
    const hammametId = findListedHotelByName("hammamet", "Pyramides")!.id;
    expect(getListedHotel(hammametId, "monastir")).toBeUndefined();
    expect(resolvePickup({ city: "monastir", tourSlug: "el-jem-kairouan-day", hotelId: hammametId })).toEqual({
      kind: "guide-confirmed",
      reason: "hotel-not-listed",
    });
  });

  it("searches without accents and with the printed spelling", () => {
    expect(searchPickupHotels("sousse", "movenpick")[0]?.hotel.display).toBe("Mövenpick Sousse");
    expect(searchPickupHotels("hammamet", "khayem").map((m) => m.hotel.display)).toEqual(["Dar Khayam", "Omar Khayam"]);
    expect(searchPickupHotels("monastir", "caribien")[0]?.hotel.sourceLabel).toBe("Caribien world Mon");
  });

  it("lists Blue Beach, which the Monastir document includes", () => {
    expect(pick("monastir", "el-jem-kairouan-day", "Blue Beach")).toMatchObject({ kind: "scheduled", time: "06:30" });
  });

  it("uses the Mahdia document's columns, like the other towns", () => {
    expect(pick("mahdia", "tunis-medina-carthage-sidi-bou-said", "Nour Palace")).toMatchObject({ time: "05:15" });
    expect(pick("mahdia", "el-jem-kairouan-day", "Nour Palace")).toMatchObject({ time: "06:45" });
    expect(pick("mahdia", "two-day-sahara-express", "Mahdia Palace")).toMatchObject({ time: "06:50" });
    expect(pick("mahdia", "friguia-animal-park-family-safari", "Thapsus")).toMatchObject({ time: "06:50" });
  });

  it("gives the two shorter Mahdia El Jem days the Kairouan/El Jem times", () => {
    expect(pick("mahdia", "el-jem-kairouan-monastir-heritage", "Borj")).toMatchObject({ time: "07:15" });
    expect(pick("mahdia", "el-jem-monastir-day", "Borj")).toMatchObject({ time: "07:15" });
  });

  it("still finds the Mahdia Iberostar by the name used before", () => {
    expect(findListedHotelByName("mahdia", "Iberostar Royal El Mansour")?.sourceLabel).toBe("Royal Mansour");
  });

  it("has no timetable for Tunis hotels, circuits or unknown towns", () => {
    expect(hasPickupSchedule("tunis-medina-carthage-sidi-bou-said", "tunis")).toBe(false);
    expect(hasPickupSchedule("four-day-berber-ksour-tataouine-ghilane-circuit", "hammamet")).toBe(false);
    expect(hasPickupSchedule("el-jem-kairouan-day", "nowhere")).toBe(false);
    expect(citiesWithPickupSchedule("tunis-medina-carthage-sidi-bou-said", ["monastir", "tunis", "mahdia"])).toEqual(["monastir", "mahdia"]);
  });

  it("never invents a time for an unlisted hotel", () => {
    expect(describePickupSelection("el-jem-kairouan-day", "monastir", { hotelText: "Some other hotel" })).toEqual({
      hotel: "Some other hotel",
      time: null,
    });
  });

  it("reads a hotel from a link only for the town it was chosen in", () => {
    const link = "?city=monastir&hotel=monastir-habib&session=morning";
    expect(pickupFromQuery(link, "monastir")).toEqual({ hotelId: "monastir-habib", hotelText: "Habib", session: "morning" });
    expect(pickupFromQuery(link, "sousse")).toEqual({});
    expect(pickupFromQuery("?city=sousse&hotel=monastir-habib", "sousse")).toEqual({});
    expect(pickupFromQuery("?city=monastir&hotelName=Villa%20Rose", "monastir")).toEqual({ hotelText: "Villa Rose" });
    expect(pickupFromQuery("?hotel=monastir-habib", "monastir")).toEqual({});
  });

  it("says the hotel's own time, or that the guide confirms it", () => {
    expect(plannedPickupText("en", "friguia-animal-park-family-safari", "monastir", "monastir-habib")).toBe("Planned pickup 07:15");
    expect(plannedPickupText("en", "friguia-animal-park-family-safari", "sousse", "monastir-habib")).toMatch(/guide/);
    expect(plannedPickupText("en", "camel-caravan-sunset-experience", "monastir", "monastir-habib")).toMatch(/guide/);
  });

  it("gives a range per town for price lists", () => {
    expect(pickupRangeFor("tunis-medina-carthage-sidi-bou-said", "hammamet")).toEqual([{ from: "06:30", to: "08:00", session: null }]);
    expect(pickupRangeFor("tunis-medina-carthage-sidi-bou-said", "tunis")).toEqual([]);
  });
});
