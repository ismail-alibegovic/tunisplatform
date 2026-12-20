import { z } from "zod";

export const ActiveLocaleSchema = z.enum(["en", "pl", "fr", "de", "it", "bs"]);
export type DomainActiveLocale = z.infer<typeof ActiveLocaleSchema>;

export const DEPARTURE_HUB_SLUGS = [
  "monastir",
  "tunis",
  "hammamet",
  "mahdia",
  "sousse",
  "port-el-kantaoui",
] as const;

export const DepartureHubSlugSchema = z.enum(DEPARTURE_HUB_SLUGS);
export type DepartureHubSlug = z.infer<typeof DepartureHubSlugSchema>;

export const EXPERIENCE_CATEGORY_SLUGS = [
  "cultural-historical",
  "sahara-desert",
  "mediterranean-coastal",
  "adventure-outdoor",
  "family",
] as const;

export const ExperienceCategorySlugSchema = z.enum(EXPERIENCE_CATEGORY_SLUGS);
export type ExperienceCategorySlug = z.infer<
  typeof ExperienceCategorySlugSchema
>;

export const TourTypeSchema = z.enum(["group", "private"]);
export type TourType = z.infer<typeof TourTypeSchema>;

export const PricingBasisSchema = z.enum([
  "per-person",
  "on-request",
]);
export type PricingBasis = z.infer<typeof PricingBasisSchema>;

export const CurrencyCodeSchema = z.enum(["EUR", "PLN", "TND"]);
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;

export const DayOfWeekSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
export type DayOfWeek = z.infer<typeof DayOfWeekSchema>;

export const CheckpointTypeSchema = z.enum([
  "departure",
  "transit",
  "attraction",
  "overnight",
  "return",
]);
export type CheckpointType = z.infer<typeof CheckpointTypeSchema>;

export const SEASONS = [
  "spring",
  "summer",
  "peak-summer",
  "autumn",
  "winter",
] as const;
export const SeasonSchema = z.enum(SEASONS);
export type Season = z.infer<typeof SeasonSchema>;

export const SEASON_FILTERS = ["all", ...SEASONS] as const;
export const SeasonFilterSchema = z.enum(SEASON_FILTERS);
export type SeasonFilter = z.infer<typeof SeasonFilterSchema>;

export const MAX_TOUR_DURATION_DAYS = 14 as const;
export const DEFAULT_CHILD_MAX_AGE = 12 as const;
export const CHILD_DISCOUNT_FACTOR = 0.5 as const;

export const WeatherDependencyLevelSchema = z.enum(["low", "moderate", "high"]);
export type WeatherDependencyLevel = z.infer<
  typeof WeatherDependencyLevelSchema
>;

export const WeatherDependencySchema = z.object({
  level: WeatherDependencyLevelSchema,
  note: z.string().min(1),
});
export type WeatherDependency = z.infer<typeof WeatherDependencySchema>;

export const ConfirmationStatusSchema = z.enum([
  "demo-illustrative",
  "sample-unconfirmed",
  "operator-confirmed",
]);
export type ConfirmationStatus = z.infer<typeof ConfirmationStatusSchema>;

export const VerificationStatusSchema = z.enum([
  "source-verified",
  "inferred-demo",
  "requires-client-confirmation",
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const IsoDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const TourImageSchema = z.object({
  id: z.string().min(1),
  src: z.string().min(1),
  alt: z.string().min(1),
  caption: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  credit: z.string().optional(),
  license: z.string().optional(),
  isPrimary: z.boolean().optional(),
});
export type TourImage = z.infer<typeof TourImageSchema>;

export const CountryStatusSchema = z.enum(["active", "planned"]);
export type CountryStatus = z.infer<typeof CountryStatusSchema>;

export const CountryDefinitionSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  plName: z.string().min(1),
  status: CountryStatusSchema,
  defaultRegionSlug: z.string().nullable().default(null),
  regionSlugs: z.array(z.string()).default([]),
  currency: CurrencyCodeSchema.default("EUR"),
  tagline: z.string().min(1),
  plTagline: z.string().min(1),
  heroImageId: z.string().min(1),
});
export type CountryDefinition = z.infer<typeof CountryDefinitionSchema>;

