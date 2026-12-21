import type { ActiveLocale, InlineLocale } from "@/config/locales";
import type {
  DepartureHubSlug,
  ExperienceCategorySlug,
} from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export interface DepartureHubMeta {
  slug: DepartureHubSlug;
  name: string;
  regionLabel: string;
  isPrimary: boolean;
  shortDescription: string;
  coordinates: [number, number];
}

export interface ExperienceCategoryMeta {
  slug: ExperienceCategorySlug;
  name: string;
  shortName: string;
  description: string;
}

export const DEPARTURE_HUBS: DepartureHubMeta[] = [
  {
    slug: "monastir",
    name: "Monastir",
    regionLabel: "Sahel Coast · Primary departure city",
    isPrimary: true,
    shortDescription:
      "Historic Ribat city and central Sahel gateway for El Jem, Kairouan, Kuriat Islands, and 2-day Sahara departures.",
    coordinates: [35.7643, 10.8113],
  },
  {
    slug: "tunis",
    name: "Tunis",
    regionLabel: "Northern Capital & Carthage Coast",
    isPrimary: false,
    shortDescription:
      "Capital departure city linking the Tunis Medina, Bardo mosaics, Carthage, Sidi Bou Saïd, Dougga, and Cap Bon.",
    coordinates: [36.8065, 10.1815],
  },
  {
    slug: "hammamet",
    name: "Hammamet",
    regionLabel: "Cap Bon & Gulf of Hammamet",
    isPrimary: false,
    shortDescription:
      "Coastal resort city well positioned for Cap Bon crafts, Tunis-Carthage day trips, and Sahara express routes.",
    coordinates: [36.4, 10.6167],
  },
  {
    slug: "mahdia",
    name: "Mahdia",
    regionLabel: "Southern Sahel Peninsula",
    isPrimary: false,
    shortDescription:
      "Fatimid maritime town with direct access to El Jem, traditional coastal boats, and southern desert routes.",
    coordinates: [35.5047, 11.0622],
  },
  {
    slug: "sousse",
    name: "Sousse",
    regionLabel: "Central Sahel Medina & Coast",
    isPrimary: false,
    shortDescription:
      "UNESCO medina city offering regular departures to Kairouan, El Jem, Friguia, and northern heritage routes.",
    coordinates: [35.8256, 10.6369],
  },
  {
    slug: "port-el-kantaoui",
    name: "Port El Kantaoui",
    regionLabel: "Sousse Marina Resort",
    isPrimary: false,
    shortDescription:
      "Andalusian-style marina with pirate-boat cruises, parasailing, quad trails and cultural tours close by.",
    coordinates: [35.8931, 10.5942],
  },
  {
    slug: "djerba",
    name: "Djerba",
    regionLabel: "Island hub · Trips from Djerba",
    isPrimary: false,
    shortDescription:
      "Island tours, day trips to Tataouine, Matmata and the Sahara, and journeys of two or three days, with pickup from hotels on Djerba. Not combined with trips from the mainland towns.",
    coordinates: [33.8756, 10.8575],
  },
];

export const EXPERIENCE_CATEGORIES: ExperienceCategoryMeta[] = [
  {
    slug: "cultural-historical",
    name: "Cultural & Historical",
    shortName: "Cultural",
    description:
      "Roman amphitheatres, UNESCO medinas, Aghlabid mosques, mosaic collections, and Andalusian-Berber heritage.",
  },
  {
    slug: "sahara-desert",
    name: "Sahara & Desert",
    shortName: "Sahara",
    description:
      "Two-day express desert routes and oasis adventures across Matmata, Douz, Ksar Ghilane, Chott El Jerid, and Chebika.",
  },
  {
    slug: "mediterranean-coastal",
    name: "Mediterranean & Coastal",
    shortName: "Coastal",
    description:
      "Kuriat Islands boat days, wooden boat cruises, sea fishing and turquoise lagoon swims.",
  },
  {
    slug: "adventure-outdoor",
    name: "Adventure & Outdoor",
    shortName: "Adventure",
    description:
      "Sahel olive-grove quad trails, coastal horseback rides, desert 4x4 tracks, and canyon hikes.",
  },
  {
    slug: "family",
    name: "Family",
    shortName: "Family",
    description:
      "Relaxed half-day wildlife visits, gentle camel caravans, interactive coastal cruises, and easy-paced heritage tours.",
  },
];

export const PRIMARY_NAV_ITEMS: NavLink[] = [
  { label: "Excursions", href: "/tours" },
  { label: "Collections", href: "/collections" },
  { label: "Departure Cities", href: "/destinations" },
  { label: "Build Your Trip", href: "/build-your-trip" },
  { label: "My Bookings", href: "/booking/manage" },
];

