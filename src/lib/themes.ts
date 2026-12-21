import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import type { Tour } from "@/types/domain";

/** Themes that need a rule of their own rather than an existing filter. */
export const CATALOGUE_PICKS = ["families", "hidden-gems"] as const;
export type CataloguePick = (typeof CATALOGUE_PICKS)[number];

/** Smaller places that set an excursion apart from the well-known route. */
export const HIDDEN_GEM_PLACES = [
  "zriba-el-oulia",
  "hergla",
  "takrouna",
  "kerkouane",
  "testour",
  "bulla-regia",
  "mahdia-cape-africa",
] as const;

/**
 * Excursions that stop at one of those places. Search runs on a slim index
 * without stops, so the list is written out; a test compares it with the data.
 */
export const HIDDEN_GEM_TOURS: ReadonlySet<string> = new Set([
  "zaghouan-zriba-el-oulia-mountain-hike",
  "hergla-zriba-el-oulia",
  "takrouna-and-zriba-berber-villages-t1058355",
  "zriba-el-oulia-zaghouan",
  "quad-camel-coastal-hergla-combo",
  "cap-bon-punic-coast-nabeul-kelibia",
  "dougga-testour-heritage-day",
  "dougga-bulla-regia-testour-roman-day",
  "mahdia-fatimid-medina-cape-africa",
]);

export function matchesPick(tour: Tour, pick: CataloguePick): boolean {
  if (pick === "hidden-gems") return HIDDEN_GEM_TOURS.has(tour.slug);
  return (
    tour.familyFriendly &&
    tour.difficulty === "easy" &&
    tour.durationDays === 1 &&
    tour.durationHours <= HALF_DAY_MAX_HOURS
  );
}

/** Each theme opens the catalogue with filters that really match its name. */
export const THEMES = [
  { key: "families", href: "/tours?pick=families", photo: "friguia-park-giraffes" },
  { key: "short", href: "/tours?duration=half-day", photo: "hammamet-medina-lane" },
  { key: "before-dinner", href: "/tours?backBy=17", photo: "sidi-bou-said-rooftops" },
  { key: "hidden-gems", href: "/tours?pick=hidden-gems", photo: "zriba-mosque-ochre" },
  { key: "culture", href: "/tours?category=cultural-historical", photo: "kairouan-mosque-courtyard" },
  { key: "sea", href: "/tours?category=mediterranean-coastal", photo: "activity-fishing-boat" },
  { key: "sahara", href: "/tours?category=sahara-desert", photo: "douz-desert-dunes" },
  { key: "vip", href: "/tours?format=vip", photo: "activity-private-yacht" },
] as const;