export const DepartureCitySchema = z.object({
  slug: DepartureHubSlugSchema,
  countrySlug: z.string().min(1).optional(),
  name: z.string().min(1),
  region: z.string().min(1),
  isPrimaryHub: z.boolean(),
  coordinates: z.tuple([z.number(), z.number()]),
  description: z.string().min(1),
  heroImageId: z.string().optional(),
  pickupNotes: z.string().optional(),
});
export type DepartureCity = z.infer<typeof DepartureCitySchema>;

export const PickupLocationSchema = z.object({
  id: z.string().min(1),
  citySlug: DepartureHubSlugSchema,
  name: z.string().min(1),
  zone: z.string().min(1),
  pickupWindow: z.string().min(1),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  notes: z.string().optional(),
});
export type PickupLocation = z.infer<typeof PickupLocationSchema>;

export const TourScheduleSchema = z.object({
  departureTime: z.string().min(1),
  returnTime: z.string().min(1),
  pickupWindowStart: z.string().optional(),
  pickupWindowEnd: z.string().optional(),
  durationHours: z.number().positive(),
  durationDays: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS).default(1),
  overnightIncluded: z.boolean().default(false),
  scheduleNote: z.string().optional(),
});
export type TourSchedule = z.infer<typeof TourScheduleSchema>;

export const TourAvailabilitySchema = z.object({
  availableDaysOfWeek: z.array(DayOfWeekSchema).min(1),
  blackoutDates: z.array(IsoDateStringSchema).default([]),
  dateExceptions: z.array(IsoDateStringSchema).default([]),
  seasonStart: IsoDateStringSchema.optional(),
  seasonEnd: IsoDateStringSchema.optional(),
  availableSeasons: z.array(SeasonSchema).min(1).optional(),
  operatingMonths: z.array(z.number().int().min(1).max(12)).min(1).optional(),
  minAdvanceHours: z.number().int().min(0).default(12),
  maxAdvanceDays: z.number().int().positive().default(365),
  instantConfirmation: z.boolean().default(true),
  availabilityStatusOverride: z
    .enum(["on-request", "to-be-confirmed"])
    .optional(),
  capacityByDate: z.record(z.string(), z.number().int().nonnegative()).optional(),
  availabilityNote: z.string().optional(),
});
export type TourAvailability = z.infer<typeof TourAvailabilitySchema>;

export const TourPriceRuleSchema = z.object({
  id: z.string().min(1),
  basis: PricingBasisSchema,
  currency: CurrencyCodeSchema.default("EUR"),
  adultPrice: z.number().nonnegative().nullable().default(null),
  childPrice: z.number().nonnegative().nullable().default(null),
  freeUnderAge: z.number().int().min(0).max(12).optional(),
  childMaxAge: z.number().int().min(1).max(17).default(DEFAULT_CHILD_MAX_AGE),
  minParticipants: z.number().int().min(1).default(1),
  maxParticipants: z.number().int().min(1).default(50),
  depositPercentage: z.number().min(0).max(100).default(30),
  priceNote: z.string().optional(),
  /** Who set this price: the client, a proposal awaiting the operator, or nobody yet. */
  priceStatus: z.enum(["client-confirmed", "proposed", "on-request"]).optional(),
});
export type TourPriceRule = z.infer<typeof TourPriceRuleSchema>;

export const VariantOptionSchema = z.enum(["hotel", "camp", "without-meal", "with-meal"]);
export type VariantOption = z.infer<typeof VariantOptionSchema>;

export const TourVariantSchema = z.object({
  id: z.string().min(1),
  tourType: TourTypeSchema,
  title: z.string().min(1),
  description: z.string().min(1),
  vehicleLabel: z.string().optional(),
  languages: z.array(z.string()).min(1),
  priceRule: TourPriceRuleSchema,
  /** Set when several variants of one tier differ only by the night or the meal. */
  option: VariantOptionSchema.optional(),
});
export type TourVariant = z.infer<typeof TourVariantSchema>;

export const TourDepartureOptionSchema = z.object({
  citySlug: DepartureHubSlugSchema,
  cityName: z.string().min(1),
  isAvailable: z.boolean().default(true),
  schedule: TourScheduleSchema,
  availability: TourAvailabilitySchema,
  pickupLocationIds: z.array(z.string()).default([]),
  variants: z.array(TourVariantSchema).min(1),
  transferNote: z.string().optional(),
  /** Stop order for this city when it differs from the tour default. */
  checkpointOrder: z.array(z.string()).optional(),
  /** Local times per checkpoint id, worked out from real drive times. */
  checkpointTimes: z.record(z.string(), z.string()).optional(),
});
export type TourDepartureOption = z.infer<typeof TourDepartureOptionSchema>;