export const FOOTER_LINK_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Explore Tunisia",
    links: [
      { label: "All Excursions", href: "/tours" },
      { label: "Curated Collections", href: "/collections" },
      { label: "Summer in Tunisia", href: "/tours?season=summer" },
      { label: "Tunisia Beyond Summer", href: "/collections/tunisia-beyond-summer" },
      { label: "Build Your Trip", href: "/build-your-trip" },
    ],
  },
  {
    title: "Departure Cities",
    links: DEPARTURE_HUBS.map((city) => ({
      label: `From ${city.name}`,
      href: `/destinations/${city.slug}`,
    })),
  },
  {
    title: "Traveller Services",
    links: [
      { label: "Manage My Bookings", href: "/booking/manage" },
      { label: "Saved Wishlist", href: "/saved" },
      { label: "About Our Operations", href: "/about" },
      { label: "Contact & Inquiries", href: "/contact" },
    ],
  },
];

export const DEPARTURE_HUBS_BY_LOCALE: Record<
  InlineLocale,
  Record<
    DepartureHubSlug,
    { name: string; regionLabel: string; shortDescription: string }
  >
> = {
  en: {
    monastir: {
      name: "Monastir",
      regionLabel: "Sahel Coast · Primary departure city",
      shortDescription:
        "Historic Ribat city and central Sahel gateway for El Jem, Kairouan, Kuriat Islands, and 2-day Sahara departures.",
    },
    tunis: {
      name: "Tunis",
      regionLabel: "Northern Capital & Carthage Coast",
      shortDescription:
        "Capital departure city linking the Tunis Medina, Bardo mosaics, Carthage, Sidi Bou Saïd, Dougga, and Cap Bon.",
    },
    hammamet: {
      name: "Hammamet",
      regionLabel: "Cap Bon & Gulf of Hammamet",
      shortDescription:
        "Coastal resort city well positioned for Cap Bon crafts, Tunis-Carthage day trips, and Sahara express routes.",
    },
    mahdia: {
      name: "Mahdia",
      regionLabel: "Southern Sahel Peninsula",
      shortDescription:
        "Fatimid maritime town with direct access to El Jem, traditional coastal boats, and southern desert routes.",
    },
    sousse: {
      name: "Sousse",
      regionLabel: "Central Sahel Medina & Coast",
      shortDescription:
        "UNESCO medina city offering regular departures to Kairouan, El Jem, Friguia, and northern heritage routes.",
    },
    "port-el-kantaoui": {
      name: "Port El Kantaoui",
      regionLabel: "Sousse Marina Resort",
      shortDescription:
        "Andalusian-style marina with pirate-boat cruises, parasailing, quad trails and cultural tours close by.",
    },
    djerba: {
      name: "Djerba",
      regionLabel: "Island hub · Trips from Djerba",
      shortDescription:
        "Island tours, day trips to Tataouine, Matmata and the Sahara, and journeys of two or three days, with pickup from hotels on Djerba. Not combined with trips from the mainland towns.",
    },
  },
  pl: {
    monastir: {
      name: "Monastyr",
      regionLabel: "Wybrzeże Sahelu · Główny punkt wyjazdu",
      shortDescription:
        "Historyczne miasto Ribatu i brama centralnego Sahelu na wycieczki do El Dżem, Kairuan, na Wyspy Kuriat oraz 2-dniowe wyprawy na Saharę.",
    },
    tunis: {
      name: "Tunis",
      regionLabel: "Stolica północy i wybrzeże Kartaginy",
      shortDescription:
        "Punkt wyjazdu ze stolicy łączący medynę Tunisu, mozaiki Bardo, Kartaginę, Sidi Bou Said, Duggę oraz półwysep Cap Bon.",
    },
    hammamet: {
      name: "Hammamet",
      regionLabel: "Cap Bon i Zatoka Hammamet",
      shortDescription:
        "Nadmorski kurort dogodnie położony na wycieczki rzemieślnicze po Cap Bon, wyprawy do Tunisu i Kartaginy oraz trasy na Saharę.",
    },
    mahdia: {
      name: "Mahdia",
      regionLabel: "Południowy półwysep Sahelu",
      shortDescription:
        "Fatymidzkie miasto portowe z bezpośrednim dojazdem do El Dżem, tradycyjnymi rejsami przybrzeżnymi i trasami na południe.",
    },
    sousse: {
      name: "Sousse",
      regionLabel: "Medyna i wybrzeże centralnego Sahelu",
      shortDescription:
        "Miasto z medyną UNESCO oferujące regularne wyjazdy do Kairuanu, El Dżem, parku Friguia i na północ Tunezji.",
    },
    "port-el-kantaoui": {
      name: "Port El Kantaoui",
      regionLabel: "Kurort i marina w okolicach Sousse",
      shortDescription:
        "Andaluzyjska marina z rejsami statkiem pirackim, parasailingiem, trasami quadowymi i wycieczkami kulturowymi w pobliżu.",
    },
    djerba: {
      name: "Dżerba",
      regionLabel: "Wyspa · wycieczki z Dżerby",
      shortDescription:
        "Wycieczki po wyspie, całodniowe wyjazdy do Tataouine, Matmaty i na Saharę oraz podróże dwu- i trzydniowe, z odbiorem z hoteli na Dżerbie. Bez łączenia z wycieczkami z miast na kontynencie.",
    },
  },
};

