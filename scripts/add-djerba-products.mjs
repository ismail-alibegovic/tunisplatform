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
      ],
    }),
  ],
  durationLabel: "Full-Day",
  durationHours: 13.08,
  tourTypes: ["group"],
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
  images: [reuse("chenini-village", true), reuse("ksar-hadada"), reuse("matmata-berber-interior"), reuse("activity-desert-camp-stars")],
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
      ],
    }),
  ],
  durationLabel: "2 Days / 1 Night",
  durationHours: 39.08,
  tourTypes: ["group"],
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
      ],
    }),
  ],
  durationLabel: "Full-Day",
  durationHours: 11.5,
  tourTypes: ["group"],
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

const TOURS = [crocodile, hiddenGems, culture, jeepDay, southTwoDay, tozeurTwoDay, tataouineDay];
const REMOVED_SLUGS = ["djerba-buggy-beach-and-off-road"];

// --- EUR 10 rule --------------------------------------------------------------
// Same rule as src/lib/djerbaPricing.ts: a verified competitor price in EUR,
// in the same unit, minus exactly EUR 10. Only a per-person proposal can be
// shown as a per-adult price; per-vehicle or per-group proposals stay on request
// with the proposal written in the note, never divided into a per-person price.
const PROPOSED_NOTE = (amount, unit) =>
  `Proposed price: EUR ${amount} ${unit === "per-person" ? "per adult" : unit === "per-vehicle" ? "per vehicle" : "per group"}, awaiting operator approval.`;
const PL_PROPOSED_NOTE = (amount, unit) =>
  `Proponowana cena: ${amount} EUR ${unit === "per-person" ? "za osobę dorosłą" : unit === "per-vehicle" ? "za pojazd" : "za grupę"}, czeka na zatwierdzenie przez organizatora.`;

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