export const TourCheckpointSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  day: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS),
  type: CheckpointTypeSchema,
  title: z.string().min(1),
  locationName: z.string().min(1),
  coordinates: z.tuple([z.number(), z.number()]),
  illustrativeTime: z.string().min(1),
  durationMinutes: z.number().int().min(0),
  imageId: z.string().optional(),
  summary: z.string().min(1),
  expandableNotes: z.string().optional(),
  attractionId: z.string().optional(),
});
export type TourCheckpoint = z.infer<typeof TourCheckpointSchema>;

export const OptionalExtraSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  pricingBasis: z.enum(["per-person", "per-booking"]),
  price: z.number().nonnegative(),
  currency: CurrencyCodeSchema.default("EUR"),
  maxQuantity: z.number().int().positive().optional(),
});
export type OptionalExtra = z.infer<typeof OptionalExtraSchema>;

export const GUIDE_LANGUAGES = [
  "en",
  "pl",
  "fr",
  "de",
  "it",
  "bs",
  "sr",
] as const;
export const GuideLanguageSchema = z.enum(GUIDE_LANGUAGES);
export type GuideLanguage = z.infer<typeof GuideLanguageSchema>;

/** Text written in every active language, kept next to the data it describes. */
export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  pl: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

/** Whether a meal is part of the offer. "to-confirm" until the operator says so. */
export const MealStatusSchema = z.enum([
  "included",
  "not-included",
  "optional",
  "to-confirm",
]);
export type MealStatus = z.infer<typeof MealStatusSchema>;

export const MEALS = ["breakfast", "lunch", "dinner"] as const;
export type Meal = (typeof MEALS)[number];

export const AccommodationTypeSchema = z.enum([
  "hotel",
  "beach-hotel",
  "rural-guesthouse",
  "traditional-house",
  "desert-camp",
]);
export type AccommodationType = z.infer<typeof AccommodationTypeSchema>;

/**
 * "illustrative": a category only, no property chosen.
 * "proposed": a property suggested to the operator, not agreed.
 * "operator-confirmed": the operator has booked or approved it.
 */
export const AccommodationStatusSchema = z.enum([
  "illustrative",
  "proposed",
  "operator-confirmed",
]);
export type AccommodationStatus = z.infer<typeof AccommodationStatusSchema>;

export const RoomTypeSchema = z.enum(["single", "double", "twin", "triple", "family"]);
export type RoomType = z.infer<typeof RoomTypeSchema>;

export const CircuitAccommodationSchema = z.object({
  id: z.string().min(1),
  type: AccommodationTypeSchema,
  place: LocalizedTextSchema,
  /** The standard category, e.g. "4-star hotel" or "rural guesthouse". */
  category: LocalizedTextSchema,
  /** The VIP category, when it differs. */
  vipCategory: LocalizedTextSchema.optional(),
  /** A property name only once the operator confirms it. */
  name: z.string().min(1).nullable().default(null),
  status: AccommodationStatusSchema.default("illustrative"),
  description: LocalizedTextSchema,
  roomTypes: z.array(RoomTypeSchema).min(1).default(["single", "double", "twin"]),
  imageId: z.string().optional(),
  /** True when the photo shows the area or the kind of stay, not this property. */
  imageIllustrative: z.boolean().default(true),
  /** The guest's own hotel: not chosen, booked or priced by the operator. */
  guestOwn: z.boolean().default(false),
});
export type CircuitAccommodation = z.infer<typeof CircuitAccommodationSchema>;

export const CircuitDaySchema = z.object({
  day: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS),
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  meals: z.object({
    breakfast: MealStatusSchema,
    lunch: MealStatusSchema,
    dinner: MealStatusSchema,
  }),
  /** Where the night is spent; null on the last day. */
  accommodationId: z.string().min(1).nullable(),
  /** Only when no road route exists; otherwise worked out from the road. */
  estimatedKm: z.number().nonnegative().optional(),
  estimatedDriveMinutes: z.number().int().nonnegative().optional(),
  /** Free time at the hotel, with no driving. */
  leisure: z.boolean().default(false),
});
export type CircuitDay = z.infer<typeof CircuitDaySchema>;

