import transferHotels from "../../data/transfer-hotels.json";
import mainland from "../../data/mainland-pickup.json";
import * as djerba from "@/lib/djerbaPickup";
import { buildHotelIndex } from "@/lib/hotelSearch";
import { tx } from "@/lib/i18n/catalog";
import type { PickupSelection, PickupSession } from "@/lib/djerbaPickup";

export type { PickupSelection, PickupSession } from "@/lib/djerbaPickup";

/**
 * Hotel pickup times for every departure town, in one place.
 *
 * - Djerba: the operator's 2025 island timetable (see djerbaPickup.ts).
 * - Monastir, Hammamet, Sousse/Port El Kantaoui and Mahdia: the operator's
 *   printed pickup sheets and Mahdia message of 20 December 2026, kept in
 *   data/mainland-pickup.json exactly as printed (one row per hotel, one
 *   column per excursion family).
 *
 * A time is given only when the guest's hotel is printed on the sheet of the
 * town they leave from and the excursion is mapped to a printed column. In
 * every other case the guide confirms the pickup and no time is made up. The
 * sheets give pickup times only: never a start, return or meal time.
 * Multi-day circuits have no hotel timetable (guide-coordinated).
 * - Tunis: hotel names only (data/transfer-hotels.json), never a time.
 */

interface RawFamily {
  id: string;
  sourceLabel: string;
  productSlugs: string[];
  match: string;
  note: string;
}
interface RawHotel {
  id: string;
  sourceLabel: string;
  display: string;
  spellingVariants: string[];
  times: (string | null)[];
  status: "active" | "held";
  holdReason?: string;
  sharedRow?: boolean;
}
interface RawSheet {
  id: string;
  hubs: string[];
  source: { document: string; heading: string; receivedOn: string; note: string };
  columns: string[];
  families: RawFamily[];
  hotels: RawHotel[];
  zoneNote?: string;
}

const SHEETS = (mainland as { sheets: RawSheet[] }).sheets;

export interface ListedHotel {
  id: string;
  display: string;
  sourceLabel: string;
  /** "djerba" or the mainland sheet id. */
  region: string;
}

export type HotelPickupResolution =
  | {
      kind: "scheduled";
      time: string;
      hotel: ListedHotel;
      session: PickupSession | null;
      /** The source the time comes from, for the note under it. */
      source: "djerba-2025" | "mainland-sheet";
    }
  | {
      kind: "guide-confirmed";
      reason: "hotel-not-listed" | "no-hotel-chosen" | "no-schedule" | "session-needed" | "no-time-for-hotel";
    };

const sheetForCity = (city: string | null | undefined): RawSheet | undefined =>
  city ? SHEETS.find((s) => s.hubs.includes(city)) : undefined;

const toListed = (sheet: RawSheet, h: RawHotel): ListedHotel => ({
  id: h.id,
  display: h.display,
  sourceLabel: h.sourceLabel,
  region: sheet.id,
});

const activeHotels = new Map(
  SHEETS.map((sheet) => [sheet.id, sheet.hotels.filter((h) => h.status === "active")] as const),
);
const indexes = new Map(
  SHEETS.map((sheet) => [
    sheet.id,
    buildHotelIndex(activeHotels.get(sheet.id)!, (h) => [h.display, h.sourceLabel, ...h.spellingVariants]),
  ] as const),
);

