import type { ExperienceCategorySlug } from "@/types/domain";

export interface CategoryEditorialDossier {
  slug: ExperienceCategorySlug;
  heroImage: string;
  heroAlt: string;
  eyebrow: string;
  editorialLead: string;
  pacingNote: string;
  idealFor: string;
  featuredCollectionSlug: string;
  featuredCollectionTitle: string;
}

export const CATEGORY_EDITORIAL_MAP: Record<
  ExperienceCategorySlug,
  CategoryEditorialDossier
> = {
  "cultural-historical": {
    slug: "cultural-historical",
    heroImage: "/images/hero/hero-el-jem.webp",
    heroAlt:
      "Panoramic facade of the monumental 3rd-century Roman amphitheatre in El Jem, Tunisia",
    eyebrow: "UNESCO & Three Millennia of Stone",
    editorialLead:
      "Trace Punic harbours, Roman colosseums, Aghlabid mosques, and Andalusian hill towns—curated with licensed heritage guides and generous monument time.",
    pacingNote: "Half-day (3.5–5h) to Full-day (6–9.5h) departures",
    idealFor: "History enthusiasts, first-time visitors & architecture lovers",
    featuredCollectionSlug: "through-the-centuries",
    featuredCollectionTitle: "Through the Centuries",
  },
  "sahara-desert": {
    slug: "sahara-desert",
    heroImage: "/images/hero/hero-sahara-dunes.webp",
    heroAlt:
      "Sweeping golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia",
    eyebrow: "Strictly <= 2 Days / 1 Night",
    editorialLead:
      "Reach Matmata troglodyte homes, Douz dunes, Ksar Ghilane thermal springs, and Chott El Jerid on realistic overnight loops built around a coastal stay.",
    pacingNote: "2 Days / 1 Night overnight circuits only",
    idealFor: "Resort guests seeking a complete Sahara crossing without multi-week travel",
    featuredCollectionSlug: "into-the-sahara",
    featuredCollectionTitle: "Into the Sahara",
  },
  "mediterranean-coastal": {
    slug: "mediterranean-coastal",
    heroImage: "/images/destinations/kuriat-islands-beach.webp",
    heroAlt:
      "Clear turquoise shallows and sandy shoreline on the protected Kuriat Islands off Monastir",
    eyebrow: "Sahel Waters & Offshore Sanctuaries",
    editorialLead:
      "Set sail from Monastir Cap Marina, Port El Kantaoui, and Mahdia harbour aboard 25-metre yachts, sleek catamarans, wooden schooners, or private flat-rate charters.",
    pacingNote: "Short (2.5h) sails to Full-day (6.5h) island escapes",
    idealFor: "Swimmers, snorkelers, couples & small private charter groups",
    featuredCollectionSlug: "mediterranean-escapes",
    featuredCollectionTitle: "Mediterranean Escapes",
  },
  "adventure-outdoor": {
    slug: "adventure-outdoor",
    heroImage: "/images/activities/activity-quad-safari.webp",
    heroAlt:
      "Quad bikes riding along dusty olive-grove trails in the Tunisian Sahel countryside",
    eyebrow: "Olive Trails, Ridges & Coastal Saddles",
    editorialLead:
      "Trade paved highways for sandy Chott Mariem olive tracks, coastal Barb horse trails, sunset camel caravans, and Djebel Zaghouan limestone footpaths.",
    pacingNote: "Short (2h) active sessions to Full-day (7.5h) mountain hikes",
    idealFor: "Active travellers, outdoor explorers & photographers",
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
      "Designed around family energy: shaded morning wildlife boardwalks, calm-bay swimming cruises with child float aids, and free under-3 rules where stated.",
    pacingNote: "Half-day (3.5–4.5h) morning or late-afternoon departures",
    idealFor: "Families travelling with children ages 3–15",
    featuredCollectionSlug: "family-adventures",
    featuredCollectionTitle: "Family Adventures",
  },
};