export const OptionalExperienceSchema = z.object({
  id: z.string().min(1),
  day: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS).optional(),
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  /** Null until the operator sets a price: shown as "on request". */
  price: z.number().positive().nullable().default(null),
  pricingBasis: z.enum(["per-person", "per-booking"]).default("per-person"),
});
export type OptionalExperience = z.infer<typeof OptionalExperienceSchema>;

export const CircuitEndpointSchema = z.enum([
  "hotel",
  "monastir-airport",
  "enfidha-airport",
  "tunis-airport",
]);
export type CircuitEndpoint = z.infer<typeof CircuitEndpointSchema>;

export const CircuitSourceSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  productIds: z.array(z.string()).default([]),
});

/**
 * What a multi-day product holds beyond an excursion: nights, stays, meals,
 * arrival and departure, tiers and the facts still to confirm. Country-neutral.
 */
export const CircuitPlanSchema = z.object({
  nights: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS - 1),
  arrival: z.array(CircuitEndpointSchema).min(1),
  departure: z.array(CircuitEndpointSchema).min(1),
  endpointNote: LocalizedTextSchema,
  days: z.array(CircuitDaySchema).min(1),
  accommodations: z.array(CircuitAccommodationSchema).min(1),
  optionalExperiences: z.array(OptionalExperienceSchema).default([]),
  tierComparison: z
    .array(
      z.object({
        label: LocalizedTextSchema,
        standard: LocalizedTextSchema,
        vip: LocalizedTextSchema,
      }),
    )
    .default([]),
  guideLanguages: z.array(GuideLanguageSchema).min(1),
  groupSize: z.object({
    min: z.number().int().min(1),
    max: z.number().int().min(1),
  }),
  familySuitability: z.object({
    level: z.enum(["all-ages", "older-children", "adults"]),
    note: LocalizedTextSchema,
  }),
  pricing: z.object({
    /** Per person, per stay; null when the operator has not set it. */
    singleSupplement: z.number().positive().nullable().default(null),
    childRule: LocalizedTextSchema,
    occupancy: LocalizedTextSchema,
  }),
  /** Nights the guest may add at a beach hotel in one of the hubs. */
  beachNights: z
    .object({ min: z.number().int().min(1), max: z.number().int().min(1) })
    .optional(),
  importantInfo: z.array(LocalizedTextSchema).default([]),
  sources: z.array(CircuitSourceSchema).default([]),
});
export type CircuitPlan = z.infer<typeof CircuitPlanSchema>;

export const TourSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  countrySlug: z.string().min(1).optional(),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  category: ExperienceCategorySlugSchema,
  secondaryCategories: z.array(ExperienceCategorySlugSchema).default([]),
  destinationRegion: z.string().min(1),
  featured: z.boolean().default(false),
  featuredPriority: z.number().int().optional(),
  primaryDepartureCity: DepartureHubSlugSchema,
  departureCitySlugs: z.array(DepartureHubSlugSchema).min(1),
  departureOptions: z.array(TourDepartureOptionSchema).min(1),
  durationLabel: z.string().min(1),
  durationDays: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS),
  durationHours: z.number().positive(),
  tourTypes: z.array(TourTypeSchema).min(1),
  summary: z.string().min(1),
  editorialDescription: z.string().min(1),
  highlights: z.array(z.string()).min(1),
  included: z.array(z.string()).min(1),
  excluded: z.array(z.string()).min(1),
  goodToKnow: z.array(z.string()).default([]),
  languages: z.array(z.string()).min(1),
  difficulty: z.enum(["easy", "moderate", "active"]).default("easy"),
  familyFriendly: z.boolean().default(true),
  images: z.array(TourImageSchema).min(1),
  checkpoints: z.array(TourCheckpointSchema).min(2),
  optionalExtras: z.array(OptionalExtraSchema).default([]),
  cancellationPolicy: z.string().min(1),
  availableSeasons: z
    .array(SeasonSchema)
    .min(1)
    .default(["spring", "summer", "peak-summer", "autumn", "winter"]),
  operatingMonths: z.array(z.number().int().min(1).max(12)).min(1).optional(),
  recommendedSeasons: z
    .array(SeasonSchema)
    .min(1)
    .default(["spring", "autumn"]),
  seasonalNote: z.string().optional(),
  weatherDependency: WeatherDependencySchema.default({
    level: "low",
    note: "Operates in most conditions; outdoor stops may adjust in heavy rain or strong winds.",
  }),
  confirmationStatus: ConfirmationStatusSchema.default("demo-illustrative"),
  verificationStatus: VerificationStatusSchema.default("inferred-demo"),
  sourceUrls: z.array(z.string()).default([]),
  /** Multi-day detail: stays, meals, arrival and departure. Circuits only. */
  circuit: CircuitPlanSchema.optional(),
});
export type Tour = z.infer<typeof TourSchema>;

