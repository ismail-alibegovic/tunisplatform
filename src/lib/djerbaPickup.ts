import raw from "../../data/djerba-pickup.json";

/**
 * Hotel pickup times for Djerba excursions.
 *
 * The only source is the operator's timetable "PICK UP TIME DES EXCURSIONS"
 * (labelled 2025), kept in data/djerba-pickup.json exactly as printed:
 * 14 columns of hotels and one row of times per excursion type. A hotel gets
 * the time of the column it is printed in. Nothing is inferred from
 * geography, and a hotel that is not printed gets no time at all: the guide
 * confirms its pickup.
 *
 * - Columns 11 to 14 stay "held" (not offered)
 *   until the operator authorises them.
 * - The boat excursion row is kept in the data for completeness and is never
 *   offered.
 * - The timetable is last season's. Every time is shown as the planned pickup,
 *   reconfirmed by the guide before the trip.
 */

export type PickupDaypart = "morning" | "afternoon" | "early" | "evening";
/** The choice a guest makes when a product runs both morning and afternoon. */
export type PickupSession = "morning" | "afternoon";

interface RawHotel {
  id: string;
  sourceLabel: string;
  display: string;
  spellingVariants: string[];
  confirmedAliases: string[];
}

interface RawGroup {
  id: string;
  column: number;
  status: "active" | "held";
  holdReason?: string;
  hotels: RawHotel[];
}

interface RawExcursionType {
  id: string;
  sourceLabel: string;
  daypart: PickupDaypart;
  status: "active" | "unmatched" | "excluded";
  productSlugs: string[];
  match: string;
}

interface RawPickupData {
  schemaVersion: number;
  source: {
    document: string;
    heading: string;
    footer: string;
    season: number;
    receivedOn: string;
    provenance: string;
    confirmation: string;
    note: string;
    redMarked: string;
  };
  groups: RawGroup[];
  excursionTypes: RawExcursionType[];
  times: Record<string, string[]>;
}

const data = raw as RawPickupData;

export const PICKUP_SOURCE = data.source;
/** The timetable season the times come from. */
export const PICKUP_REFERENCE_SEASON = data.source.season;

export interface PickupHotel {
  id: string;
  groupId: string;
  /** Column in the printed timetable, 1 to 14. */
  column: number;
  /** Name as shown to guests. */
  display: string;
  /** Name exactly as printed in the timetable. */
  sourceLabel: string;
}

export interface PickupExcursionType {
  id: string;
  sourceLabel: string;
  daypart: PickupDaypart;
  productSlugs: readonly string[];
}

const groupById = new Map(data.groups.map((g) => [g.id, g]));

/** Hotels guests can choose: active columns only (held columns are excluded). */
export const LISTED_HOTELS: readonly PickupHotel[] = data.groups
  .filter((g) => g.status === "active")
  .flatMap((g) =>
    g.hotels.map((h) => ({
      id: h.id,
      groupId: g.id,
      column: g.column,
      display: h.display,
      sourceLabel: h.sourceLabel,
    })),
  );

const hotelById = new Map(LISTED_HOTELS.map((h) => [h.id, h]));
const rawHotelById = new Map(data.groups.flatMap((g) => g.hotels.map((h) => [h.id, h] as const)));

/** Excursion types that can be offered: not the boat row, not rows without a listing. */
export const ACTIVE_EXCURSION_TYPES: readonly PickupExcursionType[] = data.excursionTypes
  .filter((t) => t.status === "active")
  .map((t) => ({
    id: t.id,
    sourceLabel: t.sourceLabel,
    daypart: t.daypart,
    productSlugs: t.productSlugs,
  }));

const typeById = new Map(ACTIVE_EXCURSION_TYPES.map((t) => [t.id, t]));

export const getListedHotel = (id: string | undefined | null): PickupHotel | undefined =>
  id ? hotelById.get(id) : undefined;

// --- search ---------------------------------------------------------------

const normalise = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Words so common in hotel names that on their own they say little. */
const GENERIC = new Set(["hotel", "resort", "djerba", "jerba", "beach", "club", "palace", "the", "de", "des", "les", "le", "la", "el", "and", "d", "r", "v"]);

