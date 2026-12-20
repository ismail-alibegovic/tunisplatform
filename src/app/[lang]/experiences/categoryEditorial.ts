import type { ActiveLocale } from "@/config/locales";
import type { LocalizedEditorialData } from "@/lib/localizeData";
import type { ExperienceCategorySlug, Season } from "@/types/domain";
import { localizeCopy } from "@/lib/i18n/catalog";

export interface CategoryEditorialGuide {
  slug: ExperienceCategorySlug;
  heroImage: string;
  heroAlt: string;
  eyebrow: string;
  editorialLead: string;
  pacingNote: string;
  idealFor: string;
  seasonalHighlight: string;
  recommendedSeasons: Season[];
  featuredCollectionSlug: string;
  featuredCollectionTitle: string;
}

export const CATEGORY_EDITORIAL_MAP: Record<
  ExperienceCategorySlug,
  CategoryEditorialGuide
> = /* i18n-source */ {
  "cultural-historical": {
    slug: "cultural-historical",
    heroImage: "/images/hero/hero-el-jem.webp",
    heroAlt:
      "Panoramic facade of the monumental 3rd-century Roman amphitheatre in El Jem, Tunisia",
    eyebrow: "UNESCO Sites & Living Medinas",
    editorialLead:
      "Trace Punic harbours, Roman amphitheatres, Aghlabid mosques, and Andalusian hill towns — curated with licensed local guides and unhurried monument time.",
    pacingNote: "Half-day (3.5–5h) to Full-day (6–9.5h) departures",
    idealFor: "History enthusiasts, first-time visitors & architecture lovers",
    seasonalHighlight:
      "Operates year-round; autumn, winter, and spring bring mild temperatures for walking ancient sites and medinas.",
    recommendedSeasons: ["autumn", "winter", "spring"],
    featuredCollectionSlug: "through-the-centuries",
    featuredCollectionTitle: "Through the Centuries",
  },
  "sahara-desert": {
    slug: "sahara-desert",
    heroImage: "/images/hero/hero-sahara-dunes.webp",
    heroAlt:
      "Sweeping golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia",
    eyebrow: "2 Days / 1 Night Desert Crossings",
    editorialLead:
      "Reach Matmata troglodyte homes, Douz dunes, Ksar Ghilane thermal springs, and Chott El Jerid on realistic overnight routes built around your coastal stay.",
    pacingNote: "2 Days / 1 Night overnight routes",
    idealFor: "Coastal stay guests seeking a memorable overnight Sahara crossing",
    seasonalHighlight:
      "Especially recommended in autumn, winter, and spring for comfortable daytime desert light and crisp starry evenings.",
    recommendedSeasons: ["autumn", "winter", "spring"],
    featuredCollectionSlug: "into-the-sahara",
    featuredCollectionTitle: "Into the Sahara",
  },
  "mediterranean-coastal": {
    slug: "mediterranean-coastal",
    heroImage: "/images/destinations/kuriat-islands-beach.webp",
    heroAlt:
      "Clear turquoise shallows and sandy shoreline on the protected Kuriat Islands off Monastir",
    eyebrow: "Sahel Waters & Island Escapes",
    editorialLead:
      "Set sail from Monastir Cap Marina, Port El Kantaoui, and Mahdia harbour aboard yachts, catamarans, and wooden boats.",
    pacingNote: "Short (2.5h) sails to Full-day (6.5h) island escapes",
    idealFor: "Swimmers, snorkelers, couples & small VIP charter groups",
    seasonalHighlight:
      "Peak season runs from late spring through summer and early autumn; sea excursions depend on calm marine conditions.",
    recommendedSeasons: ["summer", "spring", "autumn"],
    featuredCollectionSlug: "summer-in-tunisia",
    featuredCollectionTitle: "Summer in Tunisia",
  },
  "adventure-outdoor": {
    slug: "adventure-outdoor",
    heroImage: "/images/activities/activity-quad-safari.webp",
    heroAlt:
      "Quad bikes riding along dusty olive-grove trails in the Tunisian Sahel countryside",
    eyebrow: "Olive Trails, Ridges & Coastal Rides",
    editorialLead:
      "Trade main roads for sandy Chott Mariem olive tracks, coastal horse trails, sunset camel rides, and Djebel Zaghouan mountain footpaths.",
    pacingNote: "Short (2h) active sessions to Full-day (7.5h) mountain hikes",
    idealFor: "Active travellers, outdoor explorers & photographers",
    seasonalHighlight:
      "Great year-round for coastal rides, with autumn, winter, and spring ideal for full-day mountain hikes.",
    recommendedSeasons: ["spring", "autumn", "winter"],
    featuredCollectionSlug: "adventure-seekers",
    featuredCollectionTitle: "Adventure Seekers",
  },
  family: {
    slug: "family",
    heroImage: "/images/activities/friguia-park-giraffes.webp",
    heroAlt:
      "Giraffes along the raised boardwalk walkways at Friguia Animal Park in Tunisia",
    eyebrow: "Unhurried & Multi-Generational",
    editorialLead:
      "Designed around family energy: shaded morning wildlife boardwalks, calm-bay swimming cruises with child float aids, and relaxed half-day pacing.",
    pacingNote: "Half-day (3.5–4.5h) morning or late-afternoon departures",
    idealFor: "Families travelling with children ages 3–15",
    seasonalHighlight:
      "Wildlife, countryside, and medina outings operate year-round; calm-bay boat cruises focus on warmer months.",
    recommendedSeasons: ["spring", "summer", "autumn"],
    featuredCollectionSlug: "family-adventures",
    featuredCollectionTitle: "Family Adventures",
  },
};

export function getCategoryEditorial(
  slug: ExperienceCategorySlug,
  locale: ActiveLocale = "en",
  editorialData?: LocalizedEditorialData,
): CategoryEditorialGuide {
  const base = CATEGORY_EDITORIAL_MAP[slug];
  if (locale === "en") return base;
  if (locale !== "pl") return localizeCopy(base, locale, "categoryEditorial");
  if (!editorialData?.categories?.[slug]) {
    return base;
  }

  const localized = editorialData.categories[slug] as
    | (NonNullable<LocalizedEditorialData["categories"]>[ExperienceCategorySlug] & {
        heroAlt?: string;
      })
    | undefined;

  if (!localized) return base;

  return {
    ...base,
    heroAlt: localized.heroAlt ?? base.heroAlt,
    eyebrow: localized.eyebrow ?? base.eyebrow,
    editorialLead: localized.intro ?? base.editorialLead,
    pacingNote: localized.pacingNote ?? base.pacingNote,
    idealFor: localized.idealFor ?? localized.bestFor ?? base.idealFor,
    seasonalHighlight: localized.seasonalHighlight ?? base.seasonalHighlight,
    featuredCollectionTitle:
      localized.featuredCollectionTitle ?? base.featuredCollectionTitle,
  };
}

export function getCategoryEditorialMap(
  locale: ActiveLocale = "en",
  editorialData?: LocalizedEditorialData,
): Record<ExperienceCategorySlug, CategoryEditorialGuide> {
  return {
    "cultural-historical": getCategoryEditorial(
      "cultural-historical",
      locale,
      editorialData,
    ),
    "sahara-desert": getCategoryEditorial(
      "sahara-desert",
      locale,
      editorialData,
    ),
    "mediterranean-coastal": getCategoryEditorial(
      "mediterranean-coastal",
      locale,
      editorialData,
    ),
    "adventure-outdoor": getCategoryEditorial(
      "adventure-outdoor",
      locale,
      editorialData,
    ),
    family: getCategoryEditorial("family", locale, editorialData),
  };
}