export const VISITOR_REQUIREMENTS = [
  "modest-dress",
  "worship-times",
  "ticketed",
  "uneven-ground",
  "steps",
  "sun",
  "swim",
] as const;
export type VisitorRequirement = (typeof VISITOR_REQUIREMENTS)[number];

const LocalizedPlaceSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
});

/** One record per place, reused by excursions, maps and the trip builder. */
export const AttractionSchema = z.object({
  id: z.string().min(1),
  countrySlug: z.string().min(1),
  region: z.string().min(1),
  category: z.enum([
    "religious-site",
    "monument",
    "old-town",
    "archaeology",
    "museum",
    "fortress",
    "village",
    "craft-town",
    "viewpoint",
    "marina",
    "nature",
    "desert",
  ]),
  coordinates: z.tuple([z.number(), z.number()]),
  visitMinutes: z.number().int().positive(),
  coverImageId: z.string().min(1),
  imageIds: z.array(z.string()).default([]),
  requirements: z.array(z.enum(VISITOR_REQUIREMENTS)).default([]),
  accessibility: z.enum(["good", "partial", "limited"]),
  openingNote: z.string().optional(),
  en: LocalizedPlaceSchema,
  pl: LocalizedPlaceSchema,
  sourceUrls: z.array(z.string()).min(1),
  verificationStatus: VerificationStatusSchema,
});
export type Attraction = z.infer<typeof AttractionSchema>;


const LocalizedGuideSchema = z.object({
  role: z.string().min(1),
  bio: z.string().min(1),
});

export const GuideSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  countrySlug: z.string().min(1),
  order: z.number().int(),
  available: z.boolean(),
  /** Null until the guide supplies an approved photo. Never generated. */
  photoImageId: z.string().nullable(),
  yearsOfExperience: z.number().int().positive(),
  languages: z.array(GuideLanguageSchema).min(1),
  specialties: z.array(z.string()).default([]),
  regions: z.array(z.string()).default([]),
  tourSlugs: z.array(z.string()).default([]),
  en: LocalizedGuideSchema,
  pl: LocalizedGuideSchema,
});
export type Guide = z.infer<typeof GuideSchema>;

/** Road geometry per departure city, precomputed by scripts/build-routes.mjs. */
export const RoadRouteSchema = z.object({
  key: z.string(),
  geometry: z.string().min(1),
  km: z.number().positive(),
  legs: z.array(z.object({ km: z.number(), minutes: z.number() })),
});
export type RoadRoute = z.infer<typeof RoadRouteSchema>;

export const CollectionItemSchema = z.object({
  tourSlug: z.string().min(1),
  recommendedDay: z.number().int().min(1).max(MAX_TOUR_DURATION_DAYS).optional(),
  editorialNote: z.string().optional(),
});
export type CollectionItem = z.infer<typeof CollectionItemSchema>;

export const CollectionSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  description: z.string().min(1),
  idealFor: z.string().min(1),
  recommendedHub: DepartureHubSlugSchema,
  durationBadge: z.string().min(1),
  heroImageId: z.string().min(1),
  items: z.array(CollectionItemSchema).min(1),
  featured: z.boolean().default(false),
  seasonFocus: z.array(SeasonSchema).min(1).optional(),
  filteredToursHref: z.string().min(1).optional(),
});
export type Collection = z.infer<typeof CollectionSchema>;