export const EXPERIENCE_CATEGORIES_BY_LOCALE: Record<
  InlineLocale,
  Record<
    ExperienceCategorySlug,
    { name: string; shortName: string; description: string }
  >
> = {
  en: {
    "cultural-historical": {
      name: "Cultural & Historical",
      shortName: "Cultural",
      description:
        "Roman amphitheatres, UNESCO medinas, Aghlabid mosques, mosaic collections, and Andalusian-Berber heritage.",
    },
    "sahara-desert": {
      name: "Sahara & Desert",
      shortName: "Sahara",
      description:
        "Two-day express desert routes and oasis adventures across Matmata, Douz, Ksar Ghilane, Chott El Jerid, and Chebika.",
    },
    "mediterranean-coastal": {
      name: "Mediterranean & Coastal",
      shortName: "Coastal",
      description:
        "Kuriat Islands boat days, wooden boat cruises, sea fishing and turquoise lagoon swims.",
    },
    "adventure-outdoor": {
      name: "Adventure & Outdoor",
      shortName: "Adventure",
      description:
        "Sahel olive-grove quad trails, coastal horseback rides, desert 4x4 tracks, and canyon hikes.",
    },
    family: {
      name: "Family",
      shortName: "Family",
      description:
        "Relaxed half-day wildlife visits, gentle camel caravans, interactive coastal cruises, and easy-paced heritage tours.",
    },
  },
  pl: {
    "cultural-historical": {
      name: "Kultura i historia",
      shortName: "Kultura",
      description:
        "Rzymskie amfiteatry, medyny z listy UNESCO, meczety Aghlabidów, zbiory mozaik i dziedzictwo andaluzyjsko-berberyjskie.",
    },
    "sahara-desert": {
      name: "Sahara i pustynia",
      shortName: "Sahara",
      description:
        "Dwudniowe ekspresowe wyprawy na pustynię i do oaz przez Matmatę, Douz, Ksar Ghilane, Szott El Jerid i Chebikę.",
    },
    "mediterranean-coastal": {
      name: "Morze i wybrzeże",
      shortName: "Wybrzeże",
      description:
        "Rejsy na Wyspy Kuriat, drewniane łodzie wycieczkowe, połowy na morzu i kąpiele w turkusowych lagunach.",
    },
    "adventure-outdoor": {
      name: "Przygoda i plener",
      shortName: "Przygoda",
      description:
        "Trasy quadowe przez gaje oliwne Sahelu, konne przejażdżki brzegiem morza, pustynne szlaki 4x4 i wędrówki górskie.",
    },
    family: {
      name: "Dla rodzin",
      shortName: "Rodzinne",
      description:
        "Spokojne półdniowe wizyty w parku przyrody, łagodne karawany wielbłądów, rodzinne rejsy i zwiedzanie bez pośpiechu.",
    },
  },
};

export function getDepartureHubMeta(
  slug: DepartureHubSlug | string,
  locale: ActiveLocale = "en",
): DepartureHubMeta | undefined {
  const base = DEPARTURE_HUBS.find((hub) => hub.slug === slug);
  if (!base) return undefined;
  if (locale === "en") return base;
  const localized = pickLocalized(DEPARTURE_HUBS_BY_LOCALE, locale)[base.slug];
  if (!localized) return base;
  return {
    ...base,
    name: localized.name,
    regionLabel: localized.regionLabel,
    shortDescription: localized.shortDescription,
  };
}

export function getLocalizedDepartureHubs(
  locale: ActiveLocale = "en",
): DepartureHubMeta[] {
  return DEPARTURE_HUBS.map((hub) => getDepartureHubMeta(hub.slug, locale)!);
}

export function getCategoryMeta(
  slug: ExperienceCategorySlug | string,
  locale: ActiveLocale = "en",
): ExperienceCategoryMeta | undefined {
  const base = EXPERIENCE_CATEGORIES.find((cat) => cat.slug === slug);
  if (!base) return undefined;
  if (locale === "en") return base;
  const localized = pickLocalized(EXPERIENCE_CATEGORIES_BY_LOCALE, locale)[base.slug];
  if (!localized) return base;
  return {
    ...base,
    name: localized.name,
    shortName: localized.shortName,
    description: localized.description,
  };
}

export function getLocalizedExperienceCategories(
  locale: ActiveLocale = "en",
): ExperienceCategoryMeta[] {
  return EXPERIENCE_CATEGORIES.map((cat) => getCategoryMeta(cat.slug, locale)!);
}