interface Indexed {
  hotel: PickupHotel;
  label: string;
  tokens: string[];
}

const index: Indexed[] = LISTED_HOTELS.map((hotel) => {
  const raw = rawHotelById.get(hotel.id)!;
  const names = [hotel.display, hotel.sourceLabel, ...raw.spellingVariants, ...raw.confirmedAliases];
  const joined = names.map(normalise);
  return { hotel, label: normalise(hotel.display), tokens: [...new Set(joined.flatMap((n) => n.split(" ")))] };
});

export interface HotelMatch {
  hotel: PickupHotel;
  /** "listed": every typed word matches this hotel's name. "partial": only some do. */
  kind: "listed" | "partial";
}

/**
 * Finds listed hotels for what the guest typed. Accent and punctuation
 * insensitive; each typed word has to start a word of the hotel name. When
 * nothing matches on every word, hotels sharing a distinctive word are offered
 * as "partial" so the guest can pick one deliberately. Nothing is ever chosen
 * for the guest.
 */
export function searchPickupHotels(query: string, limit = 8): HotelMatch[] {
  const q = normalise(query);
  if (!q) {
    return [...LISTED_HOTELS]
      .sort((a, b) => a.display.localeCompare(b.display))
      .slice(0, limit)
      .map((hotel) => ({ hotel, kind: "listed" as const }));
  }
  const words = q.split(" ");
  const significant = words.filter((w) => !GENERIC.has(w));
  const needles = significant.length > 0 ? significant : words;
  const rank = (item: Indexed) => (item.label === q ? 0 : item.label.startsWith(q) ? 1 : 2);

  const full = index
    .filter((item) => needles.every((w) => item.tokens.some((t) => t.startsWith(w))))
    .sort((a, b) => rank(a) - rank(b) || a.hotel.display.localeCompare(b.hotel.display))
    .map((item) => ({ hotel: item.hotel, kind: "listed" as const }));
  if (full.length > 0) return full.slice(0, limit);

  const partial = index
    .map((item) => ({
      item,
      hits: needles.filter((w) => w.length >= 3 && item.tokens.some((t) => t.startsWith(w))).length,
    }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.item.hotel.display.localeCompare(b.item.hotel.display))
    .map((x) => ({ hotel: x.item.hotel, kind: "partial" as const }));
  return partial.slice(0, limit);
}

// --- products and sessions --------------------------------------------------

export interface PickupSessionOption {
  excursionTypeId: string;
  daypart: PickupDaypart;
  /** Set when the product runs both morning and afternoon. */
  session: PickupSession | null;
}

const typesFor = (tourSlug: string): PickupExcursionType[] =>
  ACTIVE_EXCURSION_TYPES.filter((t) => t.productSlugs.includes(tourSlug));

/** The timetable rows that apply to a product (empty when it has none). */
export function pickupSessionsFor(tourSlug: string): PickupSessionOption[] {
  const types = typesFor(tourSlug);
  const choice = types.length > 1 && types.every((t) => t.daypart === "morning" || t.daypart === "afternoon");
  return types.map((t) => ({
    excursionTypeId: t.id,
    daypart: t.daypart,
    session: choice ? (t.daypart as PickupSession) : null,
  }));
}

export const hasPickupSchedule = (tourSlug: string): boolean => typesFor(tourSlug).length > 0;

// --- resolving a pickup -----------------------------------------------------

export type PickupResolution =
  | {
      kind: "scheduled";
      time: string;
      hotel: PickupHotel;
      excursionTypeId: string;
      session: PickupSession | null;
      referenceSeason: number;
    }
  | {
      kind: "guide-confirmed";
      reason: "hotel-not-listed" | "no-hotel-chosen" | "no-schedule" | "session-needed";
    };

const timeFor = (excursionTypeId: string, groupId: string): string | null => {
  const column = groupById.get(groupId)?.column;
  const row = data.times[excursionTypeId];
  return column && row ? (row[column - 1] ?? null) : null;
};

/**
 * The pickup for a product and hotel. A time is returned only when the hotel
 * is printed in the timetable and the product has a timetable row; in every
 * other case the guide confirms it and no time is made up.
 */
export function resolvePickup(input: {
  tourSlug: string;
  hotelId?: string | null;
  session?: PickupSession | null;
}): PickupResolution {
  const sessions = pickupSessionsFor(input.tourSlug);
  if (sessions.length === 0) return { kind: "guide-confirmed", reason: "no-schedule" };
  if (!input.hotelId) return { kind: "guide-confirmed", reason: "no-hotel-chosen" };
  const hotel = getListedHotel(input.hotelId);
  if (!hotel) return { kind: "guide-confirmed", reason: "hotel-not-listed" };

  const option =
    sessions.length === 1
      ? sessions[0]
      : sessions.find((s) => s.session !== null && s.session === input.session);
  if (!option) return { kind: "guide-confirmed", reason: "session-needed" };
  if (!typeById.has(option.excursionTypeId)) return { kind: "guide-confirmed", reason: "no-schedule" };

  const time = timeFor(option.excursionTypeId, hotel.groupId);
  if (!time) return { kind: "guide-confirmed", reason: "no-schedule" };
  return {
    kind: "scheduled",
    time,
    hotel,
    excursionTypeId: option.excursionTypeId,
    session: option.session,
    referenceSeason: PICKUP_REFERENCE_SEASON,
  };
}

/** Earliest and latest pickup over the listed hotels, for price lists and schedules. */
export function pickupRangeFor(
  tourSlug: string,
  session?: PickupSession | null,
): { from: string; to: string; session: PickupSession | null }[] {
  return pickupSessionsFor(tourSlug)
    .filter((s) => session == null || s.session === session)
    .map((s) => {
      const times = [...new Set(LISTED_HOTELS.map((h) => timeFor(s.excursionTypeId, h.groupId)))]
        .filter((t): t is string => t !== null)
        .sort();
      return { from: times[0] ?? "", to: times[times.length - 1] ?? "", session: s.session };
    })
    .filter((r) => r.from !== "");
}

/** A short code for the stored draft/booking: which hotel and what pickup was shown. */
export interface PickupSelection {
  hotelId?: string;
  /** Free text when the hotel is not listed. */
  hotelText?: string;
  session?: PickupSession;
  /** Planned time shown to the guest, if the hotel was listed. */
  time?: string;
}

/** Describes a selection for summaries: hotel name plus planned time or "guide confirms". */
export function describePickupSelection(
  tourSlug: string,
  selection: PickupSelection | undefined,
): { hotel: string; time: string | null } {
  if (!selection) return { hotel: "", time: null };
  const hotel = getListedHotel(selection.hotelId);
  if (hotel) {
    const res = resolvePickup({ tourSlug, hotelId: hotel.id, session: selection.session });
    return { hotel: hotel.display, time: res.kind === "scheduled" ? res.time : null };
  }
  return { hotel: selection.hotelText?.trim() ?? "", time: null };
}

/**
 * The listed hotel whose printed name equals the text exactly (accents,
 * case and punctuation aside). Nothing is guessed: a near match is not a match.
 */
export function findListedHotelByName(text: string | undefined | null): PickupHotel | undefined {
  const q = normalise(text ?? "");
  if (!q) return undefined;
  return index.find((item) => item.label === q || normalise(item.hotel.sourceLabel) === q)?.hotel;
}

/**
 * Every planned pickup time of a hotel for a product: one entry, or one per
 * session when the product runs morning and afternoon. Empty when the hotel is
 * not listed or the product has no timetable row.
 */
export function pickupTimesForHotel(
  tourSlug: string,
  hotelId: string | undefined | null,
): { session: PickupSession | null; time: string }[] {
  const hotel = getListedHotel(hotelId);
  if (!hotel) return [];
  return pickupSessionsFor(tourSlug).flatMap((s) => {
    const time = timeFor(s.excursionTypeId, hotel.groupId);
    return time ? [{ session: s.session, time }] : [];
  });
}
