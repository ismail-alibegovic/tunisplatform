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

// The JSON files were corrected by hand after this script last ran (new
// products, no departure times, other photos). Running it would undo that.
if (!process.argv.includes("--overwrite-corrections")) {
  console.error("Stopped: data/excursions.json is the source now, and this script would undo later corrections.");
  process.exit(1);
}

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
const PICKUP_NOTE =
  "Pickup time depends on your hotel and is shown when you choose it. Times follow the operator's schedule and are reconfirmed before your trip.";
const PL_PICKUP_NOTE =
  "Godzina odbioru zależy od hotelu i pojawia się po jego wybraniu. Godziny pochodzą z rozkładu organizatora i są potwierdzane przed wyjazdem.";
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
};

const option = ({
  departureTime,
  returnTime,
  durationHours,
  durationDays = 1,
  overnight = false,
  variants,
  scheduleNote = SCHEDULE_NOTE,
}) => ({
  citySlug: "djerba",
  cityName: "Djerba",
  isAvailable: true,
  schedule: {
    departureTime,
    returnTime,
    durationHours,
    durationDays,
    overnightIncluded: overnight,
    scheduleNote,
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
      departureTime: "09:00",
      returnTime: "12:30",
      durationHours: 3.5,
      scheduleNote: PICKUP_NOTE,
      variants: [
        {
          id: "djb-croc-grp",
          tourType: "group",
          title: "Standard visit",
          description: "Shared transfer from your Djerba hotel to the park and back. Morning and afternoon departures.",
          vehicleLabel: "Air-conditioned minibus",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-croc-grp", { max: 20 }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · about 2h 30m visit, 3h 30m with hotel transfers",
  durationHours: 3.5,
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
    "Morning and afternoon departures are offered. Choose yours when you book; the pickup time depends on your hotel.",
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
      illustrativeTime: "09:00",
      durationMinutes: 20,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel at the time shown for it.",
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
      illustrativeTime: "~12:30",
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

const culture = {
  id: "tour-djerba-cultural-berber-day",
  slug: "djerba-cultural-and-berber-heritage-day",
  title: "Djerba Cultural & Berber Heritage Day",
  subtitle: "A day across the island: Guellala's potters, a caravanserai, Djerbahood street art, El Ghriba and an underground mosque, ending at sunset. The crocodile park is not included.",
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
          id: "djb-culture-day",
          tourType: "group",
          title: "Day tour",
          description: "Hotel pickup and return on Djerba with a guide for the day. The operator confirms whether the vehicle is shared or private when your booking is accepted.",
          vehicleLabel: "Air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-culture-day", { min: 1, max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 8h",
  durationHours: 8,
  tourTypes: ["group"],
  summary:
    "An island day with a guide: meet a potter in Guellala, see its heritage museum, an old caravanserai, the murals of Djerbahood, El Ghriba synagogue and an underground mosque, then finish with the sunset. The crocodile park is not part of this day.",
  editorialDescription:
    "Djerba's culture is a mix of Amazigh (Berber), Arab, Jewish and Mediterranean roots, and this day moves through it at an easy pace. In Guellala, the island's pottery village, a local potter shows how the clay is worked, and the heritage museum on the hill explains island customs and crafts.\n\nThe route continues to an old caravanserai, where traders once stored goods and rested their animals, and to Erriadh, whose lanes became the open-air street-art gallery known as Djerbahood. Nearby stands El Ghriba, one of the oldest synagogues in Africa. An underground mosque, built low into the ground, shows how islanders adapted their buildings to the climate. The day ends with the sunset before you are driven back to your hotel.",
  highlights: [
    "Watch a Guellala potter at work and visit the heritage museum",
    "Walk the Djerbahood murals in Erriadh and visit El Ghriba synagogue",
    "An old caravanserai and an underground mosque",
    "A guide for the whole day, ending with the sunset",
  ],
  included: [
    "Transport with hotel pickup and return on Djerba",
    "Guide for the day",
    "Pottery visit with a local artisan",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Food and drinks",
    "Purchases from artisans",
    "The crocodile park (a separate excursion)",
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
      question: "Does this day include the crocodile park?",
      answer: "No. The crocodile park and heritage museum is a separate half-day excursion. You can book it on its own or together with this day.",
    },
    {
      question: "Is the day shared or private?",
      answer: "The price is per adult. The operator confirms whether your vehicle is shared or private when your booking is accepted.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the guide plans indoor stops for the hottest hours.",
  weatherDependency: {
    level: "low",
    note: "Mostly short walks between the car and each site.",
  },
};

// --- Products added on 21 December 2026 --------------------------------------
// Each one is a Tours Sans Soucis listing whose own index snapshot names the
// provider (see docs/DJERBA-SUPPLIER-INVENTORY.md). Texts are written for
// Adaymore from the facts the listings state; nothing is copied.
const existingImages = new Map(
  read("data/excursions.json").flatMap((tour) => tour.images.map((img) => [img.id, img])),
);
const reuse = (id, isPrimary = false) => {
  const found = existingImages.get(id);
  if (!found) throw new Error(`Image ${id} is not in the catalogue`);
  return { ...found, isPrimary };
};

const hiddenGems = {
  id: "tour-djerba-hidden-gems-half-day",
  slug: "djerba-hidden-gems-half-day",
  title: "Djerba Island Half-Day: Potters, Fortress & Souk",
  subtitle: "A half-day round of Djerba's heritage: a Guellala pottery workshop, Djerbahood street art, El Ghriba synagogue, the Spanish fortress and the Houmt Souk markets.",
  category: "cultural-historical",
  secondaryCategories: [],
  destinationRegion: "Guellala, Erriadh & Houmt Souk, Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "12:30",
      durationHours: 5.5,
      scheduleNote: PICKUP_NOTE,
      variants: [
        {
          id: "djb-gems-grp",
          tourType: "group",
          title: "Standard tour",
          description: "A shared tour with a guide, collected from your Djerba hotel. Morning and afternoon departures.",
          vehicleLabel: "Air-conditioned minibus",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-gems-grp", { max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · about 5h 30m",
  durationHours: 5.5,
  tourTypes: ["group"],
  summary:
    "Meet a potter in Guellala, walk the Djerbahood murals, visit El Ghriba synagogue and the Spanish fortress, and finish in the Houmt Souk markets. Hotel pickup and return are included.",
  editorialDescription:
    "This is the island in half a day. The tour starts in Guellala, the pottery village, where a local potter shows how the clay is worked. It continues to Erriadh, whose lanes became the open-air street-art gallery known as Djerbahood, and to El Ghriba, one of the oldest synagogues in Africa.\n\nThe last stops are in the north: the Spanish fortress by the harbour in Houmt Souk, then the covered markets of the old town, where there is time to browse. You can choose a morning or an afternoon departure, and you are back at your hotel in about four hours.",
  highlights: [
    "A pottery workshop with a Guellala artisan",
    "The Djerbahood murals and El Ghriba synagogue in Erriadh",
    "The Spanish fortress and the markets of Houmt Souk",
    "Morning or afternoon departure from your hotel",
  ],
  included: [
    "Hotel pickup and return on Djerba",
    "Guide for the tour",
    "Visit to a pottery workshop",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Food and drinks",
    "Purchases from artisans and in the markets",
  ],
  goodToKnow: [
    "Choose a morning or an afternoon departure when you book. Your pickup time depends on your hotel.",
    "Modest clothing covering shoulders and knees is needed at El Ghriba.",
    "El Ghriba may close for religious holidays and pilgrimage days; the operator adjusts the route if so.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("djerba-blue-windows", true), reuse("djerba-dome-shrine"), reuse("djerba-blue-door"), reuse("djerba-fishing-boat")],
  checkpoints: [
    {
      id: "cp-djb-gems-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "07:00",
      durationMinutes: 45,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel at the time shown for it.",
    },
    {
      id: "cp-djb-gems-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Guellala pottery workshop",
      locationName: "Guellala",
      coordinates: [33.7272, 10.8628],
      illustrativeTime: "~08:00",
      durationMinutes: 60,
      imageId: "djerba-blue-windows",
      summary: "A local potter shows how the island's clay is worked.",
    },
    {
      id: "cp-djb-gems-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Djerbahood and El Ghriba",
      locationName: "Erriadh",
      coordinates: [33.8165, 10.8575],
      illustrativeTime: "~09:15",
      durationMinutes: 75,
      imageId: "djerba-dome-shrine",
      summary: "The street-art lanes of Djerbahood, then El Ghriba synagogue.",
    },
    {
      id: "cp-djb-gems-4",
      order: 4,
      day: 1,
      type: "attraction",
      title: "Spanish fortress and Houmt Souk markets",
      locationName: "Houmt Souk",
      coordinates: HOUMT_SOUK,
      illustrativeTime: "~10:45",
      durationMinutes: 75,
      imageId: "djerba-fishing-boat",
      summary: "The fortress by the harbour, then the covered markets of the old town.",
    },
    {
      id: "cp-djb-gems-5",
      order: 5,
      day: 1,
      type: "return",
      title: "Back at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~12:30",
      durationMinutes: 0,
      imageId: "djerba-beach",
      summary: "Transfer back to your hotel.",
    },
  ],
  faqs: [
    {
      question: "Can I choose a morning or an afternoon tour?",
      answer: "Yes. Both are offered. Pick one when you book; the pickup time then follows from your hotel.",
    },
    {
      question: "Is lunch included?",
      answer: "No. The tour lasts about four hours, so there is no lunch stop; the operator confirms any snack arrangements with your booking.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August choose the morning departure for the cooler hours.",
  weatherDependency: {
    level: "low",
    note: "Short walks between the vehicle and each stop.",
  },
};

const jeepDay = {
  id: "tour-djerba-ksar-ghilane-matmata-jeep-day",
  slug: "djerba-ksar-ghilane-matmata-jeep-day",
  title: "Matmata & Ksar Ghilane by 4x4: Full-Day Desert Safari from Djerba",
  subtitle: "A long day by 4x4 from Djerba: the cave dwellings of Matmata, film locations in the hills and the palm oasis of Ksar Ghilane at the edge of the Sahara.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Matmata & Ksar Ghilane",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "05:55",
      returnTime: "19:00",
      durationHours: 13.08,
      scheduleNote: PICKUP_NOTE,
      variants: [
        {
          id: "djb-jeep-grp",
          tourType: "group",
          title: "Standard day",
          description: "A shared 4x4 day with a driver-guide, collected from your Djerba hotel.",
          vehicleLabel: "4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-jeep-grp", { max: 12 }),
        },
        {
          id: "djb-jeep-priv",
          tourType: "private",
          title: "VIP 4x4 day",
          description: "A dedicated 4x4 with driver-guide for your party only, collected from your Djerba hotel.",
          vehicleLabel: "Dedicated 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-jeep-priv", { min: 1, max: 6 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day",
  durationHours: 13.08,
  tourTypes: ["group", "private"],
  summary:
    "Leave Djerba early for Matmata's cave dwellings, then cross the desert tracks to Ksar Ghilane, an oasis of palms around a warm spring. Hotel pickup and return are included.",
  editorialDescription:
    "This is a long day, and it starts early. A 4x4 takes you from your Djerba hotel across the mainland to Matmata, where families have lived in dwellings dug into the hillside for centuries. Some of these courtyards have appeared in films, and your driver-guide points out the locations.\n\nThe road then turns to desert tracks and runs south to Ksar Ghilane, an oasis of date palms around a warm spring at the edge of the Sahara. After time at the oasis you drive back to Djerba. The route can change with the weather and the state of the tracks.",
  highlights: [
    "The cave dwellings of Matmata and their sunken courtyards",
    "Desert tracks by 4x4 to the Ksar Ghilane oasis",
    "Film locations in the southern hills",
    "Hotel pickup and return on Djerba",
  ],
  included: [
    "Hotel pickup and return on Djerba",
    "4x4 vehicle with driver-guide",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Personal expenses",
  ],
  goodToKnow: [
    "This is a full day with early pickup and long drives. Your pickup time depends on your hotel.",
    "Lunch arrangements are confirmed by the operator when your request is accepted.",
    "The route can change with the weather and the state of the tracks.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "moderate",
  familyFriendly: false,
  images: [reuse("ksar-ghilane-oasis", true), reuse("matmata-berber-interior"), reuse("matmata-troglodyte-pit"), reuse("douz-desert-dunes")],
  checkpoints: [
    {
      id: "cp-djb-jeep-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Early pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "05:55",
      durationMinutes: 65,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel at the time shown for it, then the road to the mainland.",
    },
    {
      id: "cp-djb-jeep-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Matmata cave dwellings",
      locationName: "Matmata",
      coordinates: [33.5446, 9.967],
      illustrativeTime: "~10:00",
      durationMinutes: 90,
      imageId: "matmata-troglodyte-pit",
      summary: "A sunken courtyard home, and film locations in the hills.",
    },
    {
      id: "cp-djb-jeep-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Ksar Ghilane oasis",
      locationName: "Ksar Ghilane",
      coordinates: [32.9886, 9.6394],
      illustrativeTime: "~13:30",
      durationMinutes: 150,
      imageId: "ksar-ghilane-oasis",
      summary: "Desert tracks by 4x4 to the palm oasis and its warm spring.",
    },
    {
      id: "cp-djb-jeep-4",
      order: 4,
      day: 1,
      type: "return",
      title: "Back at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~19:00",
      durationMinutes: 0,
      imageId: "djerba-beach",
      summary: "The drive back to Djerba and your hotel.",
    },
  ],
  faqs: [
    {
      question: "Is this suitable for young children?",
      answer: "It is a very long day with early pickup and rough tracks, so it suits older children and adults better. Ask the operator about your party.",
    },
    {
      question: "Why is the pickup so early?",
      answer: "The oasis is a long way from Djerba. Pickups start at about 06:00, and the time depends on your hotel.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the desert is very hot and the operator may adjust the route.",
  weatherDependency: {
    level: "moderate",
    note: "Desert tracks can close after heavy rain or in strong wind.",
  },
};

const southTwoDay = {
  id: "tour-djerba-south-tunisia-two-day",
  slug: "djerba-south-tunisia-two-day",
  title: "South Tunisia in Two Days: Tataouine, Matmata & a Berber Night",
  subtitle: "Two days from Djerba through the Berber south: Tataouine, Chenini and the granary of Ksar Hadada, a night in the desert hills, then Matmata and Toujane.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Tataouine, Chenini & Matmata",
  ...COMMON,
  durationDays: 2,
  departureOptions: [
    option({
      departureTime: "05:55",
      returnTime: "20:00 (+1 day)",
      durationHours: 38.08,
      durationDays: 2,
      overnight: true,
      scheduleNote: PICKUP_NOTE,
      variants: [
        {
          id: "djb-south2-grp",
          tourType: "group",
          title: "Standard two-day trip",
          description: "A shared two-day trip with a guide and one night away, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned minibus or 4x4",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-south2-grp", { max: 12 }),
        },
      ],
    }),
  ],
  durationLabel: "2 Days / 1 Night",
  durationHours: 38.08,
  tourTypes: ["group"],
  summary:
    "Visit Tataouine, the hill village of Chenini and the granary of Ksar Hadada, spend the night in the Berber south, then see Matmata and Toujane on the way back. Hotel pickup and return are included.",
  editorialDescription:
    "The first day heads inland from Djerba to the Tataouine region, where Berber villages sit on the hilltops and communities stored their harvests in vaulted granaries. You visit Chenini and Ksar Hadada, one of the best-known granaries, and the day ends with a sunset over the desert.\n\nThe night is spent in the Berber south, with dinner and an evening of Berber music. On the second day the trip goes on to Matmata, known for its cave dwellings, and to the hill village of Toujane before the drive back to Djerba. The operator confirms where the night is spent, a cave-style dwelling or a camp.",
  highlights: [
    "Chenini hill village and the vaulted granary of Ksar Hadada",
    "Sunset over the desert and a night in the Berber south",
    "Matmata's cave dwellings and the village of Toujane",
    "Hotel pickup and return on Djerba",
  ],
  included: [
    "Hotel pickup and return on Djerba",
    "Guide and transport for both days",
    "One night's accommodation with dinner and breakfast",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Lunches and drinks",
    "Personal expenses",
  ],
  goodToKnow: [
    "Two long days with early pickup. Your pickup time depends on your hotel.",
    "The operator confirms the night's accommodation, a cave-style dwelling or a camp, with your request.",
    "Pack for a cool night in the desert hills in winter.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "moderate",
  familyFriendly: true,
  images: [reuse("matmata-troglodyte-pit", true), reuse("ksar-hadada"), reuse("matmata-berber-interior"), reuse("activity-desert-camp-stars")],
  checkpoints: [
    {
      id: "cp-djb-south2-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Early pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "05:55",
      durationMinutes: 65,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel at the time shown for it, then the road inland.",
    },
    {
      id: "cp-djb-south2-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Tataouine and Chenini",
      locationName: "Tataouine region",
      coordinates: [32.9102, 10.2486],
      illustrativeTime: "~10:00",
      durationMinutes: 120,
      imageId: "chenini-village",
      summary: "Berber hill villages and their stone houses.",
    },
    {
      id: "cp-djb-south2-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Ksar Hadada and desert sunset",
      locationName: "Ksar Hadada",
      coordinates: [32.8964, 10.2253],
      illustrativeTime: "~15:00",
      durationMinutes: 150,
      imageId: "ksar-hadada",
      summary: "A vaulted granary used as a film location, then the sunset over the desert.",
    },
    {
      id: "cp-djb-south2-4",
      order: 4,
      day: 1,
      type: "overnight",
      title: "Night in the Berber south",
      locationName: "Confirmed by the operator",
      coordinates: [33.2, 10.1],
      illustrativeTime: "~19:30",
      durationMinutes: 0,
      imageId: "activity-desert-camp-stars",
      summary: "Dinner, Berber music and a night in a cave-style dwelling or a camp.",
    },
    {
      id: "cp-djb-south2-5",
      order: 5,
      day: 2,
      type: "attraction",
      title: "Matmata cave dwellings",
      locationName: "Matmata",
      coordinates: [33.5446, 9.967],
      illustrativeTime: "~09:30",
      durationMinutes: 90,
      imageId: "matmata-berber-interior",
      summary: "Courtyard homes dug into the hillside.",
    },
    {
      id: "cp-djb-south2-6",
      order: 6,
      day: 2,
      type: "return",
      title: "Toujane and the return to Djerba",
      locationName: "Toujane, then your hotel on Djerba",
      coordinates: [33.5, 10.1],
      illustrativeTime: "~20:00",
      durationMinutes: 0,
      imageId: "djerba-beach",
      summary: "The hill village of Toujane, then the drive back to your hotel.",
    },
  ],
  faqs: [
    {
      question: "Where do we sleep?",
      answer: "The operator confirms the accommodation with your request: a cave-style dwelling or a desert camp.",
    },
    {
      question: "Can I leave luggage at my hotel?",
      answer: "Yes. Take a small bag for one night; the rest stays at your Djerba hotel.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the south is very hot and the operator may adjust the route.",
  weatherDependency: {
    level: "moderate",
    note: "Desert and hill roads can close after heavy rain or in strong wind.",
  },
};

const tozeurTwoDay = {
  id: "tour-djerba-tozeur-matmata-douz-two-day",
  slug: "djerba-tozeur-matmata-douz-two-day",
  title: "Djerba to Tozeur in Two Days: Matmata, Douz & the Salt Lake",
  subtitle: "Two days from Djerba to the oasis city of Tozeur: Matmata, the dunes at Douz, the Chott el Djerid salt lake, then the mountain oases and film sets.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Matmata, Douz & Tozeur",
  ...COMMON,
  durationDays: 2,
  departureOptions: [
    option({
      departureTime: "05:55",
      returnTime: "21:00 (+1 day)",
      durationHours: 39.08,
      durationDays: 2,
      overnight: true,
      scheduleNote: PICKUP_NOTE,
      variants: [
        {
          id: "djb-tozeur2-grp",
          tourType: "group",
          title: "Standard two-day trip",
          description: "A shared two-day trip with a guide and a hotel night in Tozeur, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned minibus or 4x4",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tozeur2-grp", { max: 12 }),
        },
        {
          id: "djb-tozeur2-priv",
          tourType: "private",
          title: "VIP two-day trip",
          description: "A dedicated 4x4 and guide for your party only, with a hotel night in Tozeur.",
          vehicleLabel: "Dedicated 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tozeur2-priv", { min: 1, max: 6 }),
        },
      ],
    }),
  ],
  durationLabel: "2 Days / 1 Night",
  durationHours: 39.08,
  tourTypes: ["group", "private"],
  summary:
    "Cross to the mainland for Matmata and the dunes at Douz, drive over the Chott el Djerid salt lake to Tozeur, and see its medina and the mountain oases the next day. Hotel pickup and return are included.",
  editorialDescription:
    "The first day starts early with the crossing from Djerba, then the road west to the cave dwellings of Matmata and on to Douz, the gateway to the Sahara, where the dunes begin. In the afternoon the road runs across the Chott el Djerid, a vast salt flat, to the palm oasis of Tozeur, where you spend the night.\n\nThe second day begins with a walk through Tozeur's old brick-patterned medina. Then come the mountain oases of Chebika and Tamerza and the desert sets used in film-making, before the long drive back to Djerba. The exact order and stops are confirmed by the operator.",
  highlights: [
    "Matmata's cave dwellings and the dunes at Douz",
    "A drive across the Chott el Djerid salt lake",
    "Tozeur's brick medina and palm oasis",
    "The mountain oases of Chebika and Tamerza",
  ],
  included: [
    "Hotel pickup and return on Djerba",
    "Guide and transport for both days",
    "One night in a hotel in Tozeur with breakfast",
  ],
  excluded: [
    "Entry fees, unless the operator confirms them as included",
    "Lunches, dinner and drinks",
    "Personal expenses",
  ],
  goodToKnow: [
    "Two long days with early pickup. Your pickup time depends on your hotel.",
    "The exact order and stops are confirmed by the operator and can change with the weather.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "moderate",
  familyFriendly: true,
  images: [reuse("chott-el-jerid-salt-lake", true), reuse("tozeur-oasis-palms"), reuse("douz-desert-dunes"), reuse("chebika-mountain-oasis")],
  checkpoints: [
    {
      id: "cp-djb-toz2-1",
      order: 1,
      day: 1,
      type: "departure",
      title: "Early pickup at your hotel",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "05:55",
      durationMinutes: 65,
      imageId: "djerba-blue-door",
      summary: "Pickup from your hotel at the time shown for it, then the crossing to the mainland.",
    },
    {
      id: "cp-djb-toz2-2",
      order: 2,
      day: 1,
      type: "attraction",
      title: "Matmata cave dwellings",
      locationName: "Matmata",
      coordinates: [33.5446, 9.967],
      illustrativeTime: "~10:30",
      durationMinutes: 75,
      imageId: "matmata-troglodyte-pit",
      summary: "A sunken courtyard home in the hills.",
    },
    {
      id: "cp-djb-toz2-3",
      order: 3,
      day: 1,
      type: "attraction",
      title: "Douz, gateway to the Sahara",
      locationName: "Douz",
      coordinates: [33.4574, 9.0206],
      illustrativeTime: "~13:00",
      durationMinutes: 90,
      imageId: "douz-desert-dunes",
      summary: "Time at the edge of the dunes.",
    },
    {
      id: "cp-djb-toz2-4",
      order: 4,
      day: 1,
      type: "overnight",
      title: "Chott el Djerid and night in Tozeur",
      locationName: "Tozeur",
      coordinates: [33.9197, 8.1335],
      illustrativeTime: "~18:30",
      durationMinutes: 0,
      imageId: "tozeur-oasis-palms",
      summary: "The road across the salt lake to the oasis city, and a hotel night.",
    },
    {
      id: "cp-djb-toz2-5",
      order: 5,
      day: 2,
      type: "attraction",
      title: "Tozeur medina",
      locationName: "Tozeur",
      coordinates: [33.9197, 8.1335],
      illustrativeTime: "~09:00",
      durationMinutes: 75,
      imageId: "tozeur-medina-bricks",
      summary: "A walk through the old quarter with its patterned brickwork.",
    },
    {
      id: "cp-djb-toz2-6",
      order: 6,
      day: 2,
      type: "attraction",
      title: "Chebika and Tamerza oases",
      locationName: "Chebika and Tamerza",
      coordinates: [34.3, 7.95],
      illustrativeTime: "~11:00",
      durationMinutes: 150,
      imageId: "chebika-mountain-oasis",
      summary: "Spring-fed pools and palm groves in the mountains, and the desert film sets.",
    },
    {
      id: "cp-djb-toz2-7",
      order: 7,
      day: 2,
      type: "return",
      title: "Return to Djerba",
      locationName: "Your hotel on Djerba",
      coordinates: MIDOUN,
      illustrativeTime: "~21:00",
      durationMinutes: 0,
      imageId: "djerba-beach",
      summary: "The long drive back to Djerba and your hotel.",
    },
  ],
  faqs: [
    {
      question: "Where is the night spent?",
      answer: "In a hotel in Tozeur. The operator confirms the hotel with your request.",
    },
    {
      question: "Is the second day very long?",
      answer: "Yes. After the mountain oases there is a long drive back to Djerba, so you return late in the evening.",
    },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the south is very hot and the operator may adjust the route.",
  weatherDependency: {
    level: "moderate",
    note: "Desert roads can close after heavy rain or in strong wind.",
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
    "Tunisia's largest island, with its own excursions: a crocodile park and heritage museum, a half-day island tour, a cultural and Berber heritage day, a full-day 4x4 trip to Matmata and Ksar Ghilane, a day in the Tataouine villages, and two-day journeys into the south. Your pickup time depends on your hotel.",
  heroImageId: "djerba-dome-shrine",
  heroImagePath: "/images/destinations/djerba-dome-shrine.webp",
  pickupNotes:
    "Pickups from hotels across Djerba. Choose your hotel to see its pickup time; if it is not listed, the guide confirms the pickup. Djerba excursions cannot be combined with mainland pickups.",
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
      question: "How do I find my pickup time?",
      answer:
        "Choose your hotel on the excursion page and the planned pickup time appears. If your hotel is not in the list, the guide confirms the pickup with you. Times come from the operator's schedule and are reconfirmed before your trip.",
    },
    {
      question: "Why are some Djerba prices on request?",
      answer:
        "The operator has set prices for the crocodile park and the cultural day. The other Djerba excursions are quoted on request until the operator approves a published price.",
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
    durationLabel: "Pół dnia · ok. 2 godz. 30 min zwiedzania, 3 godz. 30 min z transferami",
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
      "Oferujemy wyjazdy rano i po południu. Wybierz swój przy rezerwacji; godzina odbioru zależy od Twojego hotelu.",
      "Godziny karmienia ustala park i mogą nie przypaść na czas wizyty.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: "Warunki anulacji oraz zmiany terminu są potwierdzane przez organizatora przed dokonaniem rezerwacji.",
    seasonalNote: "Odbywa się cały rok na zapytanie. Muzeum to chłodna opcja na upalne letnie popołudnia.",
    weatherDependency: { note: "Głównie na zewnątrz, na ścieżkach parku; muzeum jest w budynku." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-croc-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu o godzinie podanej dla Twojego hotelu." },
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
        schedule: { scheduleNote: PL_PICKUP_NOTE },
        availability: { availabilityNote: "Dni i godziny potwierdza organizator dla każdego zapytania." },
        variants: {
          "djb-croc-grp": {
            title: "Wizyta standardowa",
            description: "Wspólny transfer z hotelu na Dżerbie do parku i z powrotem. Wyjazdy rano i po południu.",
            vehicleLabel: "Klimatyzowany minibus",
            languages: ["angielski", "francuski"],
            priceRule: { priceNote: PL_PRICE },
          },
        },
      },
    },
  },
  [culture.slug]: {
    title: "Kultura i dziedzictwo berberyjskie Dżerby",
    subtitle: "Dzień na wyspie: garncarze z Guellali, karawanseraj, murale Djerbahood, El Ghriba i podziemny meczet, na koniec zachód słońca. Park krokodyli nie jest w programie.",
    destinationRegion: "Guellala, Erriadh i Houmt Souk, Dżerba",
    durationLabel: "Cały dzień · około 8 godz.",
    summary:
      "Dzień na wyspie z przewodnikiem: garncarz w Guellali, muzeum dziedzictwa, stary karawanseraj, murale Djerbahood, synagoga El Ghriba i podziemny meczet, a na koniec zachód słońca. Park krokodyli nie jest częścią tego dnia.",
    editorialDescription:
      "Kultura Dżerby łączy korzenie amazigskie (berberyjskie), arabskie, żydowskie i śródziemnomorskie, a ten dzień prowadzi przez nie w spokojnym tempie. W Guellali, garncarskiej wiosce wyspy, miejscowy garncarz pokazuje pracę z gliną, a muzeum dziedzictwa na wzgórzu opowiada o zwyczajach i rzemiośle wyspy.\n\nTrasa prowadzi dalej do starego karawanseraju, gdzie kupcy przechowywali towary i dawali odpocząć zwierzętom, oraz do Erriadh, którego uliczki stały się galerią sztuki ulicznej Djerbahood. Nieopodal stoi El Ghriba, jedna z najstarszych synagog w Afryce. Podziemny meczet, zbudowany nisko w ziemi, pokazuje, jak mieszkańcy dostosowali budownictwo do klimatu. Dzień kończy zachód słońca, po którym wracasz do hotelu.",
    highlights: [
      "Garncarz z Guellali przy pracy i muzeum dziedzictwa",
      "Murale Djerbahood w Erriadh i synagoga El Ghriba",
      "Stary karawanseraj i podziemny meczet",
      "Przewodnik przez cały dzień, na koniec zachód słońca",
    ],
    included: [
      "Transport z odbiorem z hotelu i powrotem na Dżerbie",
      "Przewodnik na cały dzień",
      "Wizyta u miejscowego garncarza",
    ],
    excluded: [
      "Bilety wstępu, chyba że organizator potwierdzi je w cenie",
      "Jedzenie i napoje",
      "Zakupy u rzemieślników",
      "Park krokodyli (osobna wycieczka)",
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
      { question: "Czy ten dzień obejmuje park krokodyli?", answer: "Nie. Park krokodyli z muzeum dziedzictwa to osobna półdniowa wycieczka. Możesz ją zarezerwować osobno albo razem z tym dniem." },
      { question: "Czy wycieczka jest wspólna czy prywatna?", answer: "Cena jest za osobę dorosłą. Organizator potwierdza po przyjęciu rezerwacji, czy samochód jest wspólny czy prywatny." },
    ],
    departureOptions: {
      djerba: {
        cityName: "Dżerba",
        transferNote: PL_ISLAND,
        schedule: { scheduleNote: PL_SCHEDULE },
        availability: { availabilityNote: "Dni i godziny potwierdza organizator dla każdego zapytania." },
        variants: {
          "djb-culture-day": {
            title: "Wycieczka dzienna",
            description: "Odbiór z hotelu i powrót na Dżerbie, z przewodnikiem przez cały dzień. Organizator potwierdza po przyjęciu rezerwacji, czy samochód jest wspólny czy prywatny.",
            vehicleLabel: "Klimatyzowany samochód",
            languages: ["angielski", "francuski"],
            priceRule: { priceNote: PL_PRICE },
          },
        },
      },
    },
  },
};

const PL_AVAIL = "Dni i godziny potwierdza organizator dla każdego zapytania.";
const PL_CANCEL = "Warunki anulacji oraz zmiany terminu są potwierdzane przez organizatora przed dokonaniem rezerwacji.";
const PL_ENTRY = "Opłaty za wstęp, chyba że organizator potwierdzi, że są w cenie";
const plOption = (variantId, variant) => ({
  djerba: {
    cityName: "Dżerba",
    transferNote: PL_ISLAND,
    schedule: { scheduleNote: PL_PICKUP_NOTE },
    availability: { availabilityNote: PL_AVAIL },
    variants: {
      [variantId]: { ...variant, languages: ["angielski", "francuski"], priceRule: { priceNote: PL_PRICE } },
    },
  },
});

Object.assign(PL, {
  [hiddenGems.slug]: {
    title: "Dżerba w pół dnia: garncarze, twierdza i suk",
    subtitle: "Pół dnia z dziedzictwem Dżerby: pracownia garncarska w Guellali, murale Djerbahood, synagoga El Ghriba, hiszpańska twierdza i targi Houmt Souk.",
    destinationRegion: "Guellala, Erriadh i Houmt Souk, Dżerba",
    durationLabel: "Pół dnia · około 5 godz. 30 min",
    summary:
      "Poznaj garncarza w Guellali, przejdź się wśród murali Djerbahood, zobacz synagogę El Ghriba i hiszpańską twierdzę, a na koniec zajrzyj na targi Houmt Souk. Odbiór z hotelu i powrót są w cenie.",
    editorialDescription:
      "To cała wyspa w pół dnia. Wycieczka zaczyna się w Guellali, wiosce garncarzy, gdzie miejscowy garncarz pokazuje, jak obrabia się glinę. Potem jedziecie do Erriadh, którego uliczki stały się plenerową galerią sztuki ulicznej znaną jako Djerbahood, oraz do El Ghriba, jednej z najstarszych synagog w Afryce.\n\nOstatnie punkty leżą na północy: hiszpańska twierdza nad portem w Houmt Souk, a potem kryte targi starego miasta, gdzie jest czas na spacer i zakupy. Możesz wybrać wyjazd rano albo po południu; do hotelu wracasz po około czterech godzinach.",
    highlights: [
      "Pracownia garncarska z rzemieślnikiem z Guellali",
      "Murale Djerbahood i synagoga El Ghriba w Erriadh",
      "Hiszpańska twierdza i targi Houmt Souk",
      "Wyjazd rano lub po południu z Twojego hotelu",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Przewodnik", "Wizyta w pracowni garncarskiej"],
    excluded: [PL_ENTRY, "Jedzenie i napoje", "Zakupy u rzemieślników i na targach"],
    goodToKnow: [
      "Wybierz wyjazd rano albo po południu przy rezerwacji. Godzina odbioru zależy od Twojego hotelu.",
      "W El Ghriba obowiązuje skromny strój zakrywający ramiona i kolana.",
      "El Ghriba bywa zamknięta w święta religijne i dni pielgrzymek; organizator zmienia wtedy trasę.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu wybierz wyjazd rano, gdy jest chłodniej.",
    weatherDependency: { note: "Krótkie spacery między pojazdem a kolejnymi miejscami." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-gems-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu o godzinie podanej dla Twojego hotelu." },
      "cp-djb-gems-2": { title: "Pracownia garncarska w Guellali", locationName: "Guellala", summary: "Miejscowy garncarz pokazuje, jak obrabia się glinę wyspy." },
      "cp-djb-gems-3": { title: "Djerbahood i El Ghriba", locationName: "Erriadh", summary: "Uliczki ze sztuką uliczną Djerbahood, a potem synagoga El Ghriba." },
      "cp-djb-gems-4": { title: "Hiszpańska twierdza i targi Houmt Souk", locationName: "Houmt Souk", summary: "Twierdza nad portem, a potem kryte targi starego miasta." },
      "cp-djb-gems-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer z powrotem do hotelu." },
    },
    faqs: [
      { question: "Czy mogę wybrać wycieczkę rano lub po południu?", answer: "Tak. Oba terminy są w ofercie. Wybierz jeden przy rezerwacji; godzina odbioru wynika wtedy z Twojego hotelu." },
      { question: "Czy lunch jest w cenie?", answer: "Nie. Wycieczka trwa około czterech godzin, więc nie ma przerwy na lunch; ewentualną przekąskę organizator potwierdza przy rezerwacji." },
    ],
    departureOptions: plOption("djb-gems-grp", {
      title: "Wycieczka standardowa",
      description: "Wycieczka grupowa z przewodnikiem, z odbiorem z hotelu na Dżerbie. Wyjazdy rano i po południu.",
      vehicleLabel: "Klimatyzowany minibus",
    }),
  },
  [jeepDay.slug]: {
    title: "Matmata i Ksar Ghilane terenówką 4x4: całodniowe safari z Dżerby",
    subtitle: "Długi dzień w terenówce z Dżerby: jaskiniowe domy Matmaty, plenery filmowe w górach i palmowa oaza Ksar Ghilane na skraju Sahary.",
    destinationRegion: "Matmata i Ksar Ghilane",
    durationLabel: "Cały dzień",
    summary:
      "Wyjedź z Dżerby wcześnie do jaskiniowych domów Matmaty, a potem pustynnymi drogami do Ksar Ghilane, oazy palm wokół ciepłego źródła. Odbiór z hotelu i powrót są w cenie.",
    editorialDescription:
      "To długi dzień i zaczyna się wcześnie. Terenówka zawozi Was z hotelu na Dżerbie przez kontynent do Matmaty, gdzie od wieków mieszkają rodziny w domach wykutych w zboczu. W niektórych dziedzińcach kręcono filmy, a kierowca-przewodnik wskazuje te miejsca.\n\nDalej droga zamienia się w pustynne ścieżki i prowadzi na południe do Ksar Ghilane, oazy palm daktylowych wokół ciepłego źródła na skraju Sahary. Po czasie w oazie wracacie na Dżerbę. Trasa może się zmienić zależnie od pogody i stanu dróg.",
    highlights: [
      "Jaskiniowe domy Matmaty i ich zapadnięte dziedzińce",
      "Pustynnymi drogami terenówką do oazy Ksar Ghilane",
      "Plenery filmowe w południowych górach",
      "Odbiór z hotelu i powrót na Dżerbie",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Terenówka 4x4 z kierowcą-przewodnikiem"],
    excluded: [PL_ENTRY, "Wydatki osobiste"],
    goodToKnow: [
      "To cały dzień z wczesnym odbiorem i długimi przejazdami. Godzina odbioru zależy od Twojego hotelu.",
      "Organizacja lunchu jest potwierdzana przez organizatora po przyjęciu zapytania.",
      "Trasa może się zmienić zależnie od pogody i stanu dróg.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu na pustyni jest bardzo gorąco i organizator może zmienić trasę.",
    weatherDependency: { note: "Pustynne drogi mogą być zamknięte po silnym deszczu lub przy silnym wietrze." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-jeep-1": { title: "Wczesny odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu o godzinie podanej dla Twojego hotelu, potem droga na kontynent." },
      "cp-djb-jeep-2": { title: "Jaskiniowe domy Matmaty", locationName: "Matmata", summary: "Dom z zapadniętym dziedzińcem i plenery filmowe w górach." },
      "cp-djb-jeep-3": { title: "Oaza Ksar Ghilane", locationName: "Ksar Ghilane", summary: "Pustynne drogi terenówką do oazy palm i jej ciepłego źródła." },
      "cp-djb-jeep-4": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Droga powrotna na Dżerbę i do hotelu." },
    },
    faqs: [
      { question: "Czy to wycieczka dla małych dzieci?", answer: "To bardzo długi dzień z wczesnym odbiorem i trudnymi drogami, więc lepiej pasuje do starszych dzieci i dorosłych. Zapytaj organizatora o Waszą grupę." },
      { question: "Dlaczego odbiór jest tak wcześnie?", answer: "Oaza leży daleko od Dżerby. Odbiory zaczynają się około 6:00, a godzina zależy od hotelu." },
    ],
    departureOptions: plOption("djb-jeep-grp", {
      title: "Dzień standardowy",
      description: "Wspólny dzień w terenówce z kierowcą-przewodnikiem, z odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Terenówka 4x4",
    }),
  },
  [southTwoDay.slug]: {
    title: "Południe Tunezji w dwa dni: Tataouine, Matmata i noc u Berberów",
    subtitle: "Dwa dni z Dżerby przez berberyjskie południe: Tataouine, Chenini i spichlerz Ksar Hadada, noc na pustynnych wzgórzach, potem Matmata i Toujane.",
    destinationRegion: "Tataouine, Chenini i Matmata",
    durationLabel: "2 dni / 1 noc",
    summary:
      "Zobacz Tataouine, wioskę Chenini na wzgórzu i spichlerz Ksar Hadada, prześpij się w berberyjskim południu, a w drodze powrotnej odwiedź Matmatę i Toujane. Odbiór z hotelu i powrót są w cenie.",
    editorialDescription:
      "Pierwszy dzień prowadzi w głąb lądu, do regionu Tataouine, gdzie berberyjskie wioski stoją na szczytach wzgórz, a mieszkańcy trzymali zbiory w sklepionych spichlerzach. Odwiedzacie Chenini i Ksar Hadada, jeden z najbardziej znanych spichlerzy, a dzień kończy zachód słońca nad pustynią.\n\nNoc spędzacie w berberyjskim południu, z kolacją i wieczorem z muzyką berberyjską. Drugiego dnia jedziecie do Matmaty, znanej z jaskiniowych domów, i do wzgórzowej wioski Toujane, a potem wracacie na Dżerbę. Organizator potwierdza, gdzie spędzicie noc: w domu typu jaskiniowego czy w obozie.",
    highlights: [
      "Wioska Chenini na wzgórzu i sklepiony spichlerz Ksar Hadada",
      "Zachód słońca nad pustynią i noc w berberyjskim południu",
      "Jaskiniowe domy Matmaty i wioska Toujane",
      "Odbiór z hotelu i powrót na Dżerbie",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Przewodnik i transport przez oba dni", "Jedna noc z kolacją i śniadaniem"],
    excluded: [PL_ENTRY, "Lunche i napoje", "Wydatki osobiste"],
    goodToKnow: [
      "Dwa długie dni z wczesnym odbiorem. Godzina odbioru zależy od Twojego hotelu.",
      "Organizator potwierdza nocleg, dom typu jaskiniowego lub obóz, po przyjęciu zapytania.",
      "Zimą spakuj się na chłodną noc na pustynnych wzgórzach.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu na południu jest bardzo gorąco i organizator może zmienić trasę.",
    weatherDependency: { note: "Drogi pustynne i górskie mogą być zamknięte po silnym deszczu lub przy silnym wietrze." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-south2-1": { title: "Wczesny odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu o godzinie podanej dla Twojego hotelu, potem droga w głąb lądu." },
      "cp-djb-south2-2": { title: "Tataouine i Chenini", locationName: "Region Tataouine", summary: "Berberyjskie wioski na wzgórzach i ich kamienne domy." },
      "cp-djb-south2-3": { title: "Ksar Hadada i zachód słońca nad pustynią", locationName: "Ksar Hadada", summary: "Sklepiony spichlerz, w którym kręcono filmy, a potem zachód słońca nad pustynią." },
      "cp-djb-south2-4": { title: "Noc w berberyjskim południu", locationName: "Potwierdza organizator", summary: "Kolacja, muzyka berberyjska i noc w domu typu jaskiniowego lub w obozie." },
      "cp-djb-south2-5": { title: "Jaskiniowe domy Matmaty", locationName: "Matmata", summary: "Domy z dziedzińcami wykute w zboczu." },
      "cp-djb-south2-6": { title: "Toujane i powrót na Dżerbę", locationName: "Toujane, potem Twój hotel na Dżerbie", summary: "Wzgórzowa wioska Toujane, a potem droga powrotna do hotelu." },
    },
    faqs: [
      { question: "Gdzie śpimy?", answer: "Organizator potwierdza nocleg po przyjęciu zapytania: dom typu jaskiniowego albo obóz na pustyni." },
      { question: "Czy mogę zostawić bagaż w hotelu?", answer: "Tak. Weź małą torbę na jedną noc; reszta zostaje w Twoim hotelu na Dżerbie." },
    ],
    departureOptions: plOption("djb-south2-grp", {
      title: "Standardowa wycieczka dwudniowa",
      description: "Wspólna wycieczka dwudniowa z przewodnikiem i jednym noclegiem, z odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany minibus lub terenówka 4x4",
    }),
  },
  [tozeurTwoDay.slug]: {
    title: "Z Dżerby do Tozeur w dwa dni: Matmata, Douz i słone jezioro",
    subtitle: "Dwa dni z Dżerby do oazowego miasta Tozeur: Matmata, wydmy w Douz, słone jezioro Szott el-Dżerid, a potem górskie oazy i plenery filmowe.",
    destinationRegion: "Matmata, Douz i Tozeur",
    durationLabel: "2 dni / 1 noc",
    summary:
      "Przeprawa na kontynent, Matmata i wydmy w Douz, przejazd przez słone jezioro Szott el-Dżerid do Tozeur, a następnego dnia jego medyna i górskie oazy. Odbiór z hotelu i powrót są w cenie.",
    editorialDescription:
      "Pierwszy dzień zaczyna się wcześnie przeprawą z Dżerby, potem droga na zachód do jaskiniowych domów Matmaty i dalej do Douz, bramy Sahary, gdzie zaczynają się wydmy. Po południu droga biegnie przez Szott el-Dżerid, ogromną słoną równinę, do palmowej oazy Tozeur, gdzie nocujecie.\n\nDrugi dzień zaczyna się spacerem po starej medynie Tozeur z jej wzorzystym ceglanym murem. Potem górskie oazy Chebika i Tamerza oraz pustynne plenery filmowe, a następnie długi powrót na Dżerbę. Dokładną kolejność i przystanki potwierdza organizator.",
    highlights: [
      "Jaskiniowe domy Matmaty i wydmy w Douz",
      "Przejazd przez słone jezioro Szott el-Dżerid",
      "Ceglana medyna i palmowa oaza Tozeur",
      "Górskie oazy Chebika i Tamerza",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Przewodnik i transport przez oba dni", "Jedna noc w hotelu w Tozeur ze śniadaniem"],
    excluded: [PL_ENTRY, "Lunche, kolacja i napoje", "Wydatki osobiste"],
    goodToKnow: [
      "Dwa długie dni z wczesnym odbiorem. Godzina odbioru zależy od Twojego hotelu.",
      "Dokładną kolejność i przystanki potwierdza organizator; mogą się zmienić zależnie od pogody.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu na południu jest bardzo gorąco i organizator może zmienić trasę.",
    weatherDependency: { note: "Drogi pustynne mogą być zamknięte po silnym deszczu lub przy silnym wietrze." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-toz2-1": { title: "Wczesny odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu o godzinie podanej dla Twojego hotelu, potem przeprawa na kontynent." },
      "cp-djb-toz2-2": { title: "Jaskiniowe domy Matmaty", locationName: "Matmata", summary: "Dom z zapadniętym dziedzińcem wśród wzgórz." },
      "cp-djb-toz2-3": { title: "Douz, brama Sahary", locationName: "Douz", summary: "Czas na skraju wydm." },
      "cp-djb-toz2-4": { title: "Szott el-Dżerid i noc w Tozeur", locationName: "Tozeur", summary: "Droga przez słone jezioro do miasta oazy i nocleg w hotelu." },
      "cp-djb-toz2-5": { title: "Medyna w Tozeur", locationName: "Tozeur", summary: "Spacer po starej dzielnicy ze wzorzystym ceglanym murem." },
      "cp-djb-toz2-6": { title: "Oazy Chebika i Tamerza", locationName: "Chebika i Tamerza", summary: "Zasilane źródłami baseny i gaje palmowe w górach oraz pustynne plenery filmowe." },
      "cp-djb-toz2-7": { title: "Powrót na Dżerbę", locationName: "Twój hotel na Dżerbie", summary: "Długa droga powrotna na Dżerbę i do hotelu." },
    },
    faqs: [
      { question: "Gdzie spędzamy noc?", answer: "W hotelu w Tozeur. Organizator potwierdza hotel po przyjęciu zapytania." },
      { question: "Czy drugi dzień jest bardzo długi?", answer: "Tak. Po górskich oazach czeka długi powrót na Dżerbę, więc wracacie późnym wieczorem." },
    ],
    departureOptions: plOption("djb-tozeur2-grp", {
      title: "Standardowa wycieczka dwudniowa",
      description: "Wspólna wycieczka dwudniowa z przewodnikiem i noclegiem w hotelu w Tozeur, z odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany minibus lub terenówka 4x4",
    }),
  },
});

const PL_DESTINATION = {
  name: "Dżerba",
  region: "Wyspa · tylko wycieczki po Dżerbie",
  regionLabel: "Wyspa · tylko wycieczki po Dżerbie",
  tagline: "Wyspa z własnymi wycieczkami: krokodyle, dziedzictwo i pustynia",
  description:
    "Największa wyspa Tunezji z własnymi wycieczkami: park krokodyli i muzeum dziedzictwa, półdniowa wycieczka po wyspie, dzień kultury i dziedzictwa berberyjskiego, całodniowa wyprawa terenówką do Matmaty i Ksar Ghilane, dzień w wioskach Tataouine oraz dwudniowe wyjazdy na południe. Godzina odbioru zależy od Twojego hotelu.",
  shortIntro:
    "Największa wyspa Tunezji z własnymi wycieczkami: park krokodyli i muzeum dziedzictwa, półdniowa wycieczka po wyspie, dzień kultury i dziedzictwa berberyjskiego, całodniowa wyprawa terenówką do Matmaty i Ksar Ghilane, dzień w wioskach Tataouine oraz dwudniowe wyjazdy na południe. Godzina odbioru zależy od Twojego hotelu.",
  editorialIntro:
    "Dżerba leży u południowego wybrzeża, ponad 300 km od miast Sahelu, dlatego jej wycieczki działają oddzielnie od reszty katalogu. Bielone domy i meczety z kopułami stoją wśród gajów oliwnych i palmowych, w Guellali wciąż wyrabia się ceramikę z miejscowej gliny, a w wiosce Erriadh znajdują się synagoga El Ghriba i murale Djerbahood. Każda wycieczka po Dżerbie zaczyna się i kończy w Twoim hotelu na wyspie.",
  pickupNotes:
    "Odbiory z hoteli na całej Dżerbie. Wybierz swój hotel, aby zobaczyć godzinę odbioru; jeśli hotelu nie ma na liście, odbiór potwierdza przewodnik. Wycieczek po Dżerbie nie można łączyć z odbiorem na kontynencie.",
  pickupOverview:
    "Odbiory z hoteli na całej Dżerbie. Wybierz swój hotel, aby zobaczyć godzinę odbioru; jeśli hotelu nie ma na liście, odbiór potwierdza przewodnik. Wycieczek po Dżerbie nie można łączyć z odbiorem na kontynencie.",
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
    { question: "Jak poznać godzinę odbioru?", answer: "Wybierz swój hotel na stronie wycieczki, a pojawi się planowana godzina odbioru. Jeśli hotelu nie ma na liście, odbiór potwierdza przewodnik. Godziny pochodzą z rozkładu organizatora i są potwierdzane przed wyjazdem." },
    { question: "Dlaczego niektóre ceny na Dżerbie są na zapytanie?", answer: "Organizator ustalił ceny parku krokodyli i dnia kultury. Pozostałe wycieczki po Dżerbie wyceniamy na zapytanie, dopóki organizator nie zatwierdzi ceny." },
  ],
};


// --- Added 21 December 2026 from the supplier's own programme list ----------
// "Visite d'une journée aux villages de Tataouine et Chenini" (Tours Sans Soucis
// website, observed starting price EUR 59 per adult in a search index; the page
// itself could not be read). Distinct from the two-day south trip: one day, no
// night. Stops are those the supplier lists; inclusions stay to be confirmed,
// and the price stays on request until the operator approves one.
const tataouineDay = {
  id: "tour-djerba-tataouine-chenini-day",
  slug: "djerba-tataouine-chenini-berber-villages-day",
  title: "Tataouine & Chenini: Berber Villages Day from Djerba",
  subtitle: "A full day from Djerba to the Berber south: the Roman causeway, the Chahbania salt flat, Tataouine, the hilltop village of Chenini and the granary of Ksar Hadada.",
  category: "cultural-historical",
  secondaryCategories: ["sahara-desert"],
  destinationRegion: "Tataouine, Chenini & Ksar Hadada",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "18:30",
      durationHours: 11.5,
      variants: [
        {
          id: "djb-tataouine-grp",
          tourType: "group",
          title: "Standard day",
          description: "A shared day with a guide, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned minibus or 4x4",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tataouine-grp", { max: 16 }),
        },
        {
          id: "djb-tataouine-priv",
          tourType: "private",
          title: "VIP 4x4 day & Berber lunch",
          description: "A dedicated 4x4 with guide and traditional Berber lunch in Chenini for your party only.",
          vehicleLabel: "Dedicated 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tataouine-priv", { min: 1, max: 6, note: "Price on request. Confirmed by the operator for your party size." }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day",
  durationHours: 11.5,
  tourTypes: ["group", "private"],
  summary:
    "Cross the Roman causeway to the mainland, pass the Chahbania salt flat and spend the day among the Berber villages of the south: Tataouine, Chenini on its ridge and the vaulted granary of Ksar Hadada. Hotel pickup and return on Djerba.",
  editorialDescription:
    "The day starts on the old causeway that has joined Djerba to the mainland since Roman times. The road then runs past the Chahbania salt flat towards Tataouine, the market town of the Berber south.\n\nIn the hills around it, villages were built on ridges for defence and grain was kept in vaulted storerooms called ghorfas. Chenini, still lived in, climbs its ridge above an old mosque, and Ksar Hadada is one of the best-known granaries of the region. You are back on Djerba in the evening.",
  highlights: [
    "The Roman causeway and the Chahbania salt flat",
    "Chenini, a Berber village on a ridge",
    "The vaulted granary of Ksar Hadada and the town of Tataouine",
    "Hotel pickup and return on Djerba",
  ],
  included: ["Hotel pickup and return on Djerba", "Guide and transport for the day"],
  excluded: ["Entry fees, unless the operator confirms them as included", "Lunch and drinks, unless the operator confirms them as included", "Personal expenses"],
  goodToKnow: [
    "This is a full day with long drives. The operator confirms the pickup time for your hotel when your request is accepted.",
    "The order of the stops can change on the day.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("chenini-village", true), reuse("ksar-hadada"), reuse("tataouine-ksar-ouled-soltane"), IMG.door()],
  checkpoints: [
    { id: "cp-djb-tat-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "The guide collects you at your hotel." },
    { id: "cp-djb-tat-2", order: 2, day: 1, type: "transit", title: "Roman causeway and Chahbania salt flat", locationName: "El Kantara causeway", coordinates: [33.6603, 11.0077], illustrativeTime: "~07:45", durationMinutes: 60, imageId: "chott-el-jerid-salt-lake", summary: "The causeway to the mainland, then the road past the salt flat." },
    { id: "cp-djb-tat-3", order: 3, day: 1, type: "attraction", title: "Chenini", locationName: "Chenini", coordinates: [32.9113, 10.2622], illustrativeTime: "~10:00", durationMinutes: 90, imageId: "chenini-village", summary: "A Berber village climbing its ridge above an old mosque." },
    { id: "cp-djb-tat-4", order: 4, day: 1, type: "attraction", title: "Tataouine", locationName: "Tataouine", coordinates: [32.9297, 10.4518], illustrativeTime: "~12:00", durationMinutes: 90, imageId: "tataouine-ksar-ouled-soltane", summary: "The market town of the south, with a break in the middle of the day." },
    { id: "cp-djb-tat-5", order: 5, day: 1, type: "attraction", title: "Ksar Hadada", locationName: "Ksar Hadada", coordinates: [33.1083, 10.3356], illustrativeTime: "~14:30", durationMinutes: 60, imageId: "ksar-hadada", summary: "Vaulted ghorfa granaries stacked around a courtyard." },
    { id: "cp-djb-tat-6", order: 6, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~18:30", durationMinutes: 0, imageId: "djerba-beach", summary: "The drive back to Djerba and your hotel." },
  ],
  faqs: [
    { question: "How is this different from the two-day South Tunisia trip?", answer: "This is one day with no night away. The two-day trip adds a night in the south, a sunset and Matmata on the second day." },
    { question: "Is lunch included?", answer: "The operator confirms the lunch arrangements when your request is accepted." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. In July and August the south is very hot and the operator may shorten the walks.",
  weatherDependency: { level: "low", note: "Short walks in villages; hot in summer." },
};

Object.assign(PL, {
  [tataouineDay.slug]: {
    title: "Tataouine i Chenini: dzień w berberyjskich wioskach z Dżerby",
    subtitle: "Cały dzień z Dżerby na berberyjskie południe: rzymska grobla, solnisko Chahbania, Tataouine, wioska Chenini na grzbiecie i spichlerz Ksar Hadada.",
    destinationRegion: "Tataouine, Chenini i Ksar Hadada",
    durationLabel: "Cały dzień",
    summary:
      "Przejedź rzymską groblą na kontynent, mijając solnisko Chahbania, i spędź dzień wśród berberyjskich wiosek południa: Tataouine, Chenini na grzbiecie i sklepiony spichlerz Ksar Hadada. Odbiór z hotelu i powrót na Dżerbie.",
    editorialDescription:
      "Dzień zaczyna się na starej grobli, która od czasów rzymskich łączy Dżerbę z kontynentem. Droga prowadzi dalej obok solniska Chahbania do Tataouine, miasta targowego berberyjskiego południa.\n\nNa okolicznych wzgórzach wioski budowano na grzbietach dla obrony, a zboże trzymano w sklepionych spichlerzach zwanych ghorfami. Chenini, wciąż zamieszkane, wspina się po grzbiecie nad starym meczetem, a Ksar Hadada to jeden z najbardziej znanych spichlerzy regionu. Wieczorem wracasz na Dżerbę.",
    highlights: [
      "Rzymska grobla i solnisko Chahbania",
      "Chenini, berberyjska wioska na grzbiecie",
      "Sklepiony spichlerz Ksar Hadada i miasto Tataouine",
      "Odbiór z hotelu i powrót na Dżerbie",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Przewodnik i transport przez cały dzień"],
    excluded: [PL_ENTRY, "Lunch i napoje, chyba że organizator potwierdzi je w cenie", "Wydatki osobiste"],
    goodToKnow: [
      "To cały dzień z długimi przejazdami. Organizator potwierdza godzinę odbioru z Twojego hotelu po przyjęciu zapytania.",
      "Kolejność miejsc może się zmienić w dniu wycieczki.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. W lipcu i sierpniu na południu jest bardzo gorąco i organizator może skrócić spacery.",
    weatherDependency: { note: "Krótkie spacery po wioskach; latem gorąco." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-tat-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Przewodnik odbiera Cię z hotelu." },
      "cp-djb-tat-2": { title: "Rzymska grobla i solnisko Chahbania", locationName: "Grobla El Kantara", summary: "Grobla na kontynent, potem droga obok solniska." },
      "cp-djb-tat-3": { title: "Chenini", locationName: "Chenini", summary: "Berberyjska wioska wspinająca się po grzbiecie nad starym meczetem." },
      "cp-djb-tat-4": { title: "Tataouine", locationName: "Tataouine", summary: "Miasto targowe południa, z przerwą w środku dnia." },
      "cp-djb-tat-5": { title: "Ksar Hadada", locationName: "Ksar Hadada", summary: "Sklepione spichlerze ghorfa wokół dziedzińca." },
      "cp-djb-tat-6": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Droga powrotna na Dżerbę i do hotelu." },
    },
    faqs: [
      { question: "Czym różni się od dwudniowej wycieczki na południe?", answer: "To jeden dzień bez noclegu. Wycieczka dwudniowa dodaje noc na południu, zachód słońca i Matmatę drugiego dnia." },
      { question: "Czy lunch jest w cenie?", answer: "Organizator potwierdza organizację lunchu po przyjęciu zapytania." },
    ],
    departureOptions: plOption("djb-tataouine-grp", {
      title: "Dzień standardowy",
      description: "Wspólny dzień z przewodnikiem, z odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany minibus lub terenówka 4x4",
    }),
  },
});

const douzJeepDay = {
  id: "tour-djerba-douz-matmata-toujane-jeep-day",
  slug: "djerba-douz-matmata-toujane-jeep-day",
  title: "Douz, Matmata & Toujane: Sahara Gateway 4x4 Day from Djerba",
  subtitle: "A full-day 4x4 journey west from Djerba through Tamazret to the desert town of Douz, the underground homes of Matmata and the mountain village of Toujane.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Douz, Matmata & Toujane",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "18:30",
      durationHours: 11.5,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-douz-jeep-grp",
          tourType: "group",
          title: "Standard 4x4 day",
          description: "A full-day shared 4x4 trip with a driver-guide, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-douz-jeep-grp", { max: 12 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 11h 30m",
  durationHours: 11.5,
  tourTypes: ["group"],
  summary:
    "Leave Djerba by 4x4 for the western edge of the Sahara: pause in mountain-top Tamazret, stand among the golden dunes of Douz, step inside Matmata's sunken Berber courtyards and cross the Dahar ridges via Toujane.",
  editorialDescription:
    "This full-day 4x4 route heads west from Djerba towards the palm groves and pale sand dunes of Douz, long known as the gateway to the Grand Erg Oriental. Along the way the road climbs through the Dahar hills to Tamazret for a coffee stop overlooking stone terraces.\n\nIn Douz there is time to walk the market and see the open dune edge before turning back through Matmata, where families carved cool courtyards and side rooms straight into the compacted earth, including the courtyard of Hotel Sidi Driss. The return climb pauses above Toujane, an ochre Berber village tucked between two mountain slopes.",
  highlights: [
    "Scenic mountain coffee break in the Berber village of Tamazret",
    "Douz, the desert oasis town at the edge of the Sahara dunes",
    "Matmata's underground troglodyte dwellings and film-set courtyard",
    "Panoramic viewpoint over the stone village of Toujane",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned 4x4 transport with driver-guide", "Guided visits in Matmata, Tamazret and Toujane"],
  excluded: ["Lunch and drinks, unless confirmed in your booking option", "Optional desert activities in Douz", "Personal expenses and tips"],
  goodToKnow: [
    "Expect a full day on desert and mountain roads. Your exact hotel pickup time is confirmed when your request is accepted.",
    "Bring sun protection, water and comfortable closed shoes for sandy ground.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("douz-desert-dunes", true), reuse("matmata-troglodyte-pit"), reuse("toujane-village"), reuse("douz-desert-gateway")],
  checkpoints: [
    { id: "cp-djb-douz-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Morning collection from your Djerba hotel by 4x4." },
    { id: "cp-djb-douz-2", order: 2, day: 1, type: "attraction", title: "Tamazret mountain stop", locationName: "Tamazret", coordinates: [33.5386, 9.8644], illustrativeTime: "~09:30", durationMinutes: 30, imageId: "toujane-village", summary: "Short refreshment break in a ridge-top Berber village." },
    { id: "cp-djb-douz-3", order: 3, day: 1, type: "attraction", title: "Douz and the dune edge", locationName: "Douz", coordinates: [33.4663, 9.0203], illustrativeTime: "~11:00", durationMinutes: 120, imageId: "douz-desert-dunes", summary: "Explore the Sahara gateway town and walk out onto the golden dunes." },
    { id: "cp-djb-douz-4", order: 4, day: 1, type: "attraction", title: "Matmata troglodyte homes", locationName: "Matmata", coordinates: [33.5444, 9.9719], illustrativeTime: "~14:30", durationMinutes: 90, imageId: "matmata-troglodyte-pit", summary: "Visit sunken Berber courtyards and the famous film-set hotel." },
    { id: "cp-djb-douz-5", order: 5, day: 1, type: "attraction", title: "Toujane panoramic stop", locationName: "Toujane", coordinates: [33.4636, 10.1353], illustrativeTime: "~16:15", durationMinutes: 30, imageId: "toujane-village", summary: "Photo stop overlooking the ochre Berber village between twin peaks." },
    { id: "cp-djb-douz-6", order: 6, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~18:30", durationMinutes: 0, imageId: "djerba-beach", summary: "Evening return across the mainland back to Djerba." },
  ],
  faqs: [
    { question: "How does this differ from the Ksar Ghilane day trip?", answer: "This route heads west to Douz, Tamazret, Matmata and Toujane rather than south to the Ksar Ghilane hot spring." },
    { question: "Can I add a camel ride in Douz?", answer: "Yes, optional dune activities can be arranged locally in Douz for an extra fee paid on the spot." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs all year on request. Spring, autumn and winter bring the mildest temperatures in Douz.",
  weatherDependency: { level: "low", note: "Open dunes can be windy; hot in July and August." },
};

const matmataBerberDay = {
  id: "tour-djerba-matmata-toujane-berber-day",
  slug: "djerba-matmata-toujane-berber-day",
  title: "Matmata, Toujane & Berber Mountain Heritage Day",
  subtitle: "An eight-hour cultural day from Djerba into the Dahar hills: underground homes in Matmata, iconic desert film locations and the terraced village of Toujane.",
  category: "cultural-historical",
  secondaryCategories: ["sahara-desert"],
  destinationRegion: "Matmata & Toujane",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "08:00",
      returnTime: "16:00",
      durationHours: 8,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-matmata-berber-grp",
          tourType: "group",
          title: "Standard cultural day",
          description: "A shorter eight-hour mainland outing with a guide, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned minibus or 4x4",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-matmata-berber-grp", { max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 8h",
  durationHours: 8,
  tourTypes: ["group"],
  summary:
    "A focused eight-hour trip into the Berber mountains of southern Tunisia without the longest desert drives: visit Matmata's sunken troglodyte homes, Hotel Sidi Driss and the hillside stone village of Toujane.",
  editorialDescription:
    "Designed for travellers who want the Berber mountain architecture and film history of the mainland while returning to Djerba by late afternoon. Leaving the island across the mainland plain, the road climbs into the rocky Dahar range.\n\nIn Matmata you step down into traditional underground homes carved into soft sandstone to stay cool through desert summers, followed by a stop at Hotel Sidi Driss, known worldwide as the interior of the Lars Homestead. The route continues along winding mountain roads to Toujane, celebrated for its ochre stonework, mountain honey and handwoven carpets.",
  highlights: [
    "Underground Berber troglodyte dwellings in Matmata",
    "Hotel Sidi Driss, the famous desert film-set courtyard",
    "The mountain-slope village of Toujane in the Dahar range",
    "Shorter eight-hour pace with late-afternoon return to Djerba",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned transport and local guide", "Guided stops in Matmata and Toujane"],
  excluded: ["Lunch and drinks, unless confirmed as included", "Optional museum entries", "Personal expenses and tips"],
  goodToKnow: [
    "A gentler alternative to 12-hour deep-Sahara drives, returning to Djerba in the late afternoon.",
    "The order of stops may vary on the day depending on road conditions.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("matmata-berber-interior", true), reuse("toujane-village"), reuse("matmata-troglodyte-pit"), IMG.door()],
  checkpoints: [
    { id: "cp-djb-mat-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "08:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Morning collection from your Djerba hotel." },
    { id: "cp-djb-mat-2", order: 2, day: 1, type: "attraction", title: "Matmata troglodyte dwellings", locationName: "Matmata", coordinates: [33.5444, 9.9719], illustrativeTime: "~10:30", durationMinutes: 90, imageId: "matmata-berber-interior", summary: "Explore sunken family courtyards and learn how underground homes regulate desert heat." },
    { id: "cp-djb-mat-3", order: 3, day: 1, type: "attraction", title: "Hotel Sidi Driss", locationName: "Matmata", coordinates: [33.5425, 9.9672], illustrativeTime: "~12:00", durationMinutes: 60, imageId: "matmata-troglodyte-pit", summary: "Step into the subterranean courtyard used as a classic sci-fi film set, with time for lunch nearby." },
    { id: "cp-djb-mat-4", order: 4, day: 1, type: "attraction", title: "Toujane Berber village", locationName: "Toujane", coordinates: [33.4636, 10.1353], illustrativeTime: "~13:30", durationMinutes: 60, imageId: "toujane-village", summary: "Walk viewpoints above the ochre mountain village known for woven rugs and thyme honey." },
    { id: "cp-djb-mat-5", order: 5, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~16:00", durationMinutes: 0, imageId: "djerba-beach", summary: "Return drive to Djerba in the late afternoon." },
  ],
  faqs: [
    { question: "Is this tour suitable if I want a shorter day than Ksar Ghilane?", answer: "Yes. At around eight hours it focuses on Matmata and Toujane without the extra hours out to the deep sand dunes." },
    { question: "Are the underground homes difficult to walk through?", answer: "Most rooms are reached via short sloping passages or a few steps, suitable for most travellers with comfortable footwear." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Available all year on request. Underground homes remain naturally cool even in summer.",
  weatherDependency: { level: "low", note: "Mostly village stops and scenic mountain roads." },
};

const houmtSoukNightWalk = {
  id: "tour-djerba-houmt-souk-night-walk-street-food",
  slug: "djerba-houmt-souk-night-walk-street-food",
  title: "Houmt Souk Evening Walk: Sunset, Souks & Street Food",
  subtitle: "A four-hour evening stroll through Djerba's capital: whitewashed alleys, covered markets, a rooftop sunset over mint tea and freshly made Tunisian street food.",
  category: "cultural-historical",
  secondaryCategories: ["family"],
  destinationRegion: "Houmt Souk, Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "18:00",
      returnTime: "22:00",
      durationHours: 4,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-night-walk-grp",
          tourType: "group",
          title: "Evening walk",
          description: "A relaxed four-hour guided evening tour in Houmt Souk with hotel transfers on Djerba.",
          vehicleLabel: "Air-conditioned transfer + walking tour",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-night-walk-grp", { max: 14 }),
        },
      ],
    }),
  ],
  durationLabel: "Evening · about 4h",
  durationHours: 4,
  tourTypes: ["group"],
  summary:
    "Discover Houmt Souk as the daytime heat fades: wander its lively squares and covered souks, watch sunset from a rooftop terrace with hot mint tea, taste classic Tunisian street food and end in a historic local cafe.",
  editorialDescription:
    "Houmt Souk changes character after sunset, when families gather in the squares, spice and textile stalls light up and street kitchens fry crisp pastries to order. Collected from your Djerba hotel in the early evening, you walk the old town with a local guide.\n\nThe route passes St. Joseph's Church and the covered artisanal souks before climbing to a rooftop terrace for panoramic views and traditional mint green tea as the sky turns gold. Along the lanes you sample classic Tunisian street bites—such as fricasse, flaky melawi flatbread and crisp brik—before a relaxed finish at a well-known local cafe.",
  highlights: [
    "Guided evening walk through Houmt Souk's old town and covered souks",
    "Rooftop sunset terrace with traditional Tunisian mint tea",
    "Street-food tasting featuring fricasse, melawi and crisp brik",
    "Whitewashed alleys, painted doors and a classic local cafe atmosphere",
  ],
  included: ["Hotel pickup and return on Djerba", "Local guide for the evening walk", "Rooftop mint tea and street-food tastings as confirmed in the programme"],
  excluded: ["Extra drinks at the final cafe stop", "Personal shopping and souvenirs", "Tips"],
  goodToKnow: [
    "Start time adjusts slightly with the season so the rooftop stop matches sunset.",
    "Wear comfortable walking shoes for stone-paved lanes and souks.",
    "Let the operator know in advance about any dietary requirements.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("activity-tunisian-mint-tea", true), IMG.windows(), IMG.door(), reuse("zriba-evening-lane")],
  checkpoints: [
    { id: "cp-djb-nw-1", order: 1, day: 1, type: "departure", title: "Evening hotel pickup", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "18:00", durationMinutes: 25, imageId: "djerba-blue-door", summary: "Transfer from your Djerba hotel into Houmt Souk." },
    { id: "cp-djb-nw-2", order: 2, day: 1, type: "attraction", title: "Old town & covered souks", locationName: "Houmt Souk", coordinates: HOUMT_SOUK, illustrativeTime: "~18:30", durationMinutes: 60, imageId: "djerba-blue-windows", summary: "Walk past St. Joseph's Church and browse the illuminated handicraft alleys." },
    { id: "cp-djb-nw-3", order: 3, day: 1, type: "attraction", title: "Rooftop sunset & mint tea", locationName: "Houmt Souk Medina", coordinates: [33.8768, 10.8582], illustrativeTime: "~19:30", durationMinutes: 45, imageId: "activity-tunisian-mint-tea", summary: "Watch sunset over the whitewashed rooftops with hot mint green tea." },
    { id: "cp-djb-nw-4", order: 4, day: 1, type: "attraction", title: "Street-food tasting & cafe stop", locationName: "Houmt Souk", coordinates: [33.8749, 10.8569], illustrativeTime: "~20:20", durationMinutes: 70, imageId: "zriba-evening-lane", summary: "Taste fricasse, melawi and brik before relaxing in a traditional local cafe." },
    { id: "cp-djb-nw-5", order: 5, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~22:00", durationMinutes: 0, imageId: "djerba-dome-shrine", summary: "Evening drop-off back at your hotel on Djerba." },
  ],
  faqs: [
    { question: "Does this replace dinner?", answer: "The street-food tastings are generous for most guests, though you can also order extra snacks or drinks during the evening." },
    { question: "Is it suitable for children?", answer: "Yes. The pace is easy on flat town streets with regular stops." },
  ],
  recommendedSeasons: ["spring", "summer", "peak-summer", "autumn", "winter"],
  seasonalNote: "Runs year-round; especially pleasant on warm summer evenings.",
  weatherDependency: { level: "low", note: "Light evening walk; bring a light layer in winter." },
};

const guellalaPotterySunset = {
  id: "tour-djerba-guellala-pottery-museum-sunset",
  slug: "djerba-guellala-pottery-museum-sunset",
  title: "Guellala Pottery Workshop, Museum & Berber Sunset",
  subtitle: "A four-hour afternoon immersion on southern Djerba: shape clay with a master potter in Guellala, explore the heritage museum and end with a coastal sunset.",
  category: "cultural-historical",
  secondaryCategories: ["family"],
  destinationRegion: "Guellala, Djerba",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "14:30",
      returnTime: "18:30",
      durationHours: 4,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-pottery-sunset-grp",
          tourType: "group",
          title: "Afternoon craft & sunset",
          description: "A four-hour guided cultural session in Guellala with hotel transfers on Djerba.",
          vehicleLabel: "Air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-pottery-sunset-grp", { max: 14 }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · about 4h",
  durationHours: 4,
  tourTypes: ["group"],
  summary:
    "Spend an unhurried afternoon in Guellala, Djerba's ancient pottery village: try the traditional foot-powered wheel with a master artisan, visit the Guellala Heritage Museum and watch sunset along the southern coast.",
  editorialDescription:
    "For more than two millennia the clay hills around Guellala have supplied potters across southern Tunisia. Collected from your hotel in the afternoon, you visit an authentic workshop where a local master demonstrates traditional throwing on a foot-operated wheel and guides you as you shape your own small clay piece.\n\nNext you climb to the Guellala Ethnographic Museum, perched on the island's highest ridge, where detailed rooms illustrate Djerbian wedding customs, olive pressing, weaving and daily life. The afternoon closes along the quiet southern coast as the sun drops over the Mediterranean.",
  highlights: [
    "Hands-on clay pottery session with a master artisan in Guellala",
    "Visit to the Guellala Ethnographic Museum of Djerbian heritage",
    "Coastal sunset stop on southern Djerba",
    "Short four-hour afternoon schedule with hotel transfers",
  ],
  included: ["Hotel pickup and return on Djerba", "Guided visit and hands-on pottery introduction", "Visit to the Guellala Museum and sunset stop"],
  excluded: ["Museum entry ticket if not bundled in your option", "Drinks and personal expenses", "Tips"],
  goodToKnow: [
    "Afternoon departure shifts slightly through the year to align with sunset.",
    "Wear casual clothes you do not mind getting a little clay dust on during the workshop.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("nabeul-potter", true), reuse("nabeul-ceramic-painter"), IMG.dome(), reuse("korbous-coast-sunset")],
  checkpoints: [
    { id: "cp-djb-pot-1", order: 1, day: 1, type: "departure", title: "Afternoon hotel pickup", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "14:30", durationMinutes: 30, imageId: "djerba-dome-shrine", summary: "Transfer south across the island to Guellala." },
    { id: "cp-djb-pot-2", order: 2, day: 1, type: "attraction", title: "Guellala pottery workshop", locationName: "Guellala", coordinates: [33.7261, 10.8639], illustrativeTime: "~15:10", durationMinutes: 75, imageId: "nabeul-potter", summary: "Watch a master potter work and try shaping clay on a traditional wheel." },
    { id: "cp-djb-pot-3", order: 3, day: 1, type: "attraction", title: "Guellala Heritage Museum", locationName: "Guellala Museum", coordinates: [33.7294, 10.8669], illustrativeTime: "~16:30", durationMinutes: 60, imageId: "nabeul-ceramic-painter", summary: "Explore exhibits on traditional Djerbian weddings, crafts and island customs." },
    { id: "cp-djb-pot-4", order: 4, day: 1, type: "attraction", title: "Southern coast sunset", locationName: "Sidi Yati / Guellala coast", coordinates: [33.7192, 10.8442], illustrativeTime: "~17:40", durationMinutes: 35, imageId: "korbous-coast-sunset", summary: "Unwind along the quiet southern shoreline as the sun sets." },
    { id: "cp-djb-pot-5", order: 5, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~18:30", durationMinutes: 0, imageId: "djerba-beach", summary: "Return transfer back to your Djerba hotel." },
  ],
  faqs: [
    { question: "Do I need prior pottery experience?", answer: "No. The artisan guides beginners step by step on the wheel." },
    { question: "How is this different from the Djerba Hidden Gems half-day tour?", answer: "Hidden Gems covers five stops around the island in the morning, while this afternoon outing slows down for a hands-on Guellala pottery workshop, the museum and sunset." },
  ],
  recommendedSeasons: ["spring", "summer", "peak-summer", "autumn", "winter"],
  seasonalNote: "Runs year-round; departure time adapts to seasonal sunset.",
  weatherDependency: { level: "low", note: "Workshop and museum are indoors; coastal sunset is open-air." },
};

const lacSaleDouiretDay = {
  id: "tour-djerba-lac-sale-douiret-berber-day",
  slug: "djerba-lac-sale-douiret-berber-day",
  title: "Salt Lake & Douiret: Berber Heritage Day from Djerba",
  subtitle: "A nine-hour nature and culture outing from Djerba across the southern salt flats to the cliffside Berber village and ancient granary of Douiret.",
  category: "cultural-historical",
  secondaryCategories: ["sahara-desert"],
  destinationRegion: "Salt Lake & Douiret, Tataouine",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:30",
      returnTime: "16:30",
      durationHours: 9,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-douiret-day-grp",
          tourType: "group",
          title: "Standard day",
          description: "A nine-hour guided nature and Berber heritage excursion with hotel transfers on Djerba.",
          vehicleLabel: "Air-conditioned minibus or 4x4",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-douiret-day-grp", { max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 9h",
  durationHours: 9,
  tourTypes: ["group"],
  summary:
    "Step off the busiest southern routes on a nine-hour trip from Djerba: stop by the shimmering southern salt flats for wide-horizon views and explore Douiret, a dramatic abandoned Berber cliff village and ksar.",
  editorialDescription:
    "Leaving Djerba over the El Kantara Roman causeway, this full-day excursion pairs wide desert-basin scenery with one of the quietest historic villages in the Tataouine hills. Your first major pause overlooks the southern salt lake (Lac Sale), where mineral crusts shift colour with the morning light.\n\nFrom there the road climbs to Douiret, a terraced Berber settlement carved horizontally into a steep ochre ridge beneath a ruined citadel. Walking the upper path with a local guide reveals whitewashed troglodyte doorways, an old underground olive press and a sweeping panorama across the rocky valleys.",
  highlights: [
    "Scenic photo stop at the southern Salt Lake (Lac Sale)",
    "Guided walk through the historic cliffside Berber village of Douiret",
    "Traditional stone granaries and quiet Dahar valley views",
    "Off-the-beaten-path alternative to busier southern stops",
  ],
  included: ["Hotel pickup and return on Djerba", "Round-trip air-conditioned transport", "Multilingual guide and scenic photo stops"],
  excluded: ["Lunch and drinks, unless confirmed in your option", "Optional local site entries", "Personal expenses and tips"],
  goodToKnow: [
    "Paths in Douiret are rocky and uneven in places; wear sturdy walking shoes.",
    "Bring water, a hat and sun protection, especially from May to September.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "moderate",
  familyFriendly: true,
  images: [reuse("douiret-village", true), reuse("chott-el-jerid-salt-lake"), reuse("tataouine-ksar-ouled-soltane"), IMG.door()],
  checkpoints: [
    { id: "cp-djb-douir-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:30", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Morning collection from your Djerba hotel." },
    { id: "cp-djb-douir-2", order: 2, day: 1, type: "attraction", title: "Salt Lake photo stop", locationName: "Sebkhet el Melah / Chahbania", coordinates: [33.3681, 10.9022], illustrativeTime: "~09:00", durationMinutes: 35, imageId: "chott-el-jerid-salt-lake", summary: "Stop along the shimmering salt flats for panoramic desert-basin views." },
    { id: "cp-djb-douir-3", order: 3, day: 1, type: "attraction", title: "Douiret Berber cliff village", locationName: "Douiret", coordinates: [32.8689, 10.2886], illustrativeTime: "~11:00", durationMinutes: 150, imageId: "douiret-village", summary: "Guided walk through the terraced stone village, troglodyte doorways and hilltop ksar." },
    { id: "cp-djb-douir-4", order: 4, day: 1, type: "attraction", title: "Midday break in the Tataouine hills", locationName: "Douiret / Tataouine", coordinates: [32.9297, 10.4518], illustrativeTime: "~13:30", durationMinutes: 75, imageId: "tataouine-ksar-ouled-soltane", summary: "Relaxed midday pause before the drive back towards the coast." },
    { id: "cp-djb-douir-5", order: 5, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~16:30", durationMinutes: 0, imageId: "djerba-beach", summary: "Afternoon return over the Roman causeway to your Djerba hotel." },
  ],
  faqs: [
    { question: "How is Douiret different from Chenini?", answer: "Both are cliffside Berber villages in the Tataouine hills, but Douiret is quieter and largely uninhabited in its upper rock terraces, giving a more secluded walk." },
    { question: "Is lunch included?", answer: "The operator confirms lunch arrangements when your request is accepted." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round on request; mildest walking conditions are October to May.",
  weatherDependency: { level: "low", note: "Exposed hillside paths; hot in peak summer." },
};

const saharaCampOvernight = {
  id: "tour-djerba-sahara-camp-overnight-4x4",
  slug: "djerba-sahara-camp-overnight-4x4",
  title: "2-Day Sahara Desert 4x4 & Overnight Tent Camp from Djerba",
  subtitle: "Two days by 4x4 from Djerba to Ksar Ghilane: Medenine ghorfas, Toujane, Matmata, a night in a Sahara desert tent camp under the stars and Chenini on day two.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Matmata, Ksar Ghilane & Chenini",
  ...COMMON,
  durationDays: 2,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "16:30",
      durationHours: 33.5,
      durationDays: 2,
      overnight: true,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-camp-2day-grp",
          tourType: "group",
          title: "Small-group 4x4 & desert camp",
          description: "A two-day, one-night 4x4 Sahara adventure with overnight tent camp, collected from your Djerba hotel.",
          vehicleLabel: "Air-conditioned 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-camp-2day-grp", { max: 12 }),
        },
        {
          id: "djb-camp-2day-priv",
          tourType: "private",
          title: "VIP 4x4 & desert camp",
          description: "A dedicated 4x4 and guide for your party only, with overnight stay in a Sahara tent camp.",
          vehicleLabel: "Dedicated 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-camp-2day-priv", { min: 1, max: 6 }),
        },
      ],
    }),
  ],
  durationLabel: "2 Days · 1 Night",
  durationHours: 33.5,
  tourTypes: ["group", "private"],
  summary:
    "Spend a night under the Sahara stars on a two-day 4x4 expedition from Djerba: pass Medenine, Toujane and Matmata on day one, swim in Ksar Ghilane's hot spring, watch sunset and sunrise over the dunes and visit Chenini on day two.",
  editorialDescription:
    "Crossing the Roman causeway by 4x4, day one traces the classic Berber route through Medenine's vaulted ghorfas, mountain-perched Toujane and the underground dwellings of Matmata before turning onto desert tracks towards Ksar Ghilane.\n\nAt the palm oasis you have time to bathe in the warm natural spring before heading into the dunes for sunset, sand-baked mella bread, a traditional dinner and a quiet night in a desert tent camp. Day two begins with sunrise over the erg, breakfast at camp and a guided walk through the hilltop village of Chenini before returning across the salt flats to Djerba.",
  highlights: [
    "4x4 desert journey via Medenine ghorfas, Toujane and Matmata",
    "Natural thermal hot spring at Ksar Ghilane oasis",
    "Sahara sunset, traditional sand-baked bread and overnight tent camp",
    "Sunrise over the dunes and guided visit to hilltop Chenini on day two",
  ],
  included: ["Hotel pickup and return on Djerba", "Two days of 4x4 transport with driver-guide", "One night in a Sahara desert tent camp with dinner and breakfast as confirmed"],
  excluded: ["Drinks and midday lunches unless confirmed as included", "Optional dune activities at Ksar Ghilane", "Personal expenses and tips"],
  goodToKnow: [
    "Pack a warm layer for desert evenings and early mornings, especially between November and March.",
    "Bring swimwear and a towel for the Ksar Ghilane hot spring.",
    "Camp tent category and meal inclusions are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("activity-desert-camp-stars", true), reuse("ksar-ghilane-oasis"), reuse("chenini-village"), reuse("matmata-troglodyte-pit")],
  checkpoints: [
    { id: "cp-djb-camp-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Early departure from your Djerba hotel by 4x4." },
    { id: "cp-djb-camp-2", order: 2, day: 1, type: "attraction", title: "Toujane & Matmata", locationName: "Matmata", coordinates: [33.5444, 9.9719], illustrativeTime: "~10:30", durationMinutes: 120, imageId: "matmata-troglodyte-pit", summary: "Mountain views at Toujane and a guided visit to Matmata's underground Berber homes." },
    { id: "cp-djb-camp-3", order: 3, day: 1, type: "attraction", title: "Ksar Ghilane oasis & desert camp", locationName: "Ksar Ghilane", coordinates: [32.9875, 9.6358], illustrativeTime: "~15:00", durationMinutes: 960, imageId: "activity-desert-camp-stars", summary: "Hot-spring swim, dune sunset, traditional dinner and overnight stay in a Sahara tent camp." },
    { id: "cp-djb-camp-4", order: 4, day: 2, type: "attraction", title: "Chenini ridge village", locationName: "Chenini", coordinates: [32.9113, 10.2622], illustrativeTime: "~10:30", durationMinutes: 90, imageId: "chenini-village", summary: "After Sahara sunrise and breakfast, explore the ancient cliffside village of Chenini." },
    { id: "cp-djb-camp-5", order: 5, day: 2, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~16:30", durationMinutes: 0, imageId: "djerba-beach", summary: "Afternoon return via the Chahbania salt flat and Roman causeway to Djerba." },
  ],
  faqs: [
    { question: "How is this different from the South Tunisia Berber cave two-day tour?", answer: "This trip focuses on a classic Sahara tent camp experience with sunset and sunrise in the dunes of Ksar Ghilane, rather than a cave-dwelling stay." },
    { question: "What should I pack for one night in the desert?", answer: "A small overnight bag with swimwear for the hot spring, comfortable shoes and a warm jacket for the desert night." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round on request; nights are crisp in winter and warm in summer.",
  weatherDependency: { level: "moderate", note: "Desert winds or rain can adjust off-road tracks." },
};

const ksarGhilaneSunset4x4 = {
  id: "tour-djerba-ksar-ghilane-sunset-4x4",
  slug: "djerba-ksar-ghilane-sunset-4x4",
  title: "Sunset, Matmata, Tataouine & Star Wars by 4x4",
  subtitle: "A ten-hour 4x4 desert route from Djerba combining Ksar Hadada, Matmata's underground film sets and a golden Sahara sunset before returning in the evening.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Tataouine, Matmata & Sahara Dunes",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "09:30",
      returnTime: "19:30",
      durationHours: 10,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-sunset-4x4-grp",
          tourType: "group",
          title: "Sunset 4x4 day",
          description: "A ten-hour 4x4 excursion timed for sunset over the dunes, with hotel pickup on Djerba.",
          vehicleLabel: "Air-conditioned 4x4 vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-sunset-4x4-grp", { max: 12 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 10h",
  durationHours: 10,
  tourTypes: ["group"],
  summary:
    "Pair southern Tunisia's famous desert film locations with golden-hour sand dunes in a single ten-hour 4x4 trip from Djerba: visit Ksar Hadada, Matmata's troglodyte homes and stay out for sunset over the Sahara.",
  editorialDescription:
    "Timed to catch the late-afternoon light rather than rushing back before dusk, this ten-hour 4x4 journey leaves Djerba across the Roman causeway towards the Tataouine and Matmata hills. You explore the vaulted courtyards of Ksar Hadada and the subterranean Berber dwellings of Matmata, including the well-known courtyard of Hotel Sidi Driss.\n\nIn the late afternoon the 4x4 heads out to the open sand dunes on the edge of the erg so you can watch the sun sink across the Sahara horizon before a comfortable evening drive back to your Djerba hotel.",
  highlights: [
    "Ksar Hadada's vaulted granary courtyards and film history",
    "Matmata underground Berber homes and Hotel Sidi Driss",
    "Timed for golden-hour sunset over the Sahara sand dunes",
    "Ten-hour 4x4 loop with hotel pickup and evening return on Djerba",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned 4x4 transport with driver-guide", "Guided visits to Ksar Hadada, Matmata and the sunset dunes"],
  excluded: ["Lunch, dinner and drinks unless confirmed in your option", "Optional dune activities", "Personal expenses and tips"],
  goodToKnow: [
    "Departure and return times shift with seasonal sunset hours.",
    "Bring a light jacket for the evening drop in desert temperature after sunset.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("ksar-ghilane-fort", true), reuse("ksar-hadada"), reuse("matmata-troglodyte-pit"), reuse("douz-desert-dunes")],
  checkpoints: [
    { id: "cp-djb-sun-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "09:30", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Mid-morning pickup from your Djerba hotel by 4x4." },
    { id: "cp-djb-sun-2", order: 2, day: 1, type: "attraction", title: "Ksar Hadada", locationName: "Ksar Hadada", coordinates: [33.1083, 10.3356], illustrativeTime: "~11:45", durationMinutes: 60, imageId: "ksar-hadada", summary: "Explore the vaulted Berber granary courtyard used as a desert film location." },
    { id: "cp-djb-sun-3", order: 3, day: 1, type: "attraction", title: "Matmata troglodyte homes", locationName: "Matmata", coordinates: [33.5444, 9.9719], illustrativeTime: "~14:00", durationMinutes: 90, imageId: "matmata-troglodyte-pit", summary: "Visit sunken Berber dwellings and Hotel Sidi Driss." },
    { id: "cp-djb-sun-4", order: 4, day: 1, type: "attraction", title: "Sahara dune sunset", locationName: "Ksar Ghilane dunes", coordinates: [32.9875, 9.6358], illustrativeTime: "~17:00", durationMinutes: 75, imageId: "ksar-ghilane-fort", summary: "Watch golden-hour sunset across the open Sahara dunes." },
    { id: "cp-djb-sun-5", order: 5, day: 1, type: "return", title: "Evening return to your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~19:30", durationMinutes: 0, imageId: "djerba-beach", summary: "Evening drive back to Djerba and hotel drop-off." },
  ],
  faqs: [
    { question: "How is this different from the morning Ksar Ghilane 4x4 day?", answer: "It starts later and is timed specifically to finish with sunset over the Sahara dunes before returning in the evening." },
    { question: "Is an overnight stay included?", answer: "No. You return to your Djerba hotel the same evening after sunset." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round on request; timing adapts to the seasonal sunset.",
  weatherDependency: { level: "low", note: "Clear skies give the best sunset views; windy days can bring sand haze." },
};

Object.assign(PL, {
  [douzJeepDay.slug]: {
    title: "Douz, Matmata i Toujane: całodniowa wyprawa 4x4 do bram Sahary z Dżerby",
    subtitle: "Całodniowa trasa 4x4 na zachód od Dżerby przez Tamazret do pustynnego Douz, podziemnych domów w Matmacie i górskiej wioski Toujane.",
    destinationRegion: "Douz, Matmata i Toujane",
    durationLabel: "Cały dzień · ok. 11 godz. 30 min",
    summary:
      "Wyrusz z Dżerby samochodem 4x4 na zachodni skraj Sahary: zatrzymaj się w górskim Tamazret, stań wśród złotych wydm Douz, zajrzyj do podziemnych dziedzińców Matmaty i wróć przez pasmo Dahar i Toujane.",
    editorialDescription:
      "Ta całodniowa trasa 4x4 prowadzi na zachód od Dżerby ku gajom palmowym i jasnym wydmom Douz, od lat nazywanego bramą Wielkiego Ergu Wschodniego. Po drodze szosa wspina się przez wzgórza Dahar do Tamazret na przerwę na kawę z widokiem na kamienne tarasy.\n\nW Douz jest czas na spacer po targu i skraju wydm przed powrotem przez Matmatę, gdzie rodziny wykuły chłodne dziedzińce i izby w zbitej ziemi, w tym dziedziniec hotelu Sidi Driss. Droga powrotna zatrzymuje się nad Toujane, ochrową wioską berberyjską ukrytą między dwoma szczytami.",
    highlights: [
      "Widokowa przerwa na kawę w górskiej wiosce Tamazret",
      "Douz, pustynna oaza u bram wydm Sahary",
      "Podziemne domy troglodytów w Matmacie i filmowy dziedziniec",
      "Punkt widokowy nad kamienną wioską Toujane",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport 4x4 z kierowcą-przewodnikiem", "Zwiedzanie Matmaty, Tamazret i Toujane"],
    excluded: ["Lunch i napoje, chyba że potwierdzono je w wybranej opcji", "Opcjonalne atrakcje pustynne w Douz", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "To pełny dzień na pustynnych i górskich drogach. Dokładną godzinę odbioru organizator potwierdza po przyjęciu zapytania.",
      "Zabierz ochronę przed słońcem, wodę i wygodne zakryte buty na piasek.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie. Najłagodniejsze temperatury w Douz panują wiosną, jesienią i zimą.",
    weatherDependency: { note: "Na otwartych wydmach bywa wietrznie; w lipcu i sierpniu gorąco." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-douz-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny odbiór z hotelu na Dżerbie samochodem 4x4." },
      "cp-djb-douz-2": { title: "Przystanek górski Tamazret", locationName: "Tamazret", summary: "Krótka przerwa w berberyjskiej wiosce na grzbiecie." },
      "cp-djb-douz-3": { title: "Douz i skraj wydm", locationName: "Douz", summary: "Odkryj miasto u bram Sahary i przespaceruj się po złotych wydmach." },
      "cp-djb-douz-4": { title: "Domy troglodytów w Matmacie", locationName: "Matmata", summary: "Wizyta w podziemnych dziedzińcach i słynnym filmowym hotelu." },
      "cp-djb-douz-5": { title: "Panorama Toujane", locationName: "Toujane", summary: "Przystanek fotograficzny nad ochrową wioską między dwoma szczytami." },
      "cp-djb-douz-6": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wieczorny powrót z kontynentu na Dżerbę." },
    },
    faqs: [
      { question: "Czym różni się ta wycieczka od dnia w Ksar Ghilane?", answer: "Ta trasa kieruje się na zachód do Douz, Tamazret, Matmaty i Toujane zamiast na południe do gorących źródeł Ksar Ghilane." },
      { question: "Czy w Douz można dodać przejażdżkę na wielbłądzie?", answer: "Tak, opcjonalne atrakcje na wydmach można wykupić na miejscu w Douz." },
    ],
    departureOptions: plOption("djb-douz-jeep-grp", {
      title: "Standardowy dzień 4x4",
      description: "Całodniowy wspólny wyjazd 4x4 z kierowcą-przewodnikiem i odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany samochód 4x4",
    }),
  },
  [matmataBerberDay.slug]: {
    title: "Matmata, Toujane i dziedzictwo górskich Berberów",
    subtitle: "Ośmiogodzinna wycieczka kulturowa z Dżerby w góry Dahar: podziemne domy w Matmacie, słynne plenery filmowe i tarasowa wioska Toujane.",
    destinationRegion: "Matmata i Toujane",
    durationLabel: "Cały dzień · ok. 8 godz.",
    summary:
      "Skondensowana ośmiogodzinna wyprawa w berberyjskie góry południowej Tunezji bez najdłuższych przejazdów pustynnych: domy troglodytów w Matmacie, hotel Sidi Driss i kamienna wioska Toujane.",
    editorialDescription:
      "Stworzona dla osób, które chcą poznać górską architekturę berberyjską i historię filmową kontynentu, wracając na Dżerbę późnym popołudniem. Po zjeździe z wyspy droga wspina się w skaliste pasmo Dahar.\n\nW Matmacie zejdziesz do tradycyjnych podziemnych domów wykutych w miękkim piaskowcu, a potem odwiedzisz hotel Sidi Driss, znany na całym świecie jako wnętrze domu Larsów. Dalej kręta górska trasa prowadzi do Toujane, słynącego z ochrowych domów, górskiego miodu i tkanych dywanów.",
    highlights: [
      "Podziemne domy troglodytów w Matmacie",
      "Hotel Sidi Driss, słynny pustynny plener filmowy",
      "Górska wioska Toujane w paśmie Dahar",
      "Spokojniejsze ośmiogodzinne tempo z popołudniowym powrotem na Dżerbę",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport i lokalny przewodnik", "Zwiedzanie Matmaty i Toujane"],
    excluded: ["Lunch i napoje, chyba że potwierdzono je w cenie", "Opcjonalne bilety do muzeów", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Krótsza alternatywa wobec 12-godzinnych wypraw w głąb Sahary, z powrotem na Dżerbę późnym popołudniem.",
      "Kolejność przystanków może się zmienić w dniu wyjazdu.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Dostępna cały rok na zapytanie. Podziemne domy pozostają naturalnie chłodne nawet latem.",
    weatherDependency: { note: "Głównie postoje w wioskach i górskie drogi widokowe." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-mat-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny odbiór z hotelu na Dżerbie." },
      "cp-djb-mat-2": { title: "Domy troglodytów w Matmacie", locationName: "Matmata", summary: "Zwiedzanie podziemnych dziedzińców rodzinnych." },
      "cp-djb-mat-3": { title: "Hotel Sidi Driss", locationName: "Matmata", summary: "Podziemny dziedziniec znany z kultowych filmów science fiction i czas na lunch." },
      "cp-djb-mat-4": { title: "Berberyjska wioska Toujane", locationName: "Toujane", summary: "Punkty widokowe nad ochrową wioską słynącą z dywanów i miodu tymiankowego." },
      "cp-djb-mat-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Popołudniowy powrót na Dżerbę." },
    },
    faqs: [
      { question: "Czy to dobra opcja, jeśli chcę krótszego dnia niż Ksar Ghilane?", answer: "Tak. Około osiem godzin skupia się na Matmacie i Toujane bez wielogodzinnego dojazdu na głębokie wydmy." },
      { question: "Czy zwiedzanie podziemnych domów jest trudne?", answer: "Większość pomieszczeń jest dostępna przez krótkie przejścia lub kilka schodków w wygodnych butach." },
    ],
    departureOptions: plOption("djb-matmata-berber-grp", {
      title: "Standardowy dzień kulturowy",
      description: "Krótszy ośmiogodzinny wyjazd na kontynent z przewodnikiem i odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany minibus lub terenówka 4x4",
    }),
  },
  [houmtSoukNightWalk.slug]: {
    title: "Wieczorny spacer po Houmt Souk: zachód słońca, suki i street food",
    subtitle: "Czterogodzinny wieczorny spacer po stolicy Dżerby: bielone uliczki, kryte bazary, zachód słońca z tarasu przy miętowej herbacie i tunezyjski street food.",
    destinationRegion: "Houmt Souk, Dżerba",
    durationLabel: "Wieczór · ok. 4 godz.",
    summary:
      "Poznaj Houmt Souk, gdy opada dzienny upał: przejdź się po tętniących życiem placach i krytych sukach, obejrzyj zachód słońca z tarasu przy miętowej herbacie, spróbuj tunezyjskiego street foodu i zakończ wieczór w lokalnej kawiarni.",
    editorialDescription:
      "Houmt Souk zmienia oblicze po zmroku, gdy mieszkańcy gromadzą się na placach, rozświetlają się stoiska z przyprawami i tkaninami, a uliczne kuchnie smażą chrupiące przekąski. Po wczesnowieczornym odbiorze z hotelu przejdziesz stare miasto z lokalnym przewodnikiem.\n\nTrasa wiedzie obok kościoła św. Józefa i krytych suków rzemieślniczych na dachowy taras, skąd przy gorącej zielonej herbacie z miętą podziwiasz złoty zachód słońca. W uliczkach skosztujesz tunezyjskich klasyków — fricasse, warstwowego placka melawi i chrupiącego brika — przed spokojnym finałem w znanej lokalnej kawiarni.",
    highlights: [
      "Wieczorny spacer z przewodnikiem po starym mieście i krytych sukach Houmt Souk",
      "Zachód słońca z dachowego tarasu przy tradycyjnej miętowej herbacie",
      "Degustacja street foodu: fricasse, melawi i chrupiący brik",
      "Bielone uliczki, kolorowe drzwi i klimat tradycyjnej kawiarni",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Lokalny przewodnik podczas spaceru", "Herbata miętowa na tarasie i degustacje street foodu zgodnie z programem"],
    excluded: ["Dodatkowe napoje w kawiarni na zakończenie", "Zakupy osobiste i pamiątki", "Napiwki"],
    goodToKnow: [
      "Godzina wyjazdu lekko zmienia się sezonowo, aby dopasować taras do zachodu słońca.",
      "Załóż wygodne buty do spaceru po kamiennych uliczkach i sukach.",
      "Zgłoś wcześniej ewentualne wymagania dietetyczne.",
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się przez cały rok; szczególnie przyjemna w ciepłe letnie wieczory.",
    weatherDependency: { note: "Lekki wieczorny spacer; zimą przyda się lekka bluza." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-nw-1": { title: "Wieczorny odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer z hotelu na Dżerbie do Houmt Souk." },
      "cp-djb-nw-2": { title: "Stare miasto i kryte suki", locationName: "Houmt Souk", summary: "Spacer obok kościoła św. Józefa i rozświetlonych stoisk rzemieślniczych." },
      "cp-djb-nw-3": { title: "Zachód słońca na tarasie i herbata", locationName: "Medyna Houmt Souk", summary: "Zachód słońca nad bielonymi dachami przy gorącej herbacie z miętą." },
      "cp-djb-nw-4": { title: "Degustacja street foodu i kawiarnia", locationName: "Houmt Souk", summary: "Fricasse, melawi i brik, a potem chwila w tradycyjnej kawiarni." },
      "cp-djb-nw-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wieczorny powrót do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Czy degustacja zastępuje kolację?", answer: "Dla większości gości porcje street foodu są sycące, a po drodze mijasz również lokalne kawiarnie i stoiska." },
      { question: "Czy spacer jest odpowiedni dla dzieci?", answer: "Tak. Tempo jest spokojne, po płaskich uliczkach z częstymi przystankami." },
    ],
    departureOptions: plOption("djb-night-walk-grp", {
      title: "Wieczorny spacer",
      description: "Spokojny czterogodzinny spacer z przewodnikiem po Houmt Souk z transferem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany transfer + spacer",
    }),
  },
  [guellalaPotterySunset.slug]: {
    title: "Warsztaty garncarskie w Guellali, muzeum i berberyjski zachód słońca",
    subtitle: "Czterogodzinne popołudnie na południu Dżerby: lepienie gliny z mistrzem w Guellali, muzeum dziedzictwa wyspy i zachód słońca nad wybrzeżem.",
    destinationRegion: "Guellala, Dżerba",
    durationLabel: "Pół dnia · ok. 4 godz.",
    summary:
      "Spędź niespieszne popołudnie w Guellali, starożytnej wiosce garncarzy na Dżerbie: spróbuj sił na tradycyjnym kole garncarskim pod okiem mistrza, zwiedź muzeum etnograficzne i obejrzyj zachód słońca na południowym wybrzeżu.",
    editorialDescription:
      "Od ponad dwóch tysięcy lat gliniaste wzgórza wokół Guellali zaopatrują garncarzy z całej południowej Tunezji. Po popołudniowym odbiorze z hotelu odwiedzisz tradycyjną pracownię, gdzie lokalny mistrz pokaże pracę na kole napędzanym stopą i pomoże Ci uformować własne naczynie.\n\nNastępnie udasz się do Muzeum Etnograficznego w Guellali na najwyższym wzgórzu wyspy, prezentującego dawne obrzędy weselne, tłoczenie oliwy, tkactwo i codzienne życie mieszkańców. Popołudnie kończy spokojny zachód słońca nad południowym wybrzeżem wyspy.",
    highlights: [
      "Praktyczne warsztaty garncarskie z lokalnym mistrzem w Guellali",
      "Zwiedzanie Muzeum Etnograficznego w Guellali",
      "Zachód słońca na spokojnym południowym wybrzeżu Dżerby",
      "Krótki czterogodzinny program popołudniowy z transferem",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Wprowadzenie do garncarstwa z przewodnikiem", "Wizyta w Muzeum Guellala i przystanek na zachód słońca"],
    excluded: ["Bilet wstępu do muzeum, jeśli nie jest wliczony w opcję", "Napoje i wydatki osobiste", "Napiwki"],
    goodToKnow: [
      "Godzina popołudniowego odbioru zmienia się w zależności od pory zachodu słońca.",
      "Załóż wygodne ubranie, które może się lekko pobrudzić gliną podczas warsztatów.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się przez cały rok; godzina wyjazdu jest dostosowana do zachodu słońca.",
    weatherDependency: { note: "Warsztat i muzeum pod dachem; zachód słońca na świeżym powietrzu." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-pot-1": { title: "Popołudniowy odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Przejazd na południe wyspy do Guellali." },
      "cp-djb-pot-2": { title: "Warsztat garncarski w Guellali", locationName: "Guellala", summary: "Pokaz mistrza garncarstwa i samodzielne formowanie gliny na kole." },
      "cp-djb-pot-3": { title: "Muzeum Dziedzictwa Guellala", locationName: "Muzeum Guellala", summary: "Ekspozycje tradycyjnych wesel, rzemiosła i zwyczajów Dżerby." },
      "cp-djb-pot-4": { title: "Zachód słońca na południu wyspy", locationName: "Wybrzeże Sidi Yati / Guellala", summary: "Chwila wytchnienia nad wodą przy zachodzie słońca." },
      "cp-djb-pot-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Transfer powrotny do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Czy potrzebuję doświadczenia w garncarstwie?", answer: "Nie. Mistrz prowadzi początkujących krok po kroku." },
      { question: "Czym różni się to od porannej wycieczki po Dżerbie?", answer: "Poranny objazd obejmuje pięć przystanków wokół wyspy, natomiast ten program skupia się na warsztatach w Guellali, muzeum i zachodzie słońca." },
    ],
    departureOptions: plOption("djb-pottery-sunset-grp", {
      title: "Popołudniowe rzemiosło i zachód słońca",
      description: "Czterogodzinne spotkanie z kulturą Guellali i transfer z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany samochód",
    }),
  },
  [lacSaleDouiretDay.slug]: {
    title: "Słone Jezioro i Douiret: dzień natury i kultury berberyjskiej z Dżerby",
    subtitle: "Dziewięciogodzinna wycieczka z Dżerby przez południowe solniska do skalnej wioski berberyjskiej i dawnego spichlerza Douiret.",
    destinationRegion: "Słone Jezioro i Douiret, Tataouine",
    durationLabel: "Cały dzień · ok. 9 godz.",
    summary:
      "Zjedź z najpopularniejszych szlaków podczas dziewięciogodzinnej wyprawy z Dżerby: zatrzymaj się nad mieniącymi się solniskami i poznaj Douiret, opuszczoną berberyjską wioskę wykutą w skalnym zboczu.",
    editorialDescription:
      "Po przekroczeniu rzymskiej grobli El Kantara ta całodniowa trasa łączy rozległe krajobrazy solnisk z jedną z najspokojniejszych historycznych wiosek w górach Tataouine. Pierwszy większy postój przypada nad słonym jeziorem (Lac Sale), gdzie kryształy soli zmieniają barwę w porannym świetle.\n\nDalej droga wspina się do Douiret, tarasowej osady wykutej poziomo w ochrowym zboczu pod ruinami cytadeli. Spacer górną ścieżką z przewodnikiem odsłania bielone wejścia do domów troglodytów, dawną podziemną tłocznię oliwy i rozległą panoramę skalistych dolin.",
    highlights: [
      "Przystanek fotograficzny nad południowym Słonym Jeziorem (Lac Sale)",
      "Spacer z przewodnikiem po skalnej wiosce berberyjskiej Douiret",
      "Tradycyjne spichlerze i spokojne panoramy gór Dahar",
      "Kameralna alternatywa dla bardziej obleganych przystanków południa",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport w obie strony", "Wielojęzyczny przewodnik i przystanki widokowe"],
    excluded: ["Lunch i napoje, chyba że potwierdzono je w wybranej opcji", "Opcjonalne bilety wstępu", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Ścieżki w Douiret bywają kamieniste i nierówne; załóż stabilne buty.",
      "Zabierz wodę, nakrycie głowy i ochronę przed słońcem.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie; najlepsze warunki na spacery od października do maja.",
    weatherDependency: { note: "Odsłonięte ścieżki na wzgórzu; gorąco w szczycie lata." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-douir-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny odbiór z hotelu na Dżerbie." },
      "cp-djb-douir-2": { title: "Przystanek nad Słonym Jeziorem", locationName: "Sebkhet el Melah / Chahbania", summary: "Postój nad solniskami z szerokim widokiem na pustynną nieckę." },
      "cp-djb-douir-3": { title: "Skalna wioska Douiret", locationName: "Douiret", summary: "Spacer z przewodnikiem po tarasowej wiosce, domach troglodytów i spichlerzu." },
      "cp-djb-douir-4": { title: "Przerwa w górach Tataouine", locationName: "Douiret / Tataouine", summary: "Spokojna przerwa w środku dnia przed powrotem na wybrzeże." },
      "cp-djb-douir-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Popołudniowy powrót rzymską groblą do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Czym Douiret różni się od Chenini?", answer: "Obie wioski leżą na grzbietach w regionie Tataouine, ale górne tarasy Douiret są spokojniejsze i bardziej kameralne." },
      { question: "Czy lunch jest w cenie?", answer: "Organizator potwierdza szczegóły lunchu po przyjęciu zapytania." },
    ],
    departureOptions: plOption("djb-douiret-day-grp", {
      title: "Standardowy dzień",
      description: "Dziewięciogodzinna wycieczka przyrodniczo-kulturowa z przewodnikiem i transferem z Dżerby.",
      vehicleLabel: "Klimatyzowany minibus lub terenówka 4x4",
    }),
  },
  [saharaCampOvernight.slug]: {
    title: "2 dni na Saharze 4x4 z noclegiem w obozie namiotowym z Dżerby",
    subtitle: "Dwa dni samochodem 4x4 z Dżerby do Ksar Ghilane: ghorfy w Medenine, Toujane, Matmata, noc w pustynnym obozie pod gwiazdami i Chenini drugiego dnia.",
    destinationRegion: "Matmata, Ksar Ghilane i Chenini",
    durationLabel: "2 dni · 1 noc",
    summary:
      "Spędź noc pod gwiazdami Sahary podczas dwudniowej wyprawy 4x4 z Dżerby: pierwszego dnia Medenine, Toujane, Matmata, kąpiel w gorącym źródle Ksar Ghilane i zachód słońca na wydmach, a drugiego wschód słońca i Chenini.",
    editorialDescription:
      "Po przejeździe rzymską groblą pierwszy dzień wiedzie klasycznym szlakiem berberyjskim przez sklepione ghorfy w Medenine, górskie Toujane i podziemne domy Matmaty, a następnie pustynnymi trasami do oazy Ksar Ghilane.\n\nW oazie masz czas na relaks w ciepłym naturalnym źródle, po czym na wydmach podziwiasz zachód słońca, wypiek chleba mella w piasku, tradycyjną kolację i spokojną noc w obozie namiotowym. Drugi dzień zaczyna się od wschodu słońca nad ergiem, śniadania w obozie i zwiedzania wioski Chenini przed powrotem na Dżerbę.",
    highlights: [
      "Przejazd 4x4 przez ghorfy w Medenine, Toujane i Matmatę",
      "Naturalne ciepłe źródło w oazie Ksar Ghilane",
      "Zachód słońca na Saharze, chleb pieczony w piasku i nocleg w obozie namiotowym",
      "Wschód słońca nad wydmami i zwiedzanie wioski Chenini drugiego dnia",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Dwa dni transportu 4x4 z kierowcą-przewodnikiem", "Jedna noc w pustynnym obozie namiotowym z kolacją i śniadaniem zgodnie z potwierdzeniem"],
    excluded: ["Napoje i obiady w ciągu dnia, chyba że potwierdzono je w cenie", "Opcjonalne aktywności na wydmach w Ksar Ghilane", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Spakuj ciepłą warstwę na pustynne wieczory i poranki, szczególnie od listopada do marca.",
      "Zabierz strój kąpielowy i ręcznik do gorącego źródła w Ksar Ghilane.",
      "Standard namiotu i posiłki organizator potwierdza po przyjęciu zapytania.",
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie; zimowe noce na pustyni są rześkie, a latem ciepłe.",
    weatherDependency: { note: "Pustynny wiatr lub deszcz mogą zmodyfikować odcinki terenowe." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-camp-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wczesny wyjazd samochodem 4x4 z hotelu na Dżerbie." },
      "cp-djb-camp-2": { title: "Toujane i Matmata", locationName: "Matmata", summary: "Widoki w Toujane oraz wizyta w podziemnych domach Matmaty." },
      "cp-djb-camp-3": { title: "Oaza Ksar Ghilane i obóz na pustyni", locationName: "Ksar Ghilane", summary: "Kąpiel w gorącym źródle, zachód słońca, kolacja i nocleg w obozie namiotowym." },
      "cp-djb-camp-4": { title: "Wioska Chenini na grzbiecie", locationName: "Chenini", summary: "Po wschodzie słońca i śniadaniu zwiedzanie starożytnej wioski Chenini." },
      "cp-djb-camp-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Popołudniowy powrót obok solniska Chahbania i przez rzymską groblę." },
    },
    faqs: [
      { question: "Czym różni się to od dwudniowej wycieczki z noclegiem w jaskini berberyjskiej?", answer: "Ten wyjazd skupia się na klasycznym obozie namiotowym z zachodem i wschodem słońca wśród wydm Ksar Ghilane." },
      { question: "Co spakować na jedną noc na pustyni?", answer: "Małą torbę na noc, strój kąpielowy do źródła, wygodne buty i ciepłą kurtkę na noc." },
    ],
    departureOptions: plOption("djb-camp-2day-grp", {
      title: "Mała grupa 4x4 i obóz pustynny",
      description: "Dwudniowa wyprawa 4x4 z noclegiem w obozie namiotowym i odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany samochód 4x4",
    }),
  },
  [ksarGhilaneSunset4x4.slug]: {
    title: "Zachód słońca, Matmata, Tataouine i Gwiezdne Wojny 4x4",
    subtitle: "Dziesięciogodzinna wyprawa 4x4 z Dżerby łącząca Ksar Hadada, podziemne plenery Matmaty i złoty zachód słońca na wydmach Sahary przed wieczornym powrotem.",
    destinationRegion: "Tataouine, Matmata i wydmy Sahary",
    durationLabel: "Cały dzień · ok. 10 godz.",
    summary:
      "Połącz najsłynniejsze pustynne plenery filmowe południowej Tunezji z zachodem słońca na wydmach podczas jednej dziesięciogodzinnej trasy 4x4 z Dżerby: Ksar Hadada, Matmata i złota godzina na Saharze.",
    editorialDescription:
      "Zaplanowana tak, aby uchwycić późnopopołudniowe światło zamiast wracać przed zmierzchem, ta dziesięciogodzinna trasa 4x4 prowadzi z Dżerby rzymską groblą w stronę Tataouine i Matmaty. Zwiedzisz sklepione dziedzińce Ksar Hadada oraz podziemne domy berberyjskie w Matmacie, w tym słynny dziedziniec hotelu Sidi Driss.\n\nPóźnym popołudniem samochód 4x4 kieruje się na otwarte wydmy na skraju ergu, gdzie oglądasz zachód słońca nad horyzontem Sahary przed wieczornym powrotem do hotelu na Dżerbie.",
    highlights: [
      "Sklepione spichlerze Ksar Hadada i historia filmowa",
      "Podziemne domy w Matmacie i hotel Sidi Driss",
      "Program zgrany ze złotą godziną i zachodem słońca na wydmach Sahary",
      "Dziesięciogodzinna pętla 4x4 z odbiorem i wieczornym powrotem na Dżerbę",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport 4x4 z kierowcą-przewodnikiem", "Zwiedzanie Ksar Hadada, Matmaty i przystanek na zachód słońca"],
    excluded: ["Posiłki i napoje, chyba że potwierdzono je w wybranej opcji", "Opcjonalne aktywności na wydmach", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Godziny wyjazdu i powrotu zmieniają się wraz z porą zachodu słońca.",
      "Zabierz lekką kurtkę na chłodniejszy wieczór po zachodzie słońca.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie; harmonogram dostosowuje się do pory zachodu słońca.",
    weatherDependency: { note: "Bezchmurne niebo daje najlepsze widoki; wiatr może przynieść pył." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-sun-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Odbiór z hotelu na Dżerbie samochodem 4x4 przed południem." },
      "cp-djb-sun-2": { title: "Ksar Hadada", locationName: "Ksar Hadada", summary: "Zwiedzanie sklepionego spichlerza znanego z filmowych plenerów." },
      "cp-djb-sun-3": { title: "Domy troglodytów w Matmacie", locationName: "Matmata", summary: "Wizyta w podziemnych domach i hotelu Sidi Driss." },
      "cp-djb-sun-4": { title: "Zachód słońca na wydmach Sahary", locationName: "Wydmy Ksar Ghilane", summary: "Złota godzina i zachód słońca nad otwartymi wydmami." },
      "cp-djb-sun-5": { title: "Wieczorny powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wieczorny powrót na Dżerbę i odwiezienie do hotelu." },
    },
    faqs: [
      { question: "Czym różni się od porannej wyprawy 4x4 do Ksar Ghilane?", answer: "Wyrusza później i jest zaplanowana specjalnie pod zachód słońca nad wydmami Sahary przed wieczornym powrotem." },
      { question: "Czy nocleg jest wliczony?", answer: "Nie. Po zachodzie słońca wracasz tego samego wieczoru do hotelu na Dżerbie." },
    ],
    departureOptions: plOption("djb-sunset-4x4-grp", {
      title: "Dzień 4x4 z zachodem słońca",
      description: "Dziesięciogodzinny wyjazd 4x4 zaplanowany na zachód słońca na wydmach z odbiorem z hotelu na Dżerbie.",
      vehicleLabel: "Klimatyzowany samochód 4x4",
    }),
  },
});

const tataouineHalfDay = {
  id: "tour-djerba-tataouine-chenini-half-day",
  slug: "djerba-tataouine-chenini-half-day",
  title: "Tataouine & Chenini Express Half-Day from Djerba",
  subtitle: "A compact six-hour morning route from Djerba to the southern salt lake, desert dunes photo stop, Tataouine, Ksar Hadada and the cliff village of Chenini.",
  category: "cultural-historical",
  secondaryCategories: ["sahara-desert"],
  destinationRegion: "Tataouine, Chenini & Ksar Hadada",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "13:00",
      durationHours: 6,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-tat-half-grp",
          tourType: "group",
          title: "Morning express (6h)",
          description: "A focused six-hour morning trip from Djerba without lunch, back at your hotel in early afternoon.",
          vehicleLabel: "Air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tat-half-grp", { max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Half-Day · about 6h",
  durationHours: 6,
  tourTypes: ["group"],
  summary:
    "See the highlights of the Berber south in a single morning from Djerba: pause at the salt lake and Sahara dune edge, visit Tataouine, Ksar Hadada and hilltop Chenini, and return to your hotel by early afternoon.",
  editorialDescription:
    "Built for guests who want to experience the Tataouine ksour and Chenini without committing a full eleven-hour day. Departing early from your Djerba hotel, you cross to the mainland for photo stops by the sparkling salt flats (sebkha) and golden sand dunes.\n\nFrom Tataouine you continue to the vaulted granary of Ksar Hadada—famed as a desert film location—and walk the rock-cut lanes of Chenini beneath its hilltop mosque before returning to Djerba in time for a relaxed afternoon by the sea.",
  highlights: [
    "Salt lake (sebkha) and desert dune photo stops",
    "Ksar Hadada, the vaulted Berber granary and film set",
    "Guided walk in the mountain village of Chenini",
    "Compact six-hour morning schedule returning by early afternoon",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned vehicle and licensed guide", "Guided visits to Tataouine, Ksar Hadada and Chenini"],
  excluded: ["Food and drinks", "Personal expenses and tips"],
  goodToKnow: [
    "No lunch stop is included so the itinerary fits into six hours and returns by early afternoon.",
    "Wear comfortable walking shoes, a sun hat and sunscreen.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("ksar-hadada", true), reuse("chenini-village"), reuse("chott-el-jerid-salt-lake"), IMG.door()],
  checkpoints: [
    { id: "cp-djb-th-1", order: 1, day: 1, type: "departure", title: "Early hotel pickup", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:00", durationMinutes: 25, imageId: "djerba-blue-door", summary: "Early morning collection from your Djerba hotel." },
    { id: "cp-djb-th-2", order: 2, day: 1, type: "attraction", title: "Salt lake & dune photo stop", locationName: "Chahbania Sebkha", coordinates: [33.3681, 10.9022], illustrativeTime: "~08:15", durationMinutes: 30, imageId: "chott-el-jerid-salt-lake", summary: "Scenic pause by the salt flats and golden dune edge." },
    { id: "cp-djb-th-3", order: 3, day: 1, type: "attraction", title: "Tataouine & Ksar Hadada", locationName: "Ksar Hadada", coordinates: [33.1083, 10.3356], illustrativeTime: "~09:30", durationMinutes: 55, imageId: "ksar-hadada", summary: "Discover Tataouine and the vaulted ghorfas of Ksar Hadada." },
    { id: "cp-djb-th-4", order: 4, day: 1, type: "attraction", title: "Chenini Berber village", locationName: "Chenini", coordinates: [32.9113, 10.2622], illustrativeTime: "~10:45", durationMinutes: 60, imageId: "chenini-village", summary: "Guided walk through the rock-cut village and hilltop mosque viewpoint." },
    { id: "cp-djb-th-5", order: 5, day: 1, type: "return", title: "Early afternoon return", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~13:00", durationMinutes: 0, imageId: "djerba-beach", summary: "Return transfer back to your Djerba hotel." },
  ],
  faqs: [
    { question: "How does this differ from the full-day Tataouine & Chenini tour?", answer: "It runs for about six hours without a lunch stop, returning you to Djerba in the early afternoon." },
    { question: "Is lunch included?", answer: "No, food and drinks are excluded on this compact six-hour format." },
  ],
  recommendedSeasons: ["spring", "summer", "peak-summer", "autumn", "winter"],
  seasonalNote: "Runs year-round; morning timing avoids peak afternoon heat in summer.",
  weatherDependency: { level: "low", note: "Short village walks; bring sun protection." },
};

const tataouineSunsetDinner = {
  id: "tour-djerba-tataouine-chenini-sunset-dinner",
  slug: "djerba-tataouine-chenini-sunset-dinner",
  title: "Chenini & Tataouine: Berber Villages, Desert Sunset & Dinner",
  subtitle: "An eight-hour afternoon-to-evening journey from Djerba to Sebkhet el Melah, Ksar Hadada and Chenini, finishing with Sahara sunset and dinner under the stars.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Tataouine, Chenini & Sahara Dunes",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "12:00",
      returnTime: "20:00",
      durationHours: 8,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-tat-sunset-grp",
          tourType: "group",
          title: "Sunset & dinner outing",
          description: "An eight-hour afternoon-to-evening Berber heritage tour ending with desert sunset and dinner under the stars.",
          vehicleLabel: "Air-conditioned 4x4 or vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-tat-sunset-grp", { max: 14 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 8h",
  durationHours: 8,
  tourTypes: ["group"],
  summary:
    "Trade an early wake-up for golden afternoon light: visit the colourful Sebkhet el Melah salt lake, Ksar Hadada and hillside Chenini before watching sunset over the dunes and sharing dinner under the desert sky.",
  editorialDescription:
    "Departing later than the standard morning excursion, this eight-hour route lets you enjoy your morning on Djerba before heading south across the Roman causeway. You pause at Sebkhet el Melah salt lake, explore Ksar Hadada's vaulted granaries and walk the ridge of Chenini in softer afternoon light.\n\nAs the day cools, the route reaches the desert dunes for a panoramic Sahara sunset followed by a traditional Tunisian dinner served under the stars before the evening drive back to Djerba.",
  highlights: [
    "Photo stop at Sebkhet el Melah salt lake",
    "Ksar Hadada granary and hillside Berber village of Chenini",
    "Golden-hour sunset over the desert dunes",
    "Traditional dinner under the stars before returning to Djerba",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned vehicle and tour guide", "Ksar Hadada admission and traditional dinner under the stars"],
  excluded: ["Drinks and beverages", "Optional dune activities", "Personal expenses and tips"],
  goodToKnow: [
    "Departure and return times adjust slightly through the year to match sunset.",
    "Bring a light layer for the cooler evening after sunset.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("douz-desert-gateway", true), reuse("chenini-village"), reuse("ksar-hadada"), reuse("activity-desert-camp-stars")],
  checkpoints: [
    { id: "cp-djb-ts-1", order: 1, day: 1, type: "departure", title: "Midday hotel pickup", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "12:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Midday collection from your Djerba hotel." },
    { id: "cp-djb-ts-2", order: 2, day: 1, type: "attraction", title: "Sebkhet el Melah salt lake", locationName: "Sebkhet el Melah", coordinates: [33.3681, 10.9022], illustrativeTime: "~13:15", durationMinutes: 25, imageId: "chott-el-jerid-salt-lake", summary: "Photo pause by the shifting colours of the salt lake." },
    { id: "cp-djb-ts-3", order: 3, day: 1, type: "attraction", title: "Ksar Hadada & Chenini", locationName: "Chenini", coordinates: [32.9113, 10.2622], illustrativeTime: "~14:45", durationMinutes: 120, imageId: "chenini-village", summary: "Guided exploration of Ksar Hadada and the hillside troglodyte village of Chenini." },
    { id: "cp-djb-ts-4", order: 4, day: 1, type: "attraction", title: "Desert sunset & dinner under the stars", locationName: "Tataouine desert edge", coordinates: [33.015, 10.425], illustrativeTime: "~17:15", durationMinutes: 105, imageId: "douz-desert-gateway", summary: "Watch sunset over the dunes followed by a traditional desert dinner." },
    { id: "cp-djb-ts-5", order: 5, day: 1, type: "return", title: "Evening return to your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~20:00", durationMinutes: 0, imageId: "djerba-beach", summary: "Evening return transfer back to Djerba." },
  ],
  faqs: [
    { question: "How does this differ from the morning Tataouine & Chenini day?", answer: "It starts later, avoids the midday rush and finishes with sunset over the dunes plus dinner under the stars." },
    { question: "Is dinner included?", answer: "Yes, a traditional dinner under the stars is included; drinks are paid separately." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round; especially comfortable in late spring and autumn when sunset falls around early evening.",
  weatherDependency: { level: "low", note: "Clear skies give the best desert sunset and starlight views." },
};

const threeDesertsTataouine = {
  id: "tour-djerba-three-deserts-tataouine-day",
  slug: "djerba-three-deserts-tataouine-day",
  title: "Three Deserts of Tataouine: Salt, Rock & Sand from Djerba",
  subtitle: "A ten-hour expedition from Djerba across three contrasting desert terrains—salt lake, Guermassa rock desert and Chahbania sand dunes—plus Ksar Haddada, Douiret, Chenini and Ksar Ouled Soltane.",
  category: "sahara-desert",
  secondaryCategories: ["cultural-historical"],
  destinationRegion: "Guermassa, Tataouine & Chahbania",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "08:00",
      returnTime: "18:00",
      durationHours: 10,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-3deserts-grp",
          tourType: "group",
          title: "Three-desert day",
          description: "A ten-hour guided journey through salt, rock and sand deserts with traditional lunch included.",
          vehicleLabel: "Air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-3deserts-grp", { max: 16 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 10h",
  durationHours: 10,
  tourTypes: ["group"],
  summary:
    "Experience three completely different desert landscapes in one ten-hour loop from Djerba: shimmering salt flats, the stark Guermassa rock desert and the golden dunes of Chahbania, paired with Ksar Haddada, Douiret, Chenini and Ksar Ouled Soltane.",
  editorialDescription:
    "Southern Tunisia is not one uniform expanse of sand. This ten-hour route from Djerba is built around the contrast between three distinct desert worlds: the mineral-crusted salt basin, the lunar rocky ridges around Guermassa and the wind-sculpted sand dunes of Chahbania.\n\nAlong the circuit you explore Ksar Haddada, walk the perched Berber villages of Guermassa, Douiret and Chenini, enjoy a traditional Dahar lunch and admire the multi-tiered vaulted granaries of Ksar Ouled Soltane before catching late-afternoon light on the Chahbania dunes.",
  highlights: [
    "Three contrasting landscapes: salt flat, Guermassa rock desert and Chahbania sand dunes",
    "Iconic fortified granaries: Ksar Haddada and multi-level Ksar Ouled Soltane",
    "Berber hilltop villages of Guermassa, Douiret and Chenini",
    "Traditional Dahar lunch included in a local restaurant",
  ],
  included: ["Hotel pickup and return on Djerba", "Air-conditioned vehicle with licensed driver and guide", "Traditional lunch and guided visits across all three desert stops"],
  excluded: ["Drinks and personal expenses", "Optional local tips"],
  goodToKnow: [
    "Covers a wide southern loop with frequent scenic photo stops.",
    "Bring comfortable walking shoes, a sun hat, sunscreen and a light layer for late afternoon.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("tataouine-ksar-ouled-soltane", true), reuse("douiret-village"), reuse("ksar-hadada"), reuse("chott-el-jerid-horizon")],
  checkpoints: [
    { id: "cp-djb-3d-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "08:00", durationMinutes: 30, imageId: "djerba-blue-door", summary: "Morning departure from your Djerba hotel." },
    { id: "cp-djb-3d-2", order: 2, day: 1, type: "attraction", title: "Ksar Haddada & Guermassa rock desert", locationName: "Guermassa", coordinates: [32.9844, 10.2528], illustrativeTime: "~10:00", durationMinutes: 90, imageId: "ksar-hadada", summary: "Explore Ksar Haddada and the lunar stone ridges of Guermassa." },
    { id: "cp-djb-3d-3", order: 3, day: 1, type: "attraction", title: "Chenini & Douiret with lunch", locationName: "Chenini", coordinates: [32.9113, 10.2622], illustrativeTime: "~12:00", durationMinutes: 120, imageId: "douiret-village", summary: "Berber ridge villages and traditional Dahar lunch." },
    { id: "cp-djb-3d-4", order: 4, day: 1, type: "attraction", title: "Ksar Ouled Soltane", locationName: "Ksar Ouled Soltane", coordinates: [32.7886, 10.5144], illustrativeTime: "~14:30", durationMinutes: 60, imageId: "tataouine-ksar-ouled-soltane", summary: "Walk the dramatic multi-storey vaulted ghorfas of southern Tunisia's most famous ksar." },
    { id: "cp-djb-3d-5", order: 5, day: 1, type: "attraction", title: "Chahbania sand desert & salt lake", locationName: "Chahbania", coordinates: [33.3681, 10.9022], illustrativeTime: "~16:15", durationMinutes: 45, imageId: "chott-el-jerid-horizon", summary: "Late-afternoon golden light over the Chahbania dunes and salt flats." },
    { id: "cp-djb-3d-6", order: 6, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~18:00", durationMinutes: 0, imageId: "djerba-beach", summary: "Return drive across the Roman causeway to Djerba." },
  ],
  faqs: [
    { question: "How is this different from the standard Tataouine & Chenini day?", answer: "It specifically links all three southern desert landscapes—salt flat, Guermassa rock desert and Chahbania sand dunes—adding Guermassa, Douiret and Ksar Ouled Soltane." },
    { question: "Is lunch included?", answer: "Yes, a traditional lunch at a local restaurant is included (drinks extra)." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round on request; autumn through spring brings the clearest desert light.",
  weatherDependency: { level: "low", note: "Open desert viewpoints; hot in July and August." },
};

const starWarsTataouineMatmataPrivate = {
  id: "tour-djerba-star-wars-tataouine-matmata-private",
  slug: "djerba-star-wars-tataouine-matmata-private",
  title: "Star Wars Grand Loop: Tataouine, Chenini & Matmata (VIP)",
  subtitle: "An eleven-hour dedicated VIP day from Djerba uniting southern Tunisia's four iconic desert film locations—Ksar Ouled Soltane, Chenini, Ksar Hadada and Matmata's Hotel Sidi Driss—with lunch and entries.",
  category: "cultural-historical",
  secondaryCategories: ["sahara-desert"],
  destinationRegion: "Tataouine, Chenini & Matmata",
  ...COMMON,
  departureOptions: [
    option({
      departureTime: "07:00",
      returnTime: "18:00",
      durationHours: 11,
      scheduleNote: SCHEDULE_NOTE,
      variants: [
        {
          id: "djb-sw-priv",
          tourType: "private",
          title: "VIP Star Wars day",
          description: "A dedicated vehicle and guide for your party only, covering both Tataouine's ksour and Matmata's Hotel Sidi Driss in one day.",
          vehicleLabel: "Dedicated air-conditioned vehicle",
          languages: ["English", "French"],
          priceRule: onRequest("r-djb-sw-priv", { min: 1, max: 6 }),
        },
      ],
    }),
  ],
  durationLabel: "Full-Day · about 11h",
  durationHours: 11,
  tourTypes: ["private"],
  summary:
    "Cover every major southern Star Wars filming location in a single dedicated eleven-hour day from Djerba: Ksar Ouled Soltane, Chenini, Ksar Hadada and Matmata's subterranean Hotel Sidi Driss, with traditional lunch and site entries included.",
  editorialDescription:
    "Most day trips from Djerba choose either the Tataouine ksour or Matmata. Running exclusively for your own party, this eleven-hour Star Wars grand loop connects both regions in one seamless circuit with flexible photo stops.\n\nYou begin among the 15th-century stacked granaries of Ksar Ouled Soltane, the mountain ridge of Chenini and Ksar Hadada's Mos Espa courtyard, enjoy a traditional Tunisian lunch and cross the Dahar hills to Matmata to step inside Hotel Sidi Driss, the iconic underground home of Luke Skywalker.",
  highlights: [
    "All four southern film icons in one dedicated day: Ksar Ouled Soltane, Chenini, Ksar Hadada and Hotel Sidi Driss",
    "Dedicated vehicle and guide at your party's own pace",
    "Traditional Tunisian lunch and key site entries included",
    "Direct hotel pickup and return on Djerba",
  ],
  included: ["Hotel pickup and return on Djerba", "Dedicated vehicle and tour guide", "Traditional Tunisian lunch", "Entries to Ksar Hadada, Ksar Ouled Soltane and Hotel Sidi Driss"],
  excluded: ["Drinks and personal expenses", "Tips"],
  goodToKnow: [
    "Quoted on request for your party (supplier reference covers up to 2 guests; larger parties quoted by the operator).",
    "Long scenic driving day across both Tataouine and Matmata regions.",
    "Guide languages are confirmed by the operator when your request is accepted.",
    ISLAND_NOTE,
  ],
  languages: ["English", "French"],
  difficulty: "easy",
  familyFriendly: true,
  images: [reuse("ong-jemel-mos-espa", true), reuse("tataouine-ksar-ouled-soltane"), reuse("ksar-hadada"), reuse("matmata-troglodyte-pit")],
  checkpoints: [
    { id: "cp-djb-sw-1", order: 1, day: 1, type: "departure", title: "Pickup at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "07:00", durationMinutes: 25, imageId: "djerba-blue-door", summary: "Morning collection in a dedicated vehicle from your Djerba hotel." },
    { id: "cp-djb-sw-2", order: 2, day: 1, type: "attraction", title: "Ksar Ouled Soltane", locationName: "Ksar Ouled Soltane", coordinates: [32.7886, 10.5144], illustrativeTime: "~09:30", durationMinutes: 55, imageId: "tataouine-ksar-ouled-soltane", summary: "15th-century multi-level Berber granary used in Episode I." },
    { id: "cp-djb-sw-3", order: 3, day: 1, type: "attraction", title: "Chenini & Ksar Hadada", locationName: "Ksar Hadada", coordinates: [33.1083, 10.3356], illustrativeTime: "~11:00", durationMinutes: 120, imageId: "ksar-hadada", summary: "Guided walk in Chenini, Ksar Hadada film courtyard and traditional Tunisian lunch." },
    { id: "cp-djb-sw-4", order: 4, day: 1, type: "attraction", title: "Matmata & Hotel Sidi Driss", locationName: "Matmata", coordinates: [33.5425, 9.9672], illustrativeTime: "~14:30", durationMinutes: 90, imageId: "matmata-troglodyte-pit", summary: "Explore Matmata's subterranean Berber dwellings and the original trilogy courtyard of Hotel Sidi Driss." },
    { id: "cp-djb-sw-5", order: 5, day: 1, type: "return", title: "Back at your hotel", locationName: "Your hotel on Djerba", coordinates: MIDOUN, illustrativeTime: "~18:00", durationMinutes: 0, imageId: "djerba-beach", summary: "Evening return transfer to your Djerba hotel." },
  ],
  faqs: [
    { question: "Why is this tour priced on request?", answer: "The supplier quotes this dedicated VIP loop for your party (up to 2 guests) rather than per person, so the operator confirms the exact total for your party size." },
    { question: "Does it cover both Tataouine and Matmata?", answer: "Yes, it is the only single-day Djerba route uniting Ksar Ouled Soltane, Chenini, Ksar Hadada and Matmata's Hotel Sidi Driss." },
  ],
  recommendedSeasons: ["spring", "autumn", "winter"],
  seasonalNote: "Runs year-round on request; flexible pacing for your own party.",
  weatherDependency: { level: "low", note: "Full-day road loop across mountain and desert terrain." },
};

Object.assign(PL, {
  [tataouineHalfDay.slug]: {
    title: "Tataouine i Chenini: ekspresowa wycieczka półdniowa z Dżerby",
    subtitle: "Zwarty sześciogodzinny poranny wyjazd z Dżerby nad słone jezioro, na wydmy, do Tataouine, Ksar Hadada i skalnej wioski Chenini.",
    destinationRegion: "Tataouine, Chenini i Ksar Hadada",
    durationLabel: "Pół dnia · ok. 6 godz.",
    summary:
      "Zobacz najważniejsze miejsca berberyjskiego południa w jeden poranek z Dżerby: słone jezioro, krótki postój na wydmach, Tataouine, Ksar Hadada i wioska Chenini z powrotem wczesnym popołudniem.",
    editorialDescription:
      "Program dla gości, którzy chcą zobaczyć spichlerze Tataouine i wioskę Chenini bez całodziennego wyjazdu. Wczesnym rankiem wyruszysz z hotelu na Dżerbie na kontynent, zatrzymując się nad solniskiem (sebkhą) i na skraju złotych wydm.\n\nZ Tataouine przejedziesz do sklepionego spichlerza Ksar Hadada — znanego z filmowych plenerów — oraz do wykutej w skale wioski Chenini, wracając na Dżerbę na popołudniowy wypoczynek.",
    highlights: [
      "Przystanki fotograficzne nad słonym jeziorem i wydmami",
      "Ksar Hadada — sklepiony spichlerz berberyjski i plener filmowy",
      "Spacer z przewodnikiem po górskiej wiosce Chenini",
      "Zwarty sześciogodzinny program poranny z powrotem po południu",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport i licencjonowany przewodnik", "Zwiedzanie Tataouine, Ksar Hadada i Chenini"],
    excluded: ["Jedzenie i napoje", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Program nie obejmuje przerwy na lunch, dzięki czemu mieści się w sześciu godzinach.",
      "Zabierz wygodne buty, nakrycie głowy i krem z filtrem.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok; poranne godziny pozwalają uniknąć popołudniowego upału latem.",
    weatherDependency: { note: "Krótkie spacery po wioskach; zabierz ochronę przed słońcem." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-th-1": { title: "Wczesny odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny wyjazd z hotelu na Dżerbie." },
      "cp-djb-th-2": { title: "Słone jezioro i wydmy", locationName: "Sebkha Chahbania", summary: "Przystanek fotograficzny nad solniskiem i skrajem wydm." },
      "cp-djb-th-3": { title: "Tataouine i Ksar Hadada", locationName: "Ksar Hadada", summary: "Odkryj Tataouine i sklepione ghorfy Ksar Hadada." },
      "cp-djb-th-4": { title: "Berberyjska wioska Chenini", locationName: "Chenini", summary: "Spacer po skalnej wiosce i punkt widokowy przy meczecie." },
      "cp-djb-th-5": { title: "Powrót wczesnym popołudniem", locationName: "Twój hotel na Dżerbie", summary: "Transfer powrotny do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Czym różni się od całodniowej wycieczki Tataouine i Chenini?", answer: "Trwa około sześciu godzin bez przerwy na lunch, z powrotem na Dżerbę wczesnym popołudniem." },
      { question: "Czy lunch jest w cenie?", answer: "Nie, jedzenie i napoje nie są wliczone w ten krótszy sześciogodzinny wariant." },
    ],
    departureOptions: plOption("djb-tat-half-grp", {
      title: "Poranny ekspres (6 godz.)",
      description: "Sześciogodzinny poranny wyjazd z Dżerby bez lunchu, z powrotem wczesnym popołudniem.",
      vehicleLabel: "Klimatyzowany samochód",
    }),
  },
  [tataouineSunsetDinner.slug]: {
    title: "Chenini i Tataouine: berberyjskie wioski, zachód słońca i kolacja na pustyni",
    subtitle: "Ośmiogodzinna popołudniowo-wieczorna wyprawa z Dżerby nad Sebkhet el Melah, do Ksar Hadada i Chenini, zwieńczona zachodem słońca na wydmach i kolacją pod gwiazdami.",
    destinationRegion: "Tataouine, Chenini i wydmy Sahary",
    durationLabel: "Cały dzień · ok. 8 godz.",
    summary:
      "Zamień wczesną pobudkę na złote popołudniowe światło: odwiedź słone jezioro Sebkhet el Melah, Ksar Hadada i Chenini, a dzień zakończ zachodem słońca na wydmach i tradycyjną kolacją pod gwiazdami.",
    editorialDescription:
      "Wyjazd w południe pozwala spokojnie spędzić poranek na Dżerbie przed przekroczeniem rzymskiej grobli. Po przystanku nad solniskiem Sebkhet el Melah zwiedzisz spichlerz Ksar Hadada oraz skalne zaułki Chenini w miękkim popołudniowym świetle.\n\nGdy pustynia zaczyna stygnąć, zatrzymujesz się na wydmach na panoramiczny zachód słońca, po którym czeka tradycyjna tunezyjska kolacja pod rozgwieżdżonym niebem i wieczorny powrót na Dżerbę.",
    highlights: [
      "Przystanek fotograficzny nad słonym jeziorem Sebkhet el Melah",
      "Spichlerz Ksar Hadada i skalna wioska Chenini",
      "Zachód słońca nad pustynnymi wydmami",
      "Tradycyjna kolacja pod gwiazdami przed powrotem na Dżerbę",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany transport i przewodnik", "Wstęp do Ksar Hadada oraz tradycyjna kolacja pod gwiazdami"],
    excluded: ["Napoje", "Opcjonalne aktywności na wydmach", "Wydatki osobiste i napiwki"],
    goodToKnow: [
      "Godziny wyjazdu i powrotu lekko zmieniają się w ciągu roku wraz z porą zachodu słońca.",
      "Zabierz lekkie okrycie na chłodniejszy wieczór po zachodzie słońca.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok; szczególnie przyjemna wiosną i jesienią.",
    weatherDependency: { note: "Bezchmurne niebo zapewnia najlepsze widoki na zachód słońca i gwiazdy." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-ts-1": { title: "Odbiór z hotelu w południe", locationName: "Twój hotel na Dżerbie", summary: "Wyjazd z hotelu na Dżerbie w południe." },
      "cp-djb-ts-2": { title: "Słone jezioro Sebkhet el Melah", locationName: "Sebkhet el Melah", summary: "Przystanek fotograficzny nad mieniącym się solniskiem." },
      "cp-djb-ts-3": { title: "Ksar Hadada i Chenini", locationName: "Chenini", summary: "Zwiedzanie Ksar Hadada i skalnej wioski Chenini." },
      "cp-djb-ts-4": { title: "Zachód słońca i kolacja pod gwiazdami", locationName: "Skraj pustyni Tataouine", summary: "Zachód słońca nad wydmami oraz tradycyjna kolacja pustynna." },
      "cp-djb-ts-5": { title: "Wieczorny powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wieczorny powrót do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Czym różni się od porannej wycieczki do Tataouine i Chenini?", answer: "Wyrusza później, omija południowy pośpiech i kończy się zachodem słońca na wydmach oraz kolacją pod gwiazdami." },
      { question: "Czy kolacja jest w cenie?", answer: "Tak, tradycyjna kolacja pod gwiazdami jest wliczona; napoje są płatne osobno." },
    ],
    departureOptions: plOption("djb-tat-sunset-grp", {
      title: "Zachód słońca i kolacja",
      description: "Ośmiogodzinna popołudniowo-wieczorna wycieczka z zachodem słońca na wydmach i kolacją pod gwiazdami.",
      vehicleLabel: "Klimatyzowany samochód lub 4x4",
    }),
  },
  [threeDesertsTataouine.slug]: {
    title: "Trzy pustynie Tataouine: sól, skały i piasek z Dżerby",
    subtitle: "Dziesięciogodzinna wyprawa z Dżerby przez trzy odmienne krajobrazy pustynne — słone jezioro, skalną pustynię Guermassa i wydmy Chahbania — oraz Ksar Haddada, Douiret, Chenini i Ksar Ouled Soltane.",
    destinationRegion: "Guermassa, Tataouine i Chahbania",
    durationLabel: "Cały dzień · ok. 10 godz.",
    summary:
      "Poznaj trzy zupełnie różne oblicza pustyni podczas dziesięciogodzinnej pętli z Dżerby: słone równiny, skalistą pustynię Guermassa i złote wydmy Chahbania, a także Ksar Haddada, Douiret, Chenini i Ksar Ouled Soltane.",
    editorialDescription:
      "Południowa Tunezja to nie tylko piasek. Ta dziesięciogodzinna trasa z Dżerby pokazuje kontrast trzech pustyń: mineralnego solniska, księżycowych skalnych grzbietów wokół Guermassy oraz piaszczystych wydm Chahbanii.\n\nPo drodze zwiedzisz Ksar Haddada, górskie wioski berberyjskie Guermassa, Douiret i Chenini, zjesz tradycyjny lunch regionu Dahar oraz zobaczysz wielopoziomowe sklepione ghorfy Ksar Ouled Soltane przed popołudniowym światłem nad wydmami Chahbanii.",
    highlights: [
      "Trzy kontrastujące pustynie: solnisko, skały Guermassy i wydmy Chahbanii",
      "Słynne spichlerze warowne: Ksar Haddada i wielopoziomowy Ksar Ouled Soltane",
      "Górskie wioski berberyjskie Guermassa, Douiret i Chenini",
      "Tradycyjny lunch w lokalnej restauracji w cenie",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Klimatyzowany pojazd z kierowcą i przewodnikiem", "Tradycyjny lunch i zwiedzanie wszystkich przystanków"],
    excluded: ["Napoje i wydatki osobiste", "Opcjonalne napiwki"],
    goodToKnow: [
      "Rozległa południowa pętla z częstymi przystankami fotograficznymi.",
      "Zabierz wygodne buty, kapelusz, krem z filtrem i lekką bluzę na późne popołudnie.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie; od jesieni do wiosny panuje najlepsze światło.",
    weatherDependency: { note: "Otwarte punkty widokowe; w lipcu i sierpniu gorąco." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-3d-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny wyjazd z hotelu na Dżerbie." },
      "cp-djb-3d-2": { title: "Ksar Haddada i skalna pustynia Guermassa", locationName: "Guermassa", summary: "Ksar Haddada oraz księżycowe skalne grzbiety Guermassy." },
      "cp-djb-3d-3": { title: "Chenini, Douiret i lunch", locationName: "Chenini", summary: "Berberyjskie wioski na grzbietach i tradycyjny lunch regionu Dahar." },
      "cp-djb-3d-4": { title: "Ksar Ouled Soltane", locationName: "Ksar Ouled Soltane", summary: "Wielopoziomowe sklepione ghorfy najsłynniejszego ksaru południa." },
      "cp-djb-3d-5": { title: "Wydmy Chahbanii i solnisko", locationName: "Chahbania", summary: "Popołudniowe złote światło nad wydmami Chahbanii i solniskiem." },
      "cp-djb-3d-6": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Powrót rzymską groblą na Dżerbę." },
    },
    faqs: [
      { question: "Czym różni się od standardowej wycieczki do Tataouine i Chenini?", answer: "Łączy wszystkie trzy krajobrazy pustynne — solnisko, skalną Guermassę i piaski Chahbanii — dodając Guermassę, Douiret i Ksar Ouled Soltane." },
      { question: "Czy lunch jest w cenie?", answer: "Tak, tradycyjny lunch w lokalnej restauracji jest wliczony (napoje osobno)." },
    ],
    departureOptions: plOption("djb-3deserts-grp", {
      title: "Dzień trzech pustyń",
      description: "Dziesięciogodzinna trasa przez pustynię solną, skalną i piaszczystą z tradycyjnym lunchem.",
      vehicleLabel: "Klimatyzowany samochód",
    }),
  },
  [starWarsTataouineMatmataPrivate.slug]: {
    title: "Wielka Pętla Gwiezdnych Wojen: Tataouine, Chenini i Matmata (VIP)",
    subtitle: "Jedenastogodzinna dedykowana wyprawa VIP z Dżerby łącząca cztery ikoniczne plenery południa — Ksar Ouled Soltane, Chenini, Ksar Hadada i hotel Sidi Driss w Matmacie — z lunchem i wstępami.",
    destinationRegion: "Tataouine, Chenini i Matmata",
    durationLabel: "Cały dzień · ok. 11 godz.",
    summary:
      "Odwiedź wszystkie główne południowe plenery Gwiezdnych Wojen w jeden dedykowany dzień z Dżerby: Ksar Ouled Soltane, Chenini, Ksar Hadada oraz podziemny hotel Sidi Driss w Matmacie, z lunchem i biletami wstępu.",
    editorialDescription:
      "Większość jednodniowych wycieczek z Dżerby wybiera albo ksary Tataouine, albo Matmatę. Ten dedykowany jedenastogodzinny program VIP łączy oba regiony w jedną płynną pętlę wyłącznie dla Twojej grupy.\n\nZaczniesz od XV-wiecznych spichlerzy Ksar Ouled Soltane, górskiego grzbietu Chenini oraz dziedzińca Ksar Hadada, zjesz tradycyjny tunezyjski lunch i przejedziesz przez wzgórza Dahar do Matmaty, aby zobaczyć słynny podziemny dziedziniec hotelu Sidi Driss.",
    highlights: [
      "Cztery ikony filmowe w jeden dzień: Ksar Ouled Soltane, Chenini, Ksar Hadada i hotel Sidi Driss",
      "Dedykowany pojazd i przewodnik wyłącznie dla Twojej grupy",
      "Tradycyjny tunezyjski lunch i wstępy do kluczowych miejsc w cenie",
      "Bezpośredni odbiór i powrót do hotelu na Dżerbie",
    ],
    included: ["Odbiór z hotelu i powrót na Dżerbie", "Dedykowany pojazd i przewodnik", "Tradycyjny tunezyjski lunch", "Wstępy do Ksar Hadada, Ksar Ouled Soltane i hotelu Sidi Driss"],
    excluded: ["Napoje i wydatki osobiste", "Napiwki"],
    goodToKnow: [
      "Wycena grupowa na zapytanie (stawka referencyjna obejmuje do 2 osób; większe grupy wycenia organizator).",
      "Długa widokowa pętla obejmująca regiony Tataouine i Matmata.",
      PL_LANG,
      PL_ISLAND,
    ],
    cancellationPolicy: PL_CANCEL,
    seasonalNote: "Odbywa się cały rok na zapytanie w elastycznym tempie Twojej grupy.",
    weatherDependency: { note: "Całodniowa trasa drogami górskimi i pustynnymi." },
    languages: ["angielski", "francuski"],
    checkpoints: {
      "cp-djb-sw-1": { title: "Odbiór z hotelu", locationName: "Twój hotel na Dżerbie", summary: "Poranny odbiór dedykowanym pojazdem z hotelu na Dżerbie." },
      "cp-djb-sw-2": { title: "Ksar Ouled Soltane", locationName: "Ksar Ouled Soltane", summary: "XV-wieczny wielopoziomowy spichlerz berberyjski znany z filmów." },
      "cp-djb-sw-3": { title: "Chenini i Ksar Hadada", locationName: "Ksar Hadada", summary: "Spacer po Chenini, dziedziniec Ksar Hadada i tradycyjny lunch." },
      "cp-djb-sw-4": { title: "Matmata i hotel Sidi Driss", locationName: "Matmata", summary: "Podziemne domy berberyjskie i słynny dziedziniec hotelu Sidi Driss." },
      "cp-djb-sw-5": { title: "Powrót do hotelu", locationName: "Twój hotel na Dżerbie", summary: "Wieczorny powrót do hotelu na Dżerbie." },
    },
    faqs: [
      { question: "Dlaczego cena jest na zapytanie?", answer: "Dostawca wycenia ten dedykowany wyjazd grupowo (do 2 osób), dlatego organizator potwierdza dokładną kwotę dla wielkości Twojej grupy." },
      { question: "Czy trasa obejmuje jednocześnie Tataouine i Matmatę?", answer: "Tak, to jedyna jednodniowa pętla z Dżerby łącząca Ksar Ouled Soltane, Chenini, Ksar Hadada i hotel Sidi Driss." },
    ],
    departureOptions: plOption("djb-sw-priv", {
      title: "Dzień VIP Gwiezdne Wojny",
      description: "Dedykowany pojazd i przewodnik wyłącznie dla Twojej grupy po ksarach Tataouine i Matmacie.",
      vehicleLabel: "Dedykowany klimatyzowany pojazd",
    }),
  },
});

const TOURS = [
  crocodile,
  hiddenGems,
  culture,
  jeepDay,
  southTwoDay,
  tozeurTwoDay,
  tataouineDay,
  douzJeepDay,
  matmataBerberDay,
  houmtSoukNightWalk,
  guellalaPotterySunset,
  lacSaleDouiretDay,
  saharaCampOvernight,
  ksarGhilaneSunset4x4,
  tataouineHalfDay,
  tataouineSunsetDinner,
  threeDesertsTataouine,
  starWarsTataouineMatmataPrivate,
];
const REMOVED_SLUGS = ["djerba-buggy-beach-and-off-road"];

// Polish overlays for the 4 VIP on-request variants
PL["djerba-ksar-ghilane-matmata-jeep-day"].departureOptions.djerba.variants["djb-jeep-priv"] = {
  title: "Dzień VIP 4x4",
  description: "Dedykowany samochód 4x4 z kierowcą-przewodnikiem wyłącznie dla Twojej grupy, z odbiorem z hotelu na Dżerbie.",
  vehicleLabel: "Dedykowany samochód 4x4",
};
PL["djerba-tozeur-matmata-douz-two-day"].departureOptions.djerba.variants["djb-tozeur2-priv"] = {
  title: "Dwudniowa wyprawa VIP",
  description: "Dedykowany samochód 4x4 i przewodnik wyłącznie dla Twojej grupy z noclegiem w hotelu w Tozeur.",
  vehicleLabel: "Dedykowany samochód 4x4",
};
PL["djerba-tataouine-chenini-berber-villages-day"].departureOptions.djerba.variants["djb-tataouine-priv"] = {
  title: "Dzień VIP 4x4 i berberyjski lunch",
  description: "Dedykowany samochód 4x4 z przewodnikiem i tradycyjnym lunchem w Chenini wyłącznie dla Twojej grupy.",
  vehicleLabel: "Dedykowany samochód 4x4",
  priceRule: { priceNote: "Na zapytanie. Organizator potwierdza wycenę dla wielkości Twojej grupy." },
};
PL["djerba-sahara-camp-overnight-4x4"].departureOptions.djerba.variants["djb-camp-2day-priv"] = {
  title: "Wyprawa VIP 4x4 i obóz pustynny",
  description: "Dedykowany samochód 4x4 i przewodnik wyłącznie dla Twojej grupy z noclegiem w obozie namiotowym.",
  vehicleLabel: "Dedykowany samochód 4x4",
};

// --- EUR 10 rule --------------------------------------------------------------
// Same rule as src/lib/djerbaPricing.ts: a verified competitor price in EUR,
// in the same unit, minus exactly EUR 10. Only a per-person proposal can be
// shown as a per-adult price; per-vehicle or per-group proposals stay on request
// with the proposal written in the note, never divided into a per-person price.
const PROPOSED_NOTE = (amount, unit) =>
  `Proposed price: EUR ${amount} ${unit === "per-person" ? "per adult" : "for your party"}, awaiting operator approval.`;
const PL_PROPOSED_NOTE = (amount, unit) =>
  `Proponowana cena: ${amount} EUR ${unit === "per-person" ? "za osobę dorosłą" : "dla Twojej grupy"}, czeka na zatwierdzenie przez organizatora.`;

const proposal = (product) => {
  const amount = product.verifiedPriceEur;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || !product.verifiedOn) return null;
  const proposed = Math.round((amount - 10) * 100) / 100;
  return proposed > 0 ? proposed : null;
};

const pricing = read("data/djerba-pricing.json");
const OPERATOR_NOTE = "Price per adult, set by the operator.";
const PL_OPERATOR_NOTE = "Cena za osobę dorosłą, ustalona przez organizatora.";
for (const product of pricing.products) {
  // A price the operator gave directly wins over the EUR 10 rule.
  if (typeof product.operatorPriceEur === "number" && product.operatorPriceEur > 0) {
    const tour = TOURS.find((t) => t.slug === product.slug);
    const variant = tour?.departureOptions[0].variants.find((v) => v.id === product.variantId);
    if (!variant) throw new Error(`Unknown Djerba variant ${product.variantId}`);
    Object.assign(variant.priceRule, {
      basis: "per-person",
      adultPrice: product.operatorPriceEur,
      priceStatus: "client-confirmed",
      priceNote: OPERATOR_NOTE,
    });
    PL[product.slug].departureOptions.djerba.variants[product.variantId].priceRule = { priceNote: PL_OPERATOR_NOTE };
    continue;
  }
  const amount = proposal(product);
  if (amount === null) continue;
  const tour = TOURS.find((t) => t.slug === product.slug);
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
const excursions = read("data/excursions.json").filter(
  (tour) => !TOURS.some((t) => t.slug === tour.slug) && !REMOVED_SLUGS.includes(tour.slug),
);
write("data/excursions.json", [...excursions, ...TOURS]);

const destinations = read("data/destinations.json").filter((d) => d.slug !== "djerba");
write("data/destinations.json", [...destinations, DESTINATION]);

const plTours = read("data/i18n/pl/excursions.pl.json");
for (const slug of REMOVED_SLUGS) delete plTours[slug];
write("data/i18n/pl/excursions.pl.json", { ...plTours, ...PL });

const plDestinations = read("data/i18n/pl/destinations.pl.json");
write("data/i18n/pl/destinations.pl.json", { ...plDestinations, djerba: PL_DESTINATION });

console.log(`Djerba hub and ${TOURS.length} excursions written.`);
