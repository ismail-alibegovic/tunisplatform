/**
 * Accent- and punctuation-insensitive hotel name search, shared by the Djerba
 * timetable and the mainland pickup sheets. Each typed word has to start a word
 * of the hotel's name; when no hotel matches every word, hotels sharing a
 * distinctive word come back as "partial" for the guest to pick deliberately.
 * Nothing is ever chosen for the guest.
 */
export const normaliseHotelName = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Words so common in hotel names that on their own they say little. */
const GENERIC = new Set([
  "hotel", "resort", "djerba", "jerba", "beach", "club", "palace", "the", "de", "des", "les", "le", "la", "el",
  "and", "d", "r", "v", "monastir", "hammamet", "sousse", "kantaoui", "port", "mahdia", "skanes", "yasmine",
]);

export interface SearchableHotel {
  id: string;
  display: string;
}

export interface HotelIndex<H extends SearchableHotel> {
  search(query: string, limit?: number): { hotel: H; kind: "listed" | "partial" }[];
  /** The hotel whose display or printed name equals the text exactly (accents aside). */
  exact(text: string | undefined | null): H | undefined;
}

export function buildHotelIndex<H extends SearchableHotel>(
  hotels: readonly H[],
  namesOf: (hotel: H) => string[],
): HotelIndex<H> {
  const index = hotels.map((hotel) => {
    const names = namesOf(hotel).map(normaliseHotelName);
    return { hotel, label: normaliseHotelName(hotel.display), names, tokens: [...new Set(names.flatMap((n) => n.split(" ")))] };
  });
  return {
    search(query, limit = 8) {
      const q = normaliseHotelName(query);
      if (!q) {
        return [...hotels]
          .sort((a, b) => a.display.localeCompare(b.display))
          .slice(0, limit)
          .map((hotel) => ({ hotel, kind: "listed" as const }));
      }
      const words = q.split(" ");
      const significant = words.filter((w) => !GENERIC.has(w));
      const needles = significant.length > 0 ? significant : words;
      const rank = (item: (typeof index)[number]) => (item.label === q ? 0 : item.label.startsWith(q) ? 1 : 2);
      const full = index
        .filter((item) => needles.every((w) => item.tokens.some((t) => t.startsWith(w))))
        .sort((a, b) => rank(a) - rank(b) || a.hotel.display.localeCompare(b.hotel.display))
        .map((item) => ({ hotel: item.hotel, kind: "listed" as const }));
      if (full.length > 0) return full.slice(0, limit);
      return index
        .map((item) => ({
          item,
          hits: needles.filter((w) => w.length >= 3 && item.tokens.some((t) => t.startsWith(w))).length,
        }))
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits || a.item.hotel.display.localeCompare(b.item.hotel.display))
        .slice(0, limit)
        .map((x) => ({ hotel: x.item.hotel, kind: "partial" as const }));
    },
    exact(text) {
      const q = normaliseHotelName(text ?? "");
      if (!q) return undefined;
      return index.find((item) => item.label === q || item.names.includes(q))?.hotel;
    },
  };
}