export const TravellerSchema = z
  .object({
    id: z.string().optional(),
    fullName: z.string().trim().optional(),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
    email: z.string().trim().email("Valid email address is required").optional(),
    phone: z.string().trim().min(6, "Phone number is required").optional(),
    whatsapp: z.string().trim().optional(),
    nationality: z.string().trim().optional(),
    type: z.enum(["adult", "child", "infant"]).default("adult"),
    age: z.number().int().min(0).max(110).optional(),
    dietaryOrAccessibilityNotes: z.string().trim().optional(),
  })
  .refine(
    (val) =>
      Boolean(val.fullName && val.fullName.length > 0) ||
      Boolean(
        val.firstName &&
          val.firstName.length > 0 &&
          val.lastName &&
          val.lastName.length > 0,
      ),
    {
      message: "Traveller must have fullName or both firstName and lastName",
    },
  );
export type Traveller = z.infer<typeof TravellerSchema>;

export const LeadTravellerSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().trim().optional(),
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().min(6, "Phone or WhatsApp number is required"),
  whatsapp: z.string().trim().optional(),
  nationality: z.string().trim().optional(),
  type: z.enum(["adult", "child", "infant"]).default("adult"),
  age: z.number().int().min(0).max(110).optional(),
  dietaryOrAccessibilityNotes: z.string().trim().optional(),
});
export type LeadTraveller = z.infer<typeof LeadTravellerSchema>;

export const PromoCodeValidationResultSchema = z.object({
  valid: z.boolean(),
  code: z.string(),
  discountPercentage: z.number().min(0).max(100),
  discountAmount: z.number().nonnegative(),
  label: z.string().nullable(),
  reason: z.string().nullable(),
});
export type PromoCodeValidationResult = z.infer<
  typeof PromoCodeValidationResultSchema
>;

export const PromoDiscountSummarySchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  percentage: z.number().min(0).max(100),
  amount: z.number().nonnegative(),
});
export type PromoDiscountSummary = z.infer<typeof PromoDiscountSummarySchema>;

export const PaymentModeSchema = z.enum(["full", "deposit", "pay-later"]);
export type PaymentMode = z.infer<typeof PaymentModeSchema>;