/** Tunis has no operator sheet: its hotels can be chosen, and the guide confirms the time. */
const tunisHotels: ListedHotel[] = transferHotels.tunis.map((name) => ({
  id: `tunis-${name.normalize("NFD").replace(/[^\x20-\x7e]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
  display: name,
  sourceLabel: name,
  region: "tunis",
}));
const tunisIndex = buildHotelIndex(tunisHotels, (h) => [h.display]);
const isTunis = (city: string | null | undefined) => city === "tunis";

/** The printed column of a sheet that a product is mapped to, if any. */
const familyIndexFor = (sheet: RawSheet, tourSlug: string): number =>
  sheet.families.findIndex((f) => f.productSlugs.includes(tourSlug));

const isDjerba = (city: string | null | undefined) => city === "djerba";

/** Whether the town has a hotel timetable for this product. */
export function hasPickupSchedule(tourSlug: string, city: string | null | undefined): boolean {
  if (isDjerba(city)) return djerba.hasPickupSchedule(tourSlug);
  const sheet = sheetForCity(city);
  return !!sheet && familyIndexFor(sheet, tourSlug) >= 0;
}

/** Whether the town has any hotel list at all (Plan Your Own asks for the hotel first). */
export function hasHotelList(city: string | null | undefined): boolean {
  return isDjerba(city) || isTunis(city) || !!sheetForCity(city);
}

/** Departure towns where this product has a hotel timetable. */
export function citiesWithPickupSchedule(tourSlug: string, cities: readonly string[]): string[] {
  return cities.filter((city) => hasPickupSchedule(tourSlug, city));
}

/** Morning/afternoon choice: only some Djerba products run both. */
export function pickupSessionsFor(tourSlug: string, city: string | null | undefined) {
  return isDjerba(city) ? djerba.pickupSessionsFor(tourSlug) : [];
}

export function searchPickupHotels(city: string | null | undefined, query: string, limit = 8) {
  if (isDjerba(city)) {
    return djerba.searchPickupHotels(query, limit).map((m) => ({
      kind: m.kind,
      hotel: { id: m.hotel.id, display: m.hotel.display, sourceLabel: m.hotel.sourceLabel, region: "djerba" } as ListedHotel,
    }));
  }
  if (isTunis(city)) return tunisIndex.search(query, limit);
  const sheet = sheetForCity(city);
  if (!sheet) return [];
  return indexes.get(sheet.id)!.search(query, limit).map((m) => ({ kind: m.kind, hotel: toListed(sheet, m.hotel) }));
}

/** A hotel the guest can choose in this town (held hotels never are). */
export function getListedHotel(id: string | null | undefined, city: string | null | undefined): ListedHotel | undefined {
  if (!id) return undefined;
  if (isDjerba(city)) {
    const h = djerba.getListedHotel(id);
    return h && { id: h.id, display: h.display, sourceLabel: h.sourceLabel, region: "djerba" };
  }
  if (isTunis(city)) return tunisHotels.find((h) => h.id === id);
  const sheet = sheetForCity(city);
  const h = sheet && activeHotels.get(sheet.id)!.find((x) => x.id === id);
  return sheet && h ? toListed(sheet, h) : undefined;
}

export function findListedHotelByName(city: string | null | undefined, text: string | null | undefined) {
  if (isDjerba(city)) return getListedHotel(djerba.findListedHotelByName(text)?.id, city);
  if (isTunis(city)) return tunisIndex.exact(text);
  const sheet = sheetForCity(city);
  const h = sheet && indexes.get(sheet.id)!.exact(text);
  return sheet && h ? toListed(sheet, h) : undefined;
}

/**
 * The pickup for a product, town and hotel. A time is returned only when the
 * hotel is printed for that town and the product has a printed column.
 */
export function resolvePickup(input: {
  tourSlug: string;
  city: string | null | undefined;
  hotelId?: string | null;
  session?: PickupSession | null;
}): HotelPickupResolution {
  if (isDjerba(input.city)) {
    const res = djerba.resolvePickup(input);
    if (res.kind !== "scheduled") return res;
    return {
      kind: "scheduled",
      time: res.time,
      session: res.session,
      hotel: { id: res.hotel.id, display: res.hotel.display, sourceLabel: res.hotel.sourceLabel, region: "djerba" },
      source: "djerba-2025",
    };
  }
  const sheet = sheetForCity(input.city);
  const column = sheet ? familyIndexFor(sheet, input.tourSlug) : -1;
  if (!sheet || column < 0) return { kind: "guide-confirmed", reason: "no-schedule" };
  if (!input.hotelId) return { kind: "guide-confirmed", reason: "no-hotel-chosen" };
  const hotel = activeHotels.get(sheet.id)!.find((h) => h.id === input.hotelId);
  if (!hotel) return { kind: "guide-confirmed", reason: "hotel-not-listed" };
  const time = hotel.times[column];
  if (!time) return { kind: "guide-confirmed", reason: "no-time-for-hotel" };
  return { kind: "scheduled", time, hotel: toListed(sheet, hotel), session: null, source: "mainland-sheet" };
}

/** Earliest and latest printed pickup in a town, for schedules. */
export function pickupRangeFor(
  tourSlug: string,
  city: string | null | undefined,
  session?: PickupSession | null,
): { from: string; to: string; session: PickupSession | null }[] {
  if (isDjerba(city)) return djerba.pickupRangeFor(tourSlug, session);
  const sheet = sheetForCity(city);
  const column = sheet ? familyIndexFor(sheet, tourSlug) : -1;
  if (!sheet || column < 0) return [];
  const times = activeHotels
    .get(sheet.id)!
    .map((h) => h.times[column])
    .filter((t): t is string => !!t)
    .sort();
  return times.length ? [{ from: times[0], to: times[times.length - 1], session: null }] : [];
}

/** Every planned pickup of a hotel for a product (one per session on Djerba). */
export function pickupTimesForHotel(
  tourSlug: string,
  city: string | null | undefined,
  hotelId: string | null | undefined,
): { session: PickupSession | null; time: string }[] {
  if (isDjerba(city)) return djerba.pickupTimesForHotel(tourSlug, hotelId);
  const res = resolvePickup({ tourSlug, city, hotelId });
  return res.kind === "scheduled" ? [{ session: null, time: res.time }] : [];
}

/**
 * The hotel a link brings (?city=…&hotel=… or &hotelName=…, &session=…). It
 * counts only for the town it was chosen in; an unknown id gives nothing.
 */
export function pickupFromQuery(search: string, city: string): PickupSelection {
  const params = new URLSearchParams(search);
  if (params.get("city") !== city) return {};
  const raw = params.get("session");
  const session = raw === "morning" || raw === "afternoon" ? raw : undefined;
  const hotel = getListedHotel(params.get("hotel"), city);
  const hotelText = hotel?.display ?? params.get("hotelName")?.trim().slice(0, 120);
  return {
    ...(hotel ? { hotelId: hotel.id } : {}),
    ...(hotelText ? { hotelText } : {}),
    ...(session ? { session } : {}),
  };
}

/** A hotel's planned pickups for a product in one line, or that the guide confirms them. */
export function plannedPickupText(
  locale: string | undefined,
  tourSlug: string,
  city: string | null | undefined,
  hotelId: string | null | undefined,
): string {
  const times = pickupTimesForHotel(tourSlug, city, hotelId);
  if (times.length === 0) {
    return tx(locale, "Pickup time confirmed by your guide", "Godzinę odbioru potwierdzi przewodnik");
  }
  return times
    .map((t) =>
      t.session === "morning"
        ? `${tx(locale, "Morning", "Rano")} ${t.time}`
        : t.session === "afternoon"
          ? `${tx(locale, "Afternoon", "Po południu")} ${t.time}`
          : tx(locale, "Planned pickup {0}", "Planowany odbiór {0}", t.time),
    )
    .join(" · ");
}

/** Hotel name plus planned time (or null: the guide confirms) for summaries. */
export function describePickupSelection(
  tourSlug: string,
  city: string | null | undefined,
  selection: PickupSelection | undefined,
): { hotel: string; time: string | null } {
  if (!selection) return { hotel: "", time: null };
  const hotel = getListedHotel(selection.hotelId, city);
  if (hotel) {
    const res = resolvePickup({ tourSlug, city, hotelId: hotel.id, session: selection.session });
    return { hotel: hotel.display, time: res.kind === "scheduled" ? res.time : null };
  }
  return { hotel: selection.hotelText?.trim() ?? "", time: null };
}

/** The timetable season of the Djerba source (the mainland sheets carry no year). */
export const DJERBA_REFERENCE_SEASON = djerba.PICKUP_REFERENCE_SEASON;

/** Raw sheets, for tests and the technical report. */
export const MAINLAND_SHEETS: readonly RawSheet[] = SHEETS;
