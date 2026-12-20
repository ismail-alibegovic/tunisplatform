#!/usr/bin/env node
/**
 * Adds the Djerba island hub and the three Djerba excursions authorised by the
 * operator update of 20 December 2026. The only source is the Tours Sans
 * Soucis offer on GetYourGuide; see docs/DJERBA-SUPPLIER-RESEARCH.md.
 *
 * Every text here was written for Adaymore from the facts the listings state.
 * Nothing is copied from the listings. A price is published only when
 * data/djerba-pricing.json holds a verified euro price: then the EUR 10 rule
 * gives a proposed price that waits for operator approval.
 *
 * Idempotent: running it again replaces the same records.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const file = (name) => path.join(root, name);
const read = (name) => JSON.parse(readFileSync(file(name), "utf8"));
const write = (name, value) => writeFileSync(file(name), `${JSON.stringify(value, null, 2)}\n`);

const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ALL_SEASONS = ["spring", "summer", "peak-summer", "autumn", "winter"];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const PICKUPS = ["djerba-midoun-zone", "djerba-houmt-souk", "djerba-aghir"];

const PRICE_NOTE =
  "Price on request. A proposed price is published only after the operator approves it.";
const SCHEDULE_NOTE =
  "Illustrative times. The operator confirms the hotel pickup time when your request is accepted.";
const AVAILABILITY_NOTE = "Days and times are confirmed by the operator for each request.";
const ISLAND_NOTE =
  "This excursion starts and ends at hotels on Djerba. It cannot be combined with pickups on the mainland.";

const image = (id, alt, caption, credit, width, height, isPrimary = false) => {
  const folder = id.startsWith("activity-") ? "activities" : "destinations";
  return {
    id,
    src: `/images/${folder}/${id}.webp`,
    alt,
    caption,
    width,
    height,
    credit,
    license: "Unsplash License",
    isPrimary,
  };
};

const IMG = {
  dome: (primary) =>
    image(
      "djerba-dome-shrine",
      "Whitewashed domed shrine and mosque standing on open ground on Djerba",
      "A domed whitewashed shrine on Djerba.",
      "Anes mchayaa",
      1440,
      960,
      primary,
    ),
  beach: (primary) =>
    image(
      "djerba-beach",
      "Aerial view of a long sandy Djerba beach with parasols and turquoise shallows",
      "Sand, parasols and shallow water on the Djerba coast.",
      "Khalil Yamoun",
      1440,
      956,
      primary,
    ),
  boat: (primary) =>
    image(
      "djerba-fishing-boat",
      "A fisherman in a small blue and white wooden boat on calm water off Djerba",
      "A small fishing boat on the calm water around Djerba.",
      "Anes mchayaa",
      1440,
      808,
      primary,
    ),
  windows: (primary) =>
    image(
      "djerba-blue-windows",
      "Cream façade with blue shutters and a wrought-iron balcony on Djerba",
      "Blue shutters and an iron balcony on Djerba.",
      "Anes mchayaa",
      1440,
      960,
      primary,
    ),
  door: (primary) =>
    image(
      "djerba-blue-door",
      "Whitewashed house with a blue door, palm trees and bougainvillea",
      "Whitewashed walls, a blue door and palms.",
      "Anes mchayaa",
      1440,
      960,
      primary,
    ),
  crocodile: (primary) =>
    image(
      "activity-crocodile-profile",
      "Side profile of a young crocodile with textured scales",
      "A young crocodile in close-up. Illustrative photo, not taken at the park.",
      "Gaetano Cessati",
      1440,
      957,
      primary,
    ),
  buggy: (primary) =>
    image(
      "activity-beach-buggy",
      "Red open buggy with two riders driving along a sandy beach",
      "An open buggy on a sandy beach. Illustrative photo, not taken on Djerba.",
      "Iago Yoshimi Seo",
      1440,
      960,
      primary,
    ),
};

const option = ({ departureTime, returnTime, durationHours, variants }) => ({
  citySlug: "djerba",
  cityName: "Djerba",
  isAvailable: true,
  schedule: {
    departureTime,
    returnTime,
    durationHours,
    durationDays: 1,
    overnightIncluded: false,
    scheduleNote: SCHEDULE_NOTE,
  },
  availability: {
    availableDaysOfWeek: EVERY_DAY,
    blackoutDates: [],
    dateExceptions: [],
    availableSeasons: ALL_SEASONS,
    operatingMonths: ALL_MONTHS,
    minAdvanceHours: 24,
    maxAdvanceDays: 365,
    instantConfirmation: false,
    availabilityStatusOverride: "on-request",
    availabilityNote: AVAILABILITY_NOTE,
  },
  pickupLocationIds: PICKUPS,
  variants,
  transferNote: ISLAND_NOTE,
});

const onRequest = (id, { min = 1, max = 16, childMaxAge = 12, note = PRICE_NOTE } = {}) => ({
  id,
  basis: "on-request",
  currency: "EUR",
  adultPrice: null,
  childPrice: null,
  childMaxAge,
  minParticipants: min,
  maxParticipants: max,
  depositPercentage: 30,
  priceNote: note,
  priceStatus: "on-request",
});

const COMMON = {
  countrySlug: "tunisia",
  featured: false,
  primaryDepartureCity: "djerba",
  departureCitySlugs: ["djerba"],
  durationDays: 1,
  cancellationPolicy: "Cancellation and rescheduling terms are confirmed by the operator prior to booking.",
  verificationStatus: "inferred-demo",
  confirmationStatus: "demo-illustrative",
  sourceUrls: [],
  availableSeasons: ALL_SEASONS,
  operatingMonths: ALL_MONTHS,
};

const MIDOUN = [33.8300, 10.998];
const HOUMT_SOUK = [33.8756, 10.8575];

const crocodile = {
  id: "tour-djerba-crocodile-park-museum",
  slug: "djerba-crocodile-park-heritage-museum",
  title: "Djerba Crocodile Park & Heritage Museum",
  subtitle: "A short family outing to the crocodile park and the island heritage museum near Midoun, with hotel pickup on Djerba.",
  category: "family",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Midoun, Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "09:30",
      returnTime: "12:00",
      durationHours: 2.5,
      variants: [
        {
          id: "djb-croc-grp",
          tourType: "group",
          title: "Standard visit",
          description: "Shared transfer from your Djerba hotel to the park and back.",
          vehicleLabel: "Air-conditioned minibus",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-croc-grp", { max: 20 }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · 2h 30m",
  durationHours: 2.5,
  tourTypes: ["group"],
  summary:
    "See the crocodiles up close, then walk through rooms of island costume, jewellery and crafts in the heritage museum next door. Entry to both and the hotel transfer are included.",
  editorialDescription:
    "Djerba's crocodile park sits inside a leisure complex on the road between Midoun and the hotel zone. Walkways and viewing points run around the pools, and children can watch the animals at feeding time when it falls during the visit.\n\nThe heritage museum in the same complex gathers traditional island life under one roof: wedding costumes, silver jewellery, pottery and reconstructed interiors. It is a compact visit that suits a morning or a hot afternoon, and you are back at the hotel within about two and a half hours.",
  highlights: [
    "Watch the crocodiles from the park's walkways",
    "Island costume, jewellery and craft collections in the heritage museum",
    "Round-trip transfer from your Djerba hotel",
  ],
  included: [
    "Round-trip transfer from your hotel on Djerba",
    "Entry to the crocodile park",
    "Entry to the heritage museum",
  ],
  excluded: ["Food and drinks", "Personal expenses"],
  goodToKnow: [
    "Feeding times are set by the park and may not fall during your visit.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [IMG.crocodile(true), IMG.windows(), IMG.door(), IMG.dome()],
  checkpoints: [
    {
      id: "cp-djb-croc-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "09:30",
      durationMinutes: 20,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel in the Midoun, Houmt Souk or Aghir area.",
    },
    {
      id: "cp-djb-croc-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Crocodile park",
      locationName: "Leisure complex near Midoun",
      coordinates: [33.8392, 11.0029],
      illustrativeTime: "~09:50",
      durationMinutes: 60,
      imageId: "activity-crocodile-profile",
      summary: "Walk the viewing paths around the crocodile pools.",
    },
    {
      id: "cp-djb-croc-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Heritage museum",
      locationName: "Leisure complex near Midoun",
      coordinates: [33.8395, 11.0035],
      illustrativeTime: "~10:50",
      durationMinutes: 50,
      imageId: "djerba-blue-windows",
      summary: "Costume, jewellery and crafts from traditional island life.",
    },
    {
      id: "cp-djb-croc-4",
      order: 4,
      day: 1,
      type: "return",
      title: "Back at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~12:00",
      durationMinutes: 0,
      imageId: "djerba-dome-shrine",
      summary: "Transfer back to your hotel.",
    },
  ],
  faqs: [
    {
      question: "Is this suitable for young children?",
      answer:
        "Yes. The visit is short, on level paths, and the transfer collects you at your hotel. Child prices are confirmed with the quote.",
    },
    {
      question: "Can guests staying on the mainland join?",
      answer:
        "No. This excursion starts from hotels on Djerba only, and no transfer from the mainland is offered.",
    },
  ],
  recommendedSeasons: ALL_SEASONS,
  seasonalNote: "Runs all year on request. The museum is a cool option on hot summer afternoons.",
  weatherDependency: {
    level: "low",
    note: "Mostly outdoors on paths in the park; the museum is indoors.",
  },
};

const buggy = {
  id: "tour-djerba-buggy-beach-offroad",
  slug: "djerba-buggy-beach-and-off-road",
  title: "Djerba Buggy Ride: Beach & Off-Road Tracks",
  subtitle: "Ninety minutes at the wheel of a buggy on Djerba's sandy tracks and beach, with a guide leading and hotel transfers included.",
  category: "adventure-outdoor",
  secondaryCategories: ["mediterranean-coastal"],
  destinationRegion: "Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "10:00",
      returnTime: "11:30",
      durationHours: 1.5,
      variants: [
        {
          id: "djb-buggy-two",
          tourType: "group",
          title: "One buggy, up to 2 riders",
          description: "The price is for the buggy, shared by one or two riders, with a guide leading the group.",
          vehicleLabel: "Two-seat buggy",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-buggy-two", {
            min: 1,
            max: 2,
            note: "Priced per buggy (one or two riders), not per person. Price on request until the operator approves a proposed price.",
          }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · 1h 30m",
  durationHours: 1.5,
  tourTypes: ["group"],
  summary:
    "Drive a two-seat buggy behind your guide on sandy inland tracks and along the beach. The price is per buggy, for one or two riders, with hotel transfers included.",
  editorialDescription:
    "After a short safety briefing you take the wheel and follow your guide out of the base onto sandy tracks between palms and low island fields. The route then opens onto the beach, where the ride runs along the water's edge before heading back.\n\nEach buggy takes one or two people. Children from six can ride as passengers next to an adult driver. Expect sand and dust: sunglasses and clothes you do not mind getting dirty are a good idea.",
  highlights: [
    "Drive your own buggy behind a guide",
    "Sandy inland tracks and a stretch along the beach",
    "Hotel pickup and drop-off on Djerba",
  ],
  included: [
    "Hotel pickup and drop-off on Djerba",
    "Buggy for one or two riders, with fuel",
    "Guide leading the ride",
  ],
  excluded: ["Food and drinks", "Personal expenses"],
  goodToKnow: [
    "The price is per buggy, not per person. One buggy carries one or two riders.",
    "Children aged 6 and over can ride as passengers with an adult driver.",
    "Drivers need to be adults; the operator confirms any licence requirement with your booking.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "active",
  familyFriendly: true,
  images: [IMG.buggy(true), IMG.beach(), IMG.boat(), IMG.door()],
  checkpoints: [
    {
      id: "cp-djb-buggy-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "10:00",
      durationMinutes: 15,
      imageId: "djerba-blue-door",
      summary: "Transfer from your hotel to the buggy base.",
    },
    {
      id: "cp-djb-buggy-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Off-road tracks",
      locationName: "Inland tracks on Djerba",
      coordinates: [33.8105, 10.9802],
      illustrativeTime: "~10:15",
      durationMinutes: 35,
      imageId: "activity-beach-buggy",
      summary: "Safety briefing, then sandy tracks between palms and fields.",
    },
    {
      id: "cp-djb-buggy-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Beach ride",
      locationName: "Djerba east coast beach",
      coordinates: [33.7905, 11.0315],
      illustrativeTime: "~10:50",
      durationMinutes: 30,
      imageId: "djerba-beach",
      summary: "The ride continues along the beach before heading back to the base.",
    },
    {
      id: "cp-djb-buggy-4",
      order: 4,
      day: 1,
      type: "return",
      title: "Back at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~11:30",
      durationMinutes: 0,
      imageId: "djerba-fishing-boat",
      summary: "Transfer back to your hotel.",
    },
  ],
  faqs: [
    {
      question: "Is the price per person?",
      answer:
        "No. The price is for one buggy, which carries one or two riders. Two people sharing a buggy pay one buggy price.",
    },
    {
      question: "Can children take part?",
      answer: "Children aged 6 and over can ride as passengers next to an adult driver.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In summer, an early slot avoids the midday heat.",
  weatherDependency: {
    level: "moderate",
    note: "Open vehicles on sand: strong wind or rain can move or cancel a ride.",
  },
};

const culture = {
  id: "tour-djerba-cultural-berber-day",
  slug: "djerba-cultural-and-berber-heritage-day",
  title: "Djerba Cultural & Berber Heritage Day",
  subtitle: "A private day across the island: Guellala's potters, a caravanserai, Djerbahood street art, El Ghriba and an underground mosque, ending at sunset.",
  category: "cultural-historical",
  secondaryCategories: [],
  destinationRegion: "Guellala, Erriadh & Houmt Souk, Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "09:00",
      returnTime: "17:00",
      durationHours: 8,
      variants: [
        {
          id: "djb-culture-pvt",
          tourType: "private",
          title: "VIP Experience",
          description: "A private vehicle and guide for your party only, with the order of stops arranged with you.",
          vehicleLabel: "Private air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-culture-pvt", { min: 1, max: 6 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 8h",
  durationHours: 8,
  tourTypes: ["private"],
  summary:
    "A private island day with your own guide: meet a potter in Guellala, see its heritage museum, an old caravanserai, the murals of Djerbahood, El Ghriba synagogue and an underground mosque, then finish with the sunset.",
  editorialDescription:
    "Djerba's culture is a mix of Amazigh (Berber), Arab, Jewish and Mediterranean roots, and this private day moves through it at your own pace. In Guellala, the island's pottery village, a local potter shows how the clay is worked, and the heritage museum on the hill explains island customs and crafts.\n\nThe route continues to an old caravanserai, where traders once stored goods and rested their animals, and to Erriadh, whose lanes became the open-air street-art gallery known as Djerbahood. Nearby stands El Ghriba, one of the oldest synagogues in Africa. An underground mosque, built low into the ground, shows how islanders adapted their buildings to the climate. The day ends with the sunset before you are driven back to your hotel.",
  highlights: [
    "Watch a Guellala potter at work and visit the heritage museum",
    "Walk the Djerbahood murals in Erriadh and visit El Ghriba synagogue",
    "An old caravanserai and an underground mosque",
    "Private guide and vehicle, ending with the sunset",
  ],
  included: [
    "Private vehicle with hotel pickup and return on Djerba",
    "Private guide for the day",
    "Pottery visit with a local artisan",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Food and drinks",
    "Purchases from artisans",
  ],
  goodToKnow: [
    "Modest clothing covering shoulders and knees is needed at El Ghriba and the mosque.",
    "El Ghriba may close for religious holidays and pilgrimage days; the operator adjusts the route if so.",
    "Which underground mosque is visited is confirmed by the operator.",
    "The day ends at sunset, so the return is later in summer than the illustrative time shown. There is a free lunch break in the middle of the day.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [IMG.dome(true), IMG.windows(), IMG.door(), IMG.boat(), IMG.beach()],
  checkpoints: [
    {
      id: "cp-djb-cul-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "09:00",
      durationMinutes: 30,
      imageId: "djerba-blue-door",
      summary: "Your guide meets you at your hotel.",
    },
    {
      id: "cp-djb-cul-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Guellala potters and heritage museum",
      locationName: "Guellala",
      coordinates: [33.7272, 10.8628],
      illustrativeTime: "~09:30",
      durationMinutes: 100,
      imageId: "djerba-blue-windows",
      summary: "A local potter at the wheel, then the heritage museum on the hill.",
    },
    {
      id: "cp-djb-cul-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Underground mosque",
      locationName: "Southern Djerba",
      coordinates: [33.77, 10.905],
      illustrativeTime: "~11:20",
      durationMinutes: 30,
      imageId: "djerba-dome-shrine",
      summary: "A mosque built low into the ground, kept cool by the earth around it.",
    },
    {
      id: "cp-djb-cul-4",
      order: 4,
      day: 1,
      type: "attraction",
      title: "El Ghriba and Djerbahood",
      locationName: "Erriadh",
      coordinates: [33.8165, 10.8575],
      illustrativeTime: "~13:00",
      durationMinutes: 100,
      imageId: "djerba-blue-door",
      summary: "El Ghriba synagogue, then the street-art lanes of Djerbahood.",
    },
    {
      id: "cp-djb-cul-5",
      order: 5,
      day: 1,
      type: "attraction",
      title: "Old caravanserai",
      locationName: "Houmt Souk",
      coordinates: HOUMT_SOUK,
      illustrativeTime: "~14:50",
      durationMinutes: 45,
      imageId: "djerba-fishing-boat",
      summary: "An old courtyard inn where traders once rested and stored goods.",
    },
    {
      id: "cp-djb-cul-6",
      order: 6,
      day: 1,
      type: "return",
      title: "Sunset and return",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~17:00",
      durationMinutes: 0,
      imageId: "djerba-beach",
      summary: "A sunset stop chosen by your guide, then back to your hotel.",
    },
  ],
  faqs: [
    {
      question: "Can we change the order of the stops?",
      answer: "Yes. The day is private, so the guide arranges the order with you.",
    },
    {
      question: "Is there a group version?",
      answer: "No. This day is offered as a private VIP Experience only.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the guide plans indoor stops for the hottest hours.",
  weatherDependency: {
    level: "low",
    note: "Mostly short walks between the car and each site.",
  },
};

const DESTINATION = {
  slug: "djerba",
  countrySlug: "tunisia",
  name: "Djerba",
  region: "Island hub · Djerba excursions only",
  isPrimaryHub: false,
  coordinates: HOUMT_SOUK,
  description:
    "Tunisia's largest island, with its own short excursions: a crocodile park and heritage museum, buggy rides on sand and beach, and a private day of Berber, Jewish and Arab heritage.",
  heroImageId: "djerba-dome-shrine",
  heroImagePath: "/images/destinations/djerba-dome-shrine.webp",
  pickupNotes:
    "Pickups from hotels in the Midoun tourist zone, Houmt Souk and Aghir. Djerba excursions cannot be combined with mainland pickups.",
  editorialIntro:
    "Djerba lies off the south coast, well over 300 km from the Sahel towns, so its excursions run separately from the rest of the catalogue. Whitewashed houses and domed mosques sit among olive and palm groves, Guellala still makes pottery from local clay, and the village of Erriadh is home to El Ghriba synagogue and the Djerbahood murals. Each Djerba excursion starts and ends at your hotel on the island.",
  galleryImageIds: ["djerba-dome-shrine", "djerba-beach", "djerba-fishing-boat", "djerba-blue-windows"],
  pickupZones: [
    {
      id: "djerba-midoun-zone",
      citySlug: "djerba",
      name: "Midoun & Tourist Zone",
      zone: "East coast hotels",
      pickupWindow: "Confirmed with your booking",
      coordinates: MIDOUN,
      notes: "Hotel reception pickup along the tourist zone and in Midoun.",
    },
    {
      id: "djerba-houmt-souk",
      citySlug: "djerba",
      name: "Houmt Souk",
      zone: "North coast & town",
      pickupWindow: "Confirmed with your booking",
      coordinates: HOUMT_SOUK,
      notes: "Hotel pickup in and around Houmt Souk.",
    },
    {
      id: "djerba-aghir",
      citySlug: "djerba",
      name: "Aghir",
      zone: "South-east coast hotels",
      pickupWindow: "Confirmed with your booking",
      coordinates: [33.765, 11.023],
      notes: "Hotel reception pickup on the Aghir coast.",
    },
  ],
  nearbyAttractions: [
    {
      name: "Guellala",
      distanceLabel: "South coast",
      summary: "The island's pottery village, with workshops and a heritage museum on the hill.",
    },
    {
      name: "Erriadh",
      distanceLabel: "Centre of the island",
      summary: "Home to El Ghriba synagogue and the Djerbahood street-art lanes.",
    },
    {
      name: "Houmt Souk",
      distanceLabel: "North coast",
      summary: "The island's main town, with covered markets and old caravanserais.",
    },
  ],
  faqs: [
    {
      question: "Can I join a Djerba excursion from Monastir, Sousse or Hammamet?",
      answer:
        "No. Djerba excursions start and end at hotels on the island, and no transfer from the mainland is offered. Mainland trips start from the six mainland towns.",
    },
    {
      question: "Why are Djerba prices on request?",
      answer:
        "Djerba prices are being reviewed. Each excursion is quoted on request until the operator approves a published price.",
    },
  ],
};

// --- Polish overlays ------------------------------------------------------
const PL_ISLAND =
  "Wycieczka zaczyna się i kończy w hotelach na Dżerbie. Nie można jej łączyć z odbiorem na kontynencie.";
const PL_SCHEDULE =
  "Godziny orientacyjne. Organizator potwierdza godzinę odbioru z hotelu po przyjęciu zapytania.";
const PL_PRICE = "Cena na zapytanie. Proponowaną cenę publikujemy dopiero po zatwierdzeniu przez organizatora.";
const PL_LANG = "Języki przewodnika potwierdza organizator po przyjęciu zapytania.";

const PL = {
  [crocodile.slug]: {
    title: "Park krokodyli i muzeum dziedzictwa na Dżerbie",
    subtitle: "Krótka rodzinna wycieczka do parku krokodyli i muzeum dziedzictwa wyspy koło Midoun, z odbiorem z hotelu na Dżerbie.",
    destinationRegion: "Midoun, Dżerba",
    durationLabel: "Pół dnia · 2 godz. 30 min",
    summary:
      "Zobacz krokodyle z bliska, a potem przejdź przez sale ze strojami, biżuterią i rękodziełem wyspy w sąsiednim muzeum. Wstęp do obu miejsc i transfer z hotelu są w cenie.",
    editorialDescription:
      "Park krokodyli na Dżerbie leży w kompleksie rekreacyjnym przy drodze z Midoun do strefy hotelowej. Wokół basenów biegną kładki i punkty widokowe, a dzieci mogą zobaczyć karmienie, jeśli wypada w czasie wizyty.\n\nMuzeum dziedzictwa w tym samym kompleksie pokazuje tradycyjne życie wyspy: stroje ślubne, srebrną biżuterię, ceramikę i odtworzone wnętrza. To krótka wizyta na przedpołudnie lub upalne popołudnie; po około dwóch i pół godzinie jesteś z powrotem w hotelu.",
    highlights: [
      "Krokodyle oglądane z kładek parku",
      "Stroje, biżuteria i rękodzieło wyspy w muzeum dziedzictwa",
      "Transfer z hotelu na Dżerbie i z powrotem",
    ],
    included: [
      "Transfer z hotelu na Dżerbie i z powrotem",
      "Wstęp do parku krokodyli",
      "Wstęp do muzeum dziedzictwa",
    ],
    excluded: ["Jedzenie i napoje", "Wydatki osobiste"],
    goodToKnow: [
      "Godziny karmienia ustala park i mogą nie przypaść na czas wizyty.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: "Warunki anulacji oraz zmiany terminu są potwierdzane przez organizatora przed dokonaniem rezerwacji.",
    seasonalNote: "Odbywa się cały rok na zapytanie. Muzeum to chłodna opcja na upalne letnie popołudnia.",
    weatherDependency: { note: "Głównie na zewnątrz, na ścieżkach parku; muzeum jest w budynku." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-croc-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu w rejonie Midoun, Houmt Souk lub Aghir." },
      "cp-djb-croc-2": { title: "Park krokodyli", locationName: "Kompleks rekreacyjny koło Midoun", summary: "Spacer po ścieżkach widokowych wokół basenów z krokodylami." },
      "cp-djb-croc-3": { title: "Muzeum dziedzictwa", locationName: "Kompleks rekreacyjny koło Midoun", summary: "Stroje, biżuteria i rękodzieło z tradycyjnego życia wyspy." },
      "cp-djb-croc-4": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer z powrotem do hotelu." },
    },
    faqs: [
      { question: "Czy wycieczka nadaje się dla małych dzieci?", answer: "Tak. Wizyta jest krótka, ścieżki są płaskie, a transfer odbiera Was z hotelu. Ceny dla dzieci potwierdzamy w wycenie." },
      { question: "Czy mogą dołączyć goście mieszkający na kontynencie?", answer: "Nie. Wycieczka startuje tylko z hoteli na Dżerbie i nie oferujemy transferu z kontynentu." },
    ],
    departureOptions: {
      djerba: {
        cityName: "Dżerba",
        transferNote: PL_ISLAND,
        schedule: { scheduleNote: PL_SCHEDULE },
        availability: { availabilityNote: "Dni i godziny potwierdza organizator dla każdego zapytania." },
        variants: {
          "djb-croc-grp": {
            title: "Wizyta standardowa",
            description: "Wspólny transfer z hotelu na Dżerbie do parku i z powrotem.",
            vehicleLabel: "Klimatyzowany minibus",
            languages: ["angielski", "francuski"],
            priceRule: { priceNote: PL_PRICE },
          },
        },
      },
    },
  },
  [buggy.slug]: {
    title: "Buggy na Dżerbie: plaża i bezdroża",
    subtitle: "Półtorej godziny za kierownicą buggy po piaszczystych drogach i plaży Dżerby, z przewodnikiem na czele i transferem z hotelu.",
    destinationRegion: "Dżerba",
    durationLabel: "Pół dnia · 1 godz. 30 min",
    summary:
      "Prowadzisz dwuosobowe buggy za przewodnikiem po piaszczystych drogach w głębi wyspy i wzdłuż plaży. Cena dotyczy jednego buggy dla jednej lub dwóch osób, z transferem z hotelu.",
    editorialDescription:
      "Po krótkim instruktażu bezpieczeństwa siadasz za kierownicą i jedziesz za przewodnikiem piaszczystymi drogami między palmami i niskimi polami wyspy. Potem trasa wychodzi na plażę i biegnie wzdłuż brzegu, zanim wróci do bazy.\n\nJednym buggy jadą jedna lub dwie osoby. Dzieci od 6 lat mogą jechać jako pasażerowie obok dorosłego kierowcy. Będzie piasek i kurz: przydadzą się okulary przeciwsłoneczne i ubranie, którego nie szkoda pobrudzić.",
    highlights: [
      "Własne buggy za przewodnikiem",
      "Piaszczyste drogi w głębi wyspy i odcinek wzdłuż plaży",
      "Odbiór z hotelu i powrót na Dżerbie",
    ],
    included: [
      "Odbiór z hotelu i powrót na Dżerbie",
      "Buggy dla jednej lub dwóch osób, z paliwem",
      "Przewodnik prowadzący przejazd",
    ],
    excluded: ["Jedzenie i napoje", "Wydatki osobiste"],
    goodToKnow: [
      "Cena dotyczy jednego buggy, nie osoby. Jedno buggy zabiera jedną lub dwie osoby.",
      "Dzieci od 6 lat mogą jechać jako pasażerowie z dorosłym kierowcą.",
      "Kierowca musi być pełnoletni; ewentualne wymagania co do prawa jazdy organizator potwierdza przy rezerwacji.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: "Warunki anulacji oraz zmiany terminu są potwierdzane przez organizatora przed dokonaniem rezerwacji.",
    seasonalNote: "Odbywa się cały rok na zapytanie. Latem wczesny termin pozwala uniknąć południowego upału.",
    weatherDependency: { note: "Otwarte pojazdy na piasku: silny wiatr lub deszcz mogą przesunąć lub odwołać przejazd." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-buggy-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer z hotelu do bazy buggy." },
      "cp-djb-buggy-2": { title: "Bezdroża", locationName: "Drogi w głębi Dżerby", summary: "Instruktaż bezpieczeństwa, potem piaszczyste drogi między palmami i polami." },
      "cp-djb-buggy-3": { title: "Przejazd plażą", locationName: "Plaża na wschodnim wybrzeżu Dżerby", summary: "Przejazd wzdłuż plaży, potem powrót do bazy." },
      "cp-djb-buggy-4": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer z powrotem do hotelu." },
    },
    faqs: [
      { question: "Czy cena jest za osobę?", answer: "Nie. Cena dotyczy jednego buggy, którym jadą jedna lub dwie osoby. Dwie osoby w jednym buggy płacą jedną cenę." },
      { question: "Czy dzieci mogą wziąć udział?", answer: "Dzieci od 6 lat mogą jechać jako pasażerowie obok dorosłego kierowcy." },
    ],
    departureOptions: {
      djerba: {
        cityName: "Dżerba",
        transferNote: PL_ISLAND,
        schedule: { scheduleNote: PL_SCHEDULE },
        availability: { availabilityNote: "Dni i godziny potwierdza organizator dla każdego zapytania." },
        variants: {
          "djb-buggy-two": {
            title: "Jedno buggy, do 2 osób",
            description: "Cena dotyczy buggy dla jednej lub dwóch osób; grupę prowadzi przewodnik.",
            vehicleLabel: "Dwuosobowe buggy",
            languages: ["angielski", "francuski"],
            priceRule: {
              priceNote: "Cena za jedno buggy (jedna lub dwie osoby), nie za osobę. Cena na zapytanie do czasu zatwierdzenia proponowanej ceny przez organizatora.",
            },
          },
        },
      },
    },
  },
  [culture.slug]: {
    title: "Kultura i dziedzictwo berberyjskie Dżerby",
    subtitle: "Prywatny dzień na wyspie: garncarze z Guellali, karawanseraj, murale Djerbahood, El Ghriba i podziemny meczet, na koniec zachód słońca.",
    destinationRegion: "Guellala, Erriadh i Houmt Souk, Dżerba",
    durationLabel: "Cały dzień · około 8 godz.",
    summary:
      "Prywatny dzień na wyspie z własnym przewodnikiem: garncarz w Guellali, muzeum dziedzictwa, stary karawanseraj, murale Djerbahood, synagoga El Ghriba i podziemny meczet, a na koniec zachód słońca.",
    editorialDescription:
      "Kultura Dżerby łączy korzenie amazigskie (berberyjskie), arabskie, żydowskie i śródziemnomorskie, a ten prywatny dzień prowadzi przez nie w Twoim tempie. W Guellali, garncarskiej wiosce wyspy, miejscowy garncarz pokazuje pracę z gliną, a muzeum dziedzictwa na wzgórzu opowiada o zwyczajach i rzemiośle wyspy.\n\nTrasa prowadzi dalej do starego karawanseraju, gdzie kupcy przechowywali towary i dawali odpocząć zwierzętom, oraz do Erriadh, którego uliczki stały się galerią sztuki ulicznej Djerbahood. Nieopodal stoi El Ghriba, jedna z najstarszych synagog w Afryce. Podziemny meczet, zbudowany nisko w ziemi, pokazuje, jak mieszkańcy dostosowali budownictwo do klimatu. Dzień kończy zachód słońca, po którym wracasz do hotelu.",
    highlights: [
      "Garncarz z Guellali przy pracy i muzeum dziedzictwa",
      "Murale Djerbahood w Erriadh i synagoga El Ghriba",
      "Stary karawanseraj i podziemny meczet",
      "Prywatny przewodnik i samochód, na koniec zachód słońca",
    ],
    included: [
      "Prywatny samochód z odbiorem z hotelu i powrotem na Dżerbie",
      "Prywatny przewodnik na cały dzień",
      "Wizyta u miejscowego garncarza",
    ],
    excluded: [
      "Bilety wstępu, chyba że organizator potwierdzi je w cenie",
      "Jedzenie i napoje",
      "Zakupy u rzemieślników",
    ],
    goodToKnow: [
      "W El Ghriba i w meczecie potrzebny jest skromny strój zakrywający ramiona i kolana.",
      "El Ghriba bywa zamknięta w święta i dni pielgrzymki; wtedy organizator zmienia trasę.",
      "Który podziemny meczet odwiedzamy, potwierdza organizator.",
      "Dzień kończy się o zachodzie słońca, więc latem powrót jest później niż pokazana orientacyjna godzina. W środku dnia jest przerwa na obiad we własnym zakresie.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: "Warunki anulacji oraz zmiany terminu są potwierdzane przez organizatora przed dokonaniem rezerwacji.",
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu przewodnik planuje miejsca pod dachem na najgorętsze godziny.",
    weatherDependency: { note: "Głównie krótkie spacery między samochodem a kolejnymi miejscami." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-cul-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Przewodnik odbiera Cię z hotelu." },
      "cp-djb-cul-2": { title: "Garncarze z Guellali i muzeum dziedzictwa", locationName: "Guellala", summary: "Miejscowy garncarz przy kole, potem muzeum dziedzictwa na wzgórzu." },
      "cp-djb-cul-3": { title: "Podziemny meczet", locationName: "Południe Dżerby", summary: "Meczet zbudowany nisko w ziemi, chłodzony przez otaczający grunt." },
      "cp-djb-cul-4": { title: "El Ghriba i Djerbahood", locationName: "Erriadh", summary: "Synagoga El Ghriba, potem uliczki ze sztuką Djerbahood." },
      "cp-djb-cul-5": { title: "Stary karawanseraj", locationName: "Houmt Souk", summary: "Dawny zajazd z dziedzińcem, gdzie kupcy odpoczywali i przechowywali towary." },
      "cp-djb-cul-6": { title: "Zachód słońca i powrót", locationName: "Twój hotel na Dżerbie", summary: "Postój na zachód słońca wybrany przez przewodnika, potem powrót do hotelu." },
    },
    faqs: [
      { question: "Czy możemy zmienić kolejność miejsc?", answer: "Tak. Dzień jest prywatny, więc przewodnik ustala kolejność razem z Wami." },
      { question: "Czy jest wersja grupowa?", answer: "Nie. Ten dzień oferujemy wyłącznie jako prywatną wycieczkę VIP." },
    ],
    departureOptions: {
      djerba: {
        cityName: "Dżerba",
        transferNote: PL_ISLAND,
        schedule: { scheduleNote: PL_SCHEDULE },
        availability: { availabilityNote: "Dni i godziny potwierdza organizator dla każdego zapytania." },
        variants: {
          "djb-culture-pvt": {
            title: "Wycieczka VIP",
            description: "Prywatny samochód i przewodnik tylko dla Waszej grupy, z kolejnością miejsc ustaloną z Wami.",
            vehicleLabel: "Prywatny klimatyzowany samochód",
            languages: ["angielski", "francuski"],
            priceRule: { priceNote: PL_PRICE },
          },
        },
      },
    },
  },
};

const PL_DESTINATION = {
  name: "Dżerba",
  region: "Wyspa · tylko wycieczki po Dżerbie",
  regionLabel: "Wyspa · tylko wycieczki po Dżerbie",
  tagline: "Wyspa z własnymi wycieczkami: krokodyle, buggy i dziedzictwo",
  description:
    "Największa wyspa Tunezji z własnymi krótkimi wycieczkami: park krokodyli i muzeum dziedzictwa, buggy po piasku i plaży oraz prywatny dzień z dziedzictwem berberyjskim, żydowskim i arabskim.",
  shortIntro:
    "Największa wyspa Tunezji z własnymi krótkimi wycieczkami: park krokodyli i muzeum dziedzictwa, buggy po piasku i plaży oraz prywatny dzień z dziedzictwem berberyjskim, żydowskim i arabskim.",
  editorialIntro:
    "Dżerba leży u południowego wybrzeża, ponad 300 km od miast Sahelu, dlatego jej wycieczki działają oddzielnie od reszty katalogu. Bielone domy i meczety z kopułami stoją wśród gajów oliwnych i palmowych, w Guellali wciąż wyrabia się ceramikę z miejscowej gliny, a w wiosce Erriadh znajdują się synagoga El Ghriba i murale Djerbahood. Każda wycieczka po Dżerbie zaczyna się i kończy w Twoim hotelu na wyspie.",
  pickupNotes:
    "Odbiory z hoteli w strefie turystycznej Midoun, w Houmt Souk i w Aghir. Wycieczek po Dżerbie nie można łączyć z odbiorem na kontynencie.",
  pickupOverview:
    "Odbiory z hoteli w strefie turystycznej Midoun, w Houmt Souk i w Aghir. Wycieczek po Dżerbie nie można łączyć z odbiorem na kontynencie.",
  pickupZones: [
    { id: "djerba-midoun-zone", name: "Midoun i strefa turystyczna", zone: "Hotele na wschodnim wybrzeżu", pickupWindow: "Potwierdzane przy rezerwacji", pickupWindowNote: "Potwierdzane przy rezerwacji", notes: "Odbiór spod recepcji hoteli w strefie turystycznej i w Midoun.", description: "Odbiór spod recepcji hoteli w strefie turystycznej i w Midoun." },
    { id: "djerba-houmt-souk", name: "Houmt Souk", zone: "Północne wybrzeże i miasto", pickupWindow: "Potwierdzane przy rezerwacji", pickupWindowNote: "Potwierdzane przy rezerwacji", notes: "Odbiór z hoteli w Houmt Souk i okolicy.", description: "Odbiór z hoteli w Houmt Souk i okolicy." },
    { id: "djerba-aghir", name: "Aghir", zone: "Hotele na południowo-wschodnim wybrzeżu", pickupWindow: "Potwierdzane przy rezerwacji", pickupWindowNote: "Potwierdzane przy rezerwacji", notes: "Odbiór spod recepcji hoteli na wybrzeżu Aghir.", description: "Odbiór spod recepcji hoteli na wybrzeżu Aghir." },
  ],
  nearbyAttractions: [
    { name: "Guellala", distanceLabel: "Południowe wybrzeże", summary: "Garncarska wioska wyspy z pracowniami i muzeum dziedzictwa na wzgórzu." },
    { name: "Erriadh", distanceLabel: "Środek wyspy", summary: "Tu stoją synagoga El Ghriba i uliczki ze sztuką Djerbahood." },
    { name: "Houmt Souk", distanceLabel: "Północne wybrzeże", summary: "Główne miasto wyspy z krytymi targami i starymi karawanserajami." },
  ],
  faqs: [
    { question: "Czy mogę dołączyć do wycieczki po Dżerbie z Monastyru, Sousse lub Hammametu?", answer: "Nie. Wycieczki po Dżerbie zaczynają się i kończą w hotelach na wyspie i nie oferujemy transferu z kontynentu. Wycieczki na kontynencie startują z sześciu miast na lądzie." },
    { question: "Dlaczego ceny na Dżerbie są na zapytanie?", answer: "Ceny na Dżerbie są w trakcie weryfikacji. Każdą wycieczkę wyceniamy na zapytanie, dopóki organizator nie zatwierdzi ceny." },
  ],
};

// --- EUR 10 rule --------------------------------------------------------------
// Same rule as src/lib/djerbaPricing.ts: a verified competitor price in EUR,
// in the same unit, minus exactly EUR 10. Only a per-person proposal can be
// shown as a per-adult price; per-buggy or per-group proposals stay on request
// with the proposal written in the note, never divided into a per-person price.
const PROPOSED_NOTE = (amount, unit) =>
  `Proposed price: EUR ${amount} ${unit === "per-person" ? "per adult" : unit === "per-vehicle" ? "per buggy" : "per group"}, awaiting operator approval.`;
const PL_PROPOSED_NOTE = (amount, unit) =>
  `Proponowana cena: ${amount} EUR ${unit === "per-person" ? "za osobę dorosłą" : unit === "per-vehicle" ? "za buggy" : "za grupę"}, czeka na zatwierdzenie przez organizatora.`;

const proposal = (product) => {
  const amount = product.verifiedPriceEur;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || !product.verifiedOn) return null;
  const proposed = Math.round((amount - 10) * 100) / 100;
  return proposed > 0 ? proposed : null;
};

const pricing = read("data/djerba-pricing.json");
for (const product of pricing.products) {
  const amount = proposal(product);
  if (amount === null) continue;
  const tour = [crocodile, buggy, culture].find((t) => t.slug === product.slug);
  const variant = tour?.departureOptions[0].variants.find((v) => v.id === product.variantId);
  if (!variant) throw new Error(`Unknown Djerba variant ${product.variantId}`);
  const plVariant = PL[product.slug].departureOptions.djerba.variants[product.variantId];
  plVariant.priceRule = { priceNote: PL_PROPOSED_NOTE(amount, product.unit) };
  if (product.unit === "per-person") {
    Object.assign(variant.priceRule, {
      basis: "per-person",
      adultPrice: amount,
      priceStatus: "proposed",
      priceNote: PROPOSED_NOTE(amount, product.unit),
    });
  } else {
    variant.priceRule.priceNote = PROPOSED_NOTE(amount, product.unit);
  }
}

// --- write -----------------------------------------------------------------
const TOURS = [crocodile, buggy, culture];
const excursions = read("data/excursions.json").filter(
  (tour) => !TOURS.some((t) => t.slug === tour.slug),
);
write("data/excursions.json", [...excursions, ...TOURS]);

const destinations = read("data/destinations.json").filter((d) => d.slug !== "djerba");
write("data/destinations.json", [...destinations, DESTINATION]);

const plTours = read("data/i18n/pl/excursions.pl.json");
write("data/i18n/pl/excursions.pl.json", { ...plTours, ...PL });

const plDestinations = read("data/i18n/pl/destinations.pl.json");
write("data/i18n/pl/destinations.pl.json", { ...plDestinations, djerba: PL_DESTINATION });

console.log(`Djerba hub and ${TOURS.length} excursions written.`);