export const PaymentMethodSchema = z.enum([
  "card",
  "deposit",
  "pay-later",
  "bank-transfer",
]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PaymentStatusSchema = z.enum([
  "pending",
  "deposit-paid",
  "paid",
  "pay-on-arrival",
  "on-request-quote",
  "refunded",
  "cancelled",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentSchema = z.object({
  id: z.string().min(1),
  method: PaymentMethodSchema,
  mode: PaymentModeSchema,
  currency: CurrencyCodeSchema.default("EUR"),
  depositPercentage: z.number().min(0).max(100),
  totalAmount: z.number().nonnegative().nullable(),
  amountDueNow: z.number().nonnegative().nullable(),
  amountRemaining: z.number().nonnegative().nullable(),
  status: PaymentStatusSchema,
  paidAt: z.string().optional(),
  transactionReference: z.string().optional(),
});
export type Payment = z.infer<typeof PaymentSchema>;

export const SelectedExtraSelectionSchema = z.object({
  extraId: z.string().min(1),
  title: z.string().min(1),
  pricingBasis: z.enum(["per-person", "per-booking"]),
  unitPrice: z.number().nonnegative(),
  quantity: z.number().int().min(1),
  lineTotal: z.number().nonnegative(),
});
export type SelectedExtraSelection = z.infer<
  typeof SelectedExtraSelectionSchema
>;

export const BookingStatusSchema = z.enum([
  "confirmed",
  "pending-confirmation",
  "on-request",
  "cancelled",
  "completed",
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const BookingPricingSummarySchema = z.object({
  basis: PricingBasisSchema,
  currency: CurrencyCodeSchema.default("EUR"),
  isOnRequest: z.boolean(),
  baseTotal: z.number().nonnegative().nullable(),
  extrasTotal: z.number().nonnegative(),
  promoCode: z.string().optional(),
  discountAmount: z.number().nonnegative().optional(),
  discountLabel: z.string().optional(),
  total: z.number().nonnegative().nullable(),
  adultsCount: z.number().int().min(1),
  childrenCount: z.number().int().min(0),
  infantsCount: z.number().int().min(0),
});
export type BookingPricingSummary = z.infer<typeof BookingPricingSummarySchema>;

export const BookingSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  countrySlug: z.string().min(1).optional(),
  tourSlug: z.string().min(1),
  tourTitle: z.string().min(1),
  departureCitySlug: DepartureHubSlugSchema,
  variantId: z.string().min(1),
  variantTitle: z.string().min(1),
  tourType: TourTypeSchema,
  date: IsoDateStringSchema,
  departureTime: z.string().min(1),
  returnTime: z.string().min(1),
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  infants: z.number().int().min(0),
  selectedExtras: z.array(SelectedExtraSelectionSchema).default([]),
  pickupLocationId: z.string().optional(),
  pickupHotel: z.string().trim().min(1),
  hotelName: z.string().trim().optional(),
  leadTraveller: LeadTravellerSchema,
  travellers: z.array(TravellerSchema).default([]),
  promoCode: z.string().optional(),
  discountAmount: z.number().nonnegative().optional(),
  discountLabel: z.string().optional(),
  pricingSummary: BookingPricingSummarySchema,
  payment: PaymentSchema,
  status: BookingStatusSchema,
  specialRequests: z.string().optional(),
  childAges: z.array(z.number().int().min(0).max(17)).optional(),
  guidingLanguage: GuideLanguageSchema.optional(),
  locale: ActiveLocaleSchema.optional(),
  experienceTierLabel: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  isDemoSeed: z.boolean().default(false),
});
export type Booking = z.infer<typeof BookingSchema>;

export const CheckoutDraftSchema = z.object({
  countrySlug: z.string().min(1).optional(),
  tourSlug: z.string().min(1),
  departureCitySlug: DepartureHubSlugSchema,
  variantId: z.string().min(1),
  date: IsoDateStringSchema,
  adults: z.number().int().min(1).default(2),
  children: z.number().int().min(0).default(0),
  infants: z.number().int().min(0).default(0),
  childAges: z.array(z.number().int().min(0).max(17)).default([]),
  guidingLanguage: GuideLanguageSchema.optional(),
  selectedExtraIds: z.array(z.string()).default([]),
  pickupLocationId: z.string().optional(),
  pickupHotel: z.string().default(""),
  hotelName: z.string().optional(),
  travellers: z.array(TravellerSchema).optional(),
  promoCode: z.string().optional(),
  discountAmount: z.number().nonnegative().optional(),
  discountLabel: z.string().optional(),
  paymentMode: PaymentModeSchema.default("deposit"),
  specialRequests: z.string().default(""),
  locale: ActiveLocaleSchema.optional(),
  experienceTierLabel: z.string().optional(),
  updatedAt: z.string().min(1),
});
export type CheckoutDraft = z.infer<typeof CheckoutDraftSchema>;

export const JourneyPointSchema = z.enum([
  "tunis-airport",
  "enfidha-airport",
  "monastir-airport",
  "hotel",
  "open",
]);
export type JourneyPoint = z.infer<typeof JourneyPointSchema>;

export const JourneyRegionSchema = z.enum([
  "tunis",
  "north",
  "cap-bon",
  "sahel",
  "kairouan",
  "oases",
  "dunes",
  "ksour",
]);
export type JourneyRegion = z.infer<typeof JourneyRegionSchema>;

export const JourneyStaySchema = z.enum([
  "simple",
  "comfortable",
  "finest",
  "camp",
]);
export type JourneyStay = z.infer<typeof JourneyStaySchema>;

export const JourneyPaceSchema = z.enum(["calm", "balanced", "full"]);
export type JourneyPace = z.infer<typeof JourneyPaceSchema>;

export const JourneyBudgetSchema = z.enum([
  "to-500",
  "500-900",
  "900-1500",
  "from-1500",
  "open",
]);
export type JourneyBudget = z.infer<typeof JourneyBudgetSchema>;

/** What a request for a whole journey says beyond dates and travellers. */
export const JourneyDetailsSchema = z.object({
  kind: z.enum(["circuit", "tailor-made"]),
  tier: z.enum(["standard", "vip"]),
  arrival: JourneyPointSchema.optional(),
  departure: JourneyPointSchema.optional(),
  regions: z.array(JourneyRegionSchema).default([]),
  stay: JourneyStaySchema.optional(),
  pace: JourneyPaceSchema.optional(),
  budget: JourneyBudgetSchema.optional(),
  /** The traveller asked the team to suggest a departure date. */
  dateOpen: z.boolean().default(false),
  /** The ready circuit this journey was changed from. */
  basedOn: z.string().max(120).optional(),
  /** Stops of that circuit the traveller would rather leave out. */
  skip: z.array(z.string().max(160)).max(40).optional(),
  /** Rooms wanted, e.g. one double and one single. */
  rooms: z
    .object({
      double: z.number().int().min(0).max(20),
      twin: z.number().int().min(0).max(20),
      single: z.number().int().min(0).max(20),
      triple: z.number().int().min(0).max(20),
    })
    .optional(),
  guideLanguage: GuideLanguageSchema.optional(),
  /** Optional experiences of the circuit the traveller would like. */
  experiences: z.array(z.string().max(80)).max(30).optional(),
  /** Nights added at a beach hotel after the circuit. */
  beachNights: z.number().int().min(0).max(13).optional(),
  /** Free days added along the route. */
  leisureDays: z.number().int().min(0).max(7).optional(),
  /** Places the traveller would like to add. */
  addPlaces: z.string().max(400).optional(),
});
export type JourneyDetails = z.infer<typeof JourneyDetailsSchema>;

export const CustomTripRequestSchema = z.object({
  id: z.string().min(1).optional(),
  reference: z.string().min(1).optional(),
  countrySlug: z.string().min(1).optional(),
  departureCitySlug: DepartureHubSlugSchema,
  preferredStartDate: IsoDateStringSchema,
  durationDays: z.number().int().min(1).max(14),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50).default(0),
  /** Under 3: free on some Standard excursions, the child rate elsewhere. */
  infants: z.number().int().min(0).max(20).optional(),
  preferredStyle: z
    .enum(["private-luxury", "private-standard", "small-group", "family"])
    .default("private-standard"),
  interests: z.array(ExperienceCategorySlugSchema).default([]),
  selectedTourSlugs: z.array(z.string()).default([]),
  budgetBand: z
    .enum(["essential", "comfort", "signature", "bespoke"])
    .default("comfort"),
  pickupHotel: z.string().trim().optional(),
  journey: JourneyDetailsSchema.optional(),
  /** Night or meal chosen per excursion, where one is offered. */
  selectedOptions: z
    .array(z.object({ tourSlug: z.string().min(1), option: VariantOptionSchema }))
    .optional(),
  /** The package the plan was built from, and its price per adult at the time. */
  packageOffer: z
    .object({
      slug: z.string().min(1),
      eligible: z.boolean(),
      subtotalPerAdult: z.number().nonnegative(),
      supplementsPerAdult: z.number().nonnegative(),
      discountPerAdult: z.number().nonnegative(),
      totalPerAdult: z.number().nonnegative(),
      status: z.enum(["proposed", "operator-confirmed"]),
    })
    .optional(),
  leadTraveller: LeadTravellerSchema,
  notes: z.string().trim().max(2000).optional(),
  status: z
    .enum(["submitted", "reviewing", "quoted", "archived"])
    .default("submitted"),
  locale: ActiveLocaleSchema.optional(),
  createdAt: z.string().optional(),
});
export type CustomTripRequest = z.infer<typeof CustomTripRequestSchema>;

export const TRANSFER_DIRECTIONS = [
  "airport-to-hotel",
  "hotel-to-airport",
  "private-transfer",
] as const;
export const TransferDirectionSchema = z.enum(TRANSFER_DIRECTIONS);
export type TransferDirection = z.infer<typeof TransferDirectionSchema>;

export const TransferRequestInputSchema = z.object({
  direction: TransferDirectionSchema,
  airport: z.string().trim().min(1, "Airport or pickup point is required"),
  destinationOrHotel: z
    .string()
    .trim()
    .min(1, "Destination city or hotel is required"),
  date: IsoDateStringSchema,
  time: z.string().trim().min(1, "Pickup or flight time is required"),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50).default(0),
  luggage: z.number().int().min(0).max(50).default(2),
  flightNumber: z.string().trim().max(32).optional(),
  customerName: z.string().trim().min(1, "Full name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().min(6, "Phone or WhatsApp number is required"),
  notes: z.string().trim().max(2000).optional(),
  locale: ActiveLocaleSchema.optional(),
});
export type TransferRequestInput = z.infer<typeof TransferRequestInputSchema>;

export const TransferRequestSchema = TransferRequestInputSchema.extend({
  id: z.string().min(1).optional(),
  reference: z.string().min(1),
  createdAt: z.string().min(1),
  demoOnly: z.literal(true).default(true),
});
export type TransferRequest = z.infer<typeof TransferRequestSchema>;
