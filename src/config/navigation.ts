import type {
  DepartureHubSlug,
  ExperienceCategorySlug,
} from "@/types/domain";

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
      "Andalusian-style yacht harbour specializing in catamaran sails, private charters, quad trails, and cultural tours.",
    coordinates: [35.8931, 10.5942],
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
      "Kuriat Islands sailings, pirate-ship cruises, private yacht charters, and turquoise lagoon escapes.",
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

export function getDepartureHubMeta(
  slug: DepartureHubSlug | string,
): DepartureHubMeta | undefined {
  return DEPARTURE_HUBS.find((hub) => hub.slug === slug);
}

export function getCategoryMeta(
  slug: ExperienceCategorySlug | string,
): ExperienceCategoryMeta | undefined {
  return EXPERIENCE_CATEGORIES.find((cat) => cat.slug === slug);
}
