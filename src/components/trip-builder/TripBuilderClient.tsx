"use client";

import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import {
  findListedHotelByName,
  getListedHotel,
  hasHotelList,
  hasPickupSchedule,
  plannedPickupText,
} from "@/lib/hotelPickup";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToday } from "@/lib/useToday";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Minus,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PlanMap } from "@/components/trip-builder/PlanMap";
import { PlanShare } from "@/components/trip-builder/PlanShare";
import { SavedPlans } from "@/components/trip-builder/SavedPlans";
import { TransferEnquiryForm } from "@/components/trip-builder/TransferEnquiryForm";
import {
  DAY_KIND_LABEL,
  getDayKind,
  VisualTripReview,
  type VisualDayEntry,
} from "@/components/trip-builder/VisualTripReview";
import {
  detectDayOverloads,
  detectFarApart,
  type BuilderAttraction,
  type BuilderAttractionItem,
  type BuilderLineItem,
} from "@/components/trip-builder/tripBuilderTypes";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Modal } from "@/components/ui/Modal";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale } from "@/config/locales";
import {
  DEFAULT_COUNTRY_SLUG,
  getAllCountries,
  getLocalizedCountryCopy,
} from "@/config/countries";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  detectTripConflicts,
  getNextAvailableDates,
  isDateAvailableForTour,
  type PlannedTripItem,
  type TripConflict,
  type TripConflictSuggestion,
} from "@/lib/availability";
import type { ExtendedCollection } from "@/lib/data";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatInfantsCount,
  formatDateLocalized,
  formatDaysCount,
  formatDurationLocalized,
  formatPriceEur,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import { pickLocalized } from "@/lib/i18n/catalog";
import {
  calculateBookingPrice,
  calculateTripSummaryTotal,
  type TripPricedItemInput,
} from "@/lib/pricing";
import {
  addToPlan,
  dayChoicesFor,
  lateReturnMorning,
  nextOpenDate,
  occupiedDays,
  placeNewTrip,
  runsDuringStay,
  spanOf,
  type DayChoice,
  type Placement,
  type PlannedTrip,
} from "@/lib/planEdit";
import { quoteService } from "@/lib/services/quoteService";
import { getTripDraft } from "@/lib/storage";
import {
  decodePlan,
  isPlanEmpty,
  type SavedPlan,
  type TripPlan,
} from "@/lib/tripPlan";
import {
  addDaysToIsoDate,
  cn,
  parseIsoDate,
  toIsoDateString,
} from "@/lib/utils";
import { formatClock } from "@/lib/dayline";
import {
  CustomTripRequestSchema,
  type CustomTripRequest,
  type DepartureCity,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type PickupLocation,
  type Tour,
  type VariantOption,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";
import { hubRegion, tourServesRegion } from "@/lib/hubRegion";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { PackageRecap } from "@/components/packages/PackageRecap";
import { getPackage, packageCities, pricePlan, unitPrice, variantChoices } from "@/lib/packages";

export interface TripBuilderClientProps {
  tours: Tour[];
  attractions: BuilderAttraction[];
  collections: ExtendedCollection[];
  departureCities: DepartureCity[];
  pickupLocations: PickupLocation[];
}

interface AvailabilityWarning {
  itemId: string;
  tourSlug: string;
  tourTitle: string;
  date: string;
  reason: string;
  nextAvailableDate: string | null;
}

const UNDERLINE_INPUT = "field mt-1.5";

const PILL_CONTROL = "field";

const LABEL = "block text-[13px] font-medium text-slate";
const PICKER_PAGE = 8;

function ShowWholeList({
  total,
  shown,
  onShow,
  locale,
}: {
  total: number;
  shown: boolean;
  onShow: () => void;
  locale: ActiveLocale;
}) {
  if (shown || total <= PICKER_PAGE) return null;
  return (
    <button
      type="button"
      data-testid="tb-picker-show-all"
      onClick={onShow}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/20 px-5 text-[15px] font-bold hover:border-petrol"
    >
      {tx(locale, "Show all {0}", "Pokaż wszystkie ({0})", total)}
    </button>
  );
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

/** Ages that stand for "child" and "under 3" when a price is worked out. */
const CHILD_AGE_FOR_PRICING = 6;
const INFANT_AGE_FOR_PRICING = 1;

const ROUND_BTN =
  "grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-ink transition-colors hover:bg-linen disabled:cursor-default disabled:opacity-30";

/** The longest stay one plan can show. */
const MAX_PLAN_DAYS = 14;

function getDefaultStartDate(): string {
  return addDaysToIsoDate(toIsoDateString(new Date()), 7) ?? "2026-06-15";
}

function resolveBudgetBand(
  budgetEur: number,
  adults: number,
): CustomTripRequest["budgetBand"] {
  const perPerson = budgetEur / Math.max(1, adults);
  if (perPerson < 220) return "essential";
  if (perPerson < 450) return "comfort";
  if (perPerson < 850) return "signature";
  return "bespoke";
}

function getDaysBetween(startIso: string, endIso: string): string[] {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return [startIso];

  const diff = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  const count = Math.min(MAX_PLAN_DAYS, Math.max(1, diff + 1));
  const dates: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const next = addDaysToIsoDate(startIso, i);
    if (next) dates.push(next);
  }
  return dates;
}

function findMatchingVariant(
  tour: Tour,
  citySlug: DepartureHubSlug,
  transportPreference: "shared" | "private",
  choice?: VariantOption | null,
) {
  const option =
    tour.departureOptions.find(
      (opt) => opt.citySlug === citySlug && opt.isAvailable,
    ) ??
    tour.departureOptions.find((opt) => opt.isAvailable) ??
    tour.departureOptions[0];

  if (!option) return { option: undefined, variant: undefined };

  const desiredType = transportPreference === "private" ? "private" : "group";
  const variant =
    (choice
      ? option.variants.find((v) => v.tourType === desiredType && v.option === choice)
      : undefined) ??
    option.variants.find((v) => v.tourType === desiredType) ??
    option.variants[0];

  return { option, variant };
}

function getTierUnitPrice(
  tour: Tour,
  citySlug: DepartureHubSlug,
  tourType: "group" | "private",
): number | null {
  const option =
    tour.departureOptions.find(
      (opt) => opt.citySlug === citySlug && opt.isAvailable,
    ) ??
    tour.departureOptions.find((opt) => opt.isAvailable) ??
    tour.departureOptions[0];
  if (!option) return null;
  const variant = option.variants.find((v) => v.tourType === tourType);
  if (!variant || variant.priceRule.basis === "on-request") return null;
  return variant.priceRule.adultPrice ?? null;
}

function localizeTripConflict(
  conflict: TripConflict,
  locale: ActiveLocale,
  plannedById: Map<string, PlannedTripItem>,
  tourBySlug: Map<string, Tour>,
  stayCity: DepartureHubSlug,
): TripConflict {
  if (locale === "en") {
    const readable = (text: string) =>
      text.replace(/\d{4}-\d{2}-\d{2}/g, (iso) => formatDateLocalized(iso, "en"));
    return {
      ...conflict,
      message: readable(conflict.message),
      suggestions: conflict.suggestions?.map((suggestion) => ({
        ...suggestion,
        label: readable(suggestion.label),
      })),
    };
  }

  const firstItem = plannedById.get(conflict.itemIds[0]);
  const secondItem = conflict.itemIds[1]
    ? plannedById.get(conflict.itemIds[1])
    : undefined;
  const day = (iso: string | undefined) => (iso ? formatDateLocalized(iso, locale) : "");
  const cityName = (slug: string) => getDepartureHubMeta(slug, locale)?.name ?? slug;

  const localizedSuggestions = conflict.suggestions?.map((sug) => {
    const targetItem = plannedById.get(sug.itemId);
    if (sug.type === "reschedule-date" && sug.date) {
      return {
        ...sug,
        label: fill(tx(locale, "Move “{title}” to {date}", "Przenieś „{title}” na {date}"), {
          title: targetItem?.tourTitle ?? "",
          date: day(sug.date),
        }),
      };
    }
    if (sug.type === "switch-departure-city" && sug.citySlug) {
      return {
        ...sug,
        label: fill(tx(locale, "Switch departure to {city}", "Zmień wyjazd na: {city}"), {
          city: cityName(sug.citySlug),
        }),
      };
    }
    if (sug.type === "alternative-tour" && sug.tourSlug) {
      const altTour = tourBySlug.get(sug.tourSlug);
      return {
        ...sug,
        label: fill(tx(locale, "Try “{title}” ({date})", "Wypróbuj „{title}” ({date})"), {
          title: altTour?.title ?? sug.tourSlug,
          date: day(targetItem?.date),
        }),
      };
    }
    return sug;
  });

  let message = conflict.message;
  const dateStr = day(conflict.affectedDates[0]);

  switch (conflict.code) {
    case "CITY_NOT_SUPPORTED":
      if (firstItem) {
        message = fill(tx(locale, "“{title}” does not leave from {city}.", "„{title}” nie wyrusza z miasta {city}."), {
          title: firstItem.tourTitle,
          city: cityName(firstItem.departureCitySlug),
        });
      }
      break;
    case "OUT_OF_SEASON":
      if (firstItem) {
        message = fill(tx(locale, "“{title}” does not run in this season on {date}.", "„{title}” nie kursuje w tym sezonie w dniu {date}."), {
          title: firstItem.tourTitle,
          date: dateStr,
        });
      }
      break;
    case "BLACKOUT_DATE":
      if (firstItem) {
        message = fill(tx(locale, "“{title}” has no departure on {date} (calendar exception).", "„{title}” nie ma zaplanowanego wyjazdu w dniu {date} (wyjątek w kalendarzu)."), {
          title: firstItem.tourTitle,
          date: dateStr,
        });
      }
      break;
    case "DAY_OF_WEEK_UNAVAILABLE":
      if (firstItem) {
        message = fill(tx(locale, "“{title}” does not run on the chosen weekday ({date}).", "„{title}” nie kursuje w wybrany dzień tygodnia ({date})."), {
          title: firstItem.tourTitle,
          date: dateStr,
        });
      }
      break;
    case "DUPLICATE_TOUR_SAME_DAY":
      if (firstItem) {
        message = fill(tx(locale, "“{title}” is planned twice on {date}.", "Wycieczka „{title}” została zaplanowana dwukrotnie na dzień {date}."), {
          title: firstItem.tourTitle,
          date: dateStr,
        });
      }
      break;
    case "MULTI_DAY_OVERLAP":
      if (firstItem && secondItem) {
        const multi = firstItem.durationDays > 1 ? firstItem : secondItem;
        const other = firstItem.durationDays > 1 ? secondItem : firstItem;
        message = fill(
          tx(
            locale,
            "“{multi}” ({days}-day programme) takes up days 1–{days} and overlaps “{other}” ({dates}).",
            "„{multi}” (program {days}-dniowy) zajmuje dni 1–{days}, nakładając się na „{other}” ({dates}).",
          ),
          {
            multi: multi.tourTitle,
            other: other.tourTitle,
            days: String(multi.durationDays),
            dates: conflict.affectedDates.map(day).join(", "),
          },
        );
      }
      break;
    case "INCOMPATIBLE_DEPARTURE_CITY":
      if (firstItem && secondItem) {
        const values = {
          a: cityName(firstItem.departureCitySlug),
          b: cityName(secondItem.departureCitySlug),
          date: dateStr,
        };
        message =
          conflict.severity === "error"
            ? fill(tx(locale, "You cannot leave from both {a} and {b} on the same day ({date}).", "Nie można wyruszyć jednocześnie z miasta {a} i {b} tego samego dnia ({date})."), values)
            : fill(tx(locale, "The departure towns are in two different regions ({a} and {b}). Check where your hotel is.", "Wybrane miasta wyjazdu obejmują dwa różne regiony ({a} i {b}) — potwierdź lokalizację swojego hotelu."), values);
      }
      break;
    case "ISLAND_MAINLAND_MIX":
      if (firstItem && !secondItem) {
        message = fill(
          tx(
            locale,
            "“{title}” leaves from {city}, but your stay is in {stay}. Djerba and the mainland cannot be combined, because no transfer links them. Remove it or change where you stay.",
            "„{title}” wyrusza z miasta {city}, a Twój pobyt jest w miejscowości {stay}. Dżerby i kontynentu nie można łączyć, bo nie ma między nimi transferu. Usuń wycieczkę albo zmień miejsce pobytu.",
          ),
          { title: firstItem.tourTitle, city: cityName(firstItem.departureCitySlug), stay: cityName(stayCity) },
        );
      }
      if (firstItem && secondItem) {
        const island = hubRegion(firstItem.departureCitySlug) === "island" ? firstItem : secondItem;
        const mainland = island === firstItem ? secondItem : firstItem;
        message = fill(
          tx(
            locale,
            "“{island}” leaves from Djerba and “{mainland}” from {city}. Djerba and the mainland cannot be combined in one plan, because no transfer links them. Remove one of them.",
            "„{island}” wyrusza z Dżerby, a „{mainland}” z miasta {city}. Dżerby i kontynentu nie można łączyć w jednym planie, bo nie ma między nimi transferu. Usuń jedną z wycieczek.",
          ),
          { island: island.tourTitle, mainland: mainland.tourTitle, city: cityName(mainland.departureCitySlug) },
        );
      }
      break;
    case "SAME_DAY_OVERLAP":
      if (firstItem && secondItem) {
        message = fill(tx(locale, "“{a}” and “{b}” overlap on {date}, or leave too short a gap between them.", "Godziny wycieczek „{a}” oraz „{b}” w dniu {date} nakładają się na siebie lub mają zbyt krótką przerwę."), {
          a: firstItem.tourTitle,
          b: secondItem.tourTitle,
          date: dateStr,
        });
      }
      break;
    case "TIGHT_TRANSFER_WINDOW":
      if (firstItem && secondItem) {
        message = fill(tx(locale, "“{a}” returns late ({back}), leaving little time before “{b}” leaves the next morning ({leave}).", "„{a}” wraca późnym wieczorem ({back}), co zostawia mało czasu przed porannym wyjazdem „{b}” ({leave}) następnego dnia."), {
          a: firstItem.tourTitle,
          b: secondItem.tourTitle,
          back: firstItem.returnTime ?? "",
          leave: secondItem.departureTime ?? "",
        });
      }
      break;
  }

  return {
    ...conflict,
    message,
    suggestions: localizedSuggestions,
  };
}

/**
 * The plan's dates, defaults and availability all start from today. The page
 * is prerendered, possibly days earlier, so the planner mounts only once the
 * browser knows today's date: server HTML and first client render then agree.
 */
export function TripBuilderClient(props: TripBuilderClientProps) {
  const today = useToday();
  if (!today) {
    return <div data-testid="tb-loading" aria-busy="true" className="min-h-[70vh]" />;
  }
  return <TripBuilderPlanner {...props} />;
}

function TripBuilderPlanner({
  tours,
  attractions,
  collections,
  departureCities,
  pickupLocations,
}: TripBuilderClientProps) {
  const { locale, messages } = useLocale();
  const placementCopy: Record<Placement["kind"], string> = { "in-range": tx(locale, "{title} added on {date}, the first free day of your stay when it runs.", "Dodano „{title}” na {date}: pierwszy wolny dzień pobytu, w którym się odbywa."), "after-range": tx(locale, "{title} does not run on a free day of your stay. It is set for {date}, after your last day: change the day or extend your stay.", "„{title}” nie odbywa się w żaden wolny dzień pobytu. Ustawiono {date}, po ostatnim dniu: zmień dzień albo przedłuż pobyt."), "no-departure": tx(locale, "We found no departure of {title} on a free day. It is set for {date}; change the day beside it.", "Nie znaleźliśmy wyjazdu „{title}” w wolny dzień. Ustawiono {date}; zmień dzień przy tej wycieczce.") };
  const tb = messages.tripBuilder;
  const copy = useMemo(() => getTripBuilderCopy(locale), [locale]);
  const hubs = useMemo(() => getLocalizedDepartureHubs(locale), [locale]);
  const countries = useMemo(() => getAllCountries(), []);
  const categories = useMemo(
    () => getLocalizedExperienceCategories(locale),
    [locale],
  );

  const searchParams = useSearchParams();
  const {
    preferredDepartureCity,
    setPreferredDepartureCity,
    stay,
    setStay,
    tripDraft,
    setTripDraft,
    keepDraft,
    savedPlans,
    isHydrated,
  } = useTravelPreferences();
  const discover = getDiscoverCopy(locale);
  // A shared link holds a whole plan. Other links only add something to one.
  const [shared] = useState(() =>
    decodePlan(new URLSearchParams(searchParams.toString())),
  );
  const [notice] = useState<"shared" | "badLink" | null>(() =>
    shared ? "shared" : searchParams.get("plan") === "1" ? "badLink" : null,
  );

  const tourBySlug = useMemo(
    () => new Map(tours.map((t) => [t.slug, t])),
    [tours],
  );
  const attractionById = useMemo(
    () => new Map(attractions.map((a) => [a.id, a])),
    [attractions],
  );

  const urlCityParam = searchParams.get("city");
  const urlToursParam = searchParams.get("tours");
  const urlCollectionParam = searchParams.get("collection");
  const urlPackage = getPackage(searchParams.get("package") ?? "");
  const urlTabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<"excursions" | "transfer">(() =>
    urlTabParam === "transfer" ? "transfer" : "excursions",
  );
  const [pickerMode, setPickerMode] = useState<"excursions" | "attractions">(
    "excursions",
  );
  const [countrySlug, setCountrySlug] = useState<string>(DEFAULT_COUNTRY_SLUG);
  const showCountry =
    countries.filter((country) => country.status === "active").length > 1;
  const [cityOverride, setCityOverride] = useState<DepartureHubSlug | null>(
    null,
  );

  const referenceDate = useMemo(() => new Date(), []);

  const collectionRecommendedCity = useMemo(() => {
    // A package link without a town starts from a town the package leaves from.
    if (urlPackage) return packageCities(urlPackage, tourBySlug)[0] ?? null;
    if (!urlCollectionParam) return null;
    return (
      collections.find((c) => c.slug === urlCollectionParam)?.recommendedHub ??
      null
    );
  }, [urlCollectionParam, collections, urlPackage, tourBySlug]);

  const urlValidCity =
    urlCityParam && hubs.some((h) => h.slug === urlCityParam)
      ? (urlCityParam as DepartureHubSlug)
      : null;

  const departureCitySlug: DepartureHubSlug =
    cityOverride ??
    urlValidCity ??
    collectionRecommendedCity ??
    (isHydrated ? preferredDepartureCity : "monastir");

  const initialCity = urlValidCity ?? collectionRecommendedCity ?? "monastir";

  const [startDate, setStartDate] = useState<string>(
    () => shared?.start ?? getDefaultStartDate(),
  );
  const [endDate, setEndDate] = useState<string>(
    () =>
      shared?.end ??
      addDaysToIsoDate(getDefaultStartDate(), 5) ??
      getDefaultStartDate(),
  );
  const [adults, setAdults] = useState<number>(shared?.adults ?? 2);
  const [children, setChildren] = useState<number>(shared?.children ?? 0);
  // Under 3: free where the excursion says so, otherwise the child rate.
  const [infants, setInfants] = useState<number>(0);
  // Where each new excursion went and why, shown beside it until it moves.
  const [placements, setPlacements] = useState<Record<string, Placement>>({});
  const [placementAnnouncement, setPlacementAnnouncement] = useState("");
  /** Trips that do not run during the stay: kept out of the plan, explained in the list. */
  const [notAdded, setNotAdded] = useState<Record<string, string | null>>({});
  const [showOtherTowns, setShowOtherTowns] = useState(false);
  const [freeDates, setFreeDates] = useState<string[]>(shared?.freeDates ?? []);
  const [interests, setInterests] = useState<ExperienceCategorySlug[]>([]);
  const [transportPreference, setTransportPreference] = useState<
    "shared" | "private"
  >(() => (searchParams.get("format") === "vip" ? "private" : "shared"));
  const [selectedPickupId, setSelectedPickupId] = useState<string>("");
  // One package at a time; its discount is worked out from the plan itself.
  const [packageSlug, setPackageSlug] = useState<string | null>(
    () => shared?.package ?? urlPackage?.slug ?? null,
  );
  const [hotelName, setHotelName] = useState<string>("");
  const [pickedHotelId, setPickedHotelId] = useState<string | undefined>(undefined);
  const [hotelTouched, setHotelTouched] = useState(false);
  const [specialRequests, setSpecialRequests] = useState<string>("");

  const toLineItems = (plan: TripPlan): BuilderLineItem[] =>
    plan.trips
      .filter((trip) => tourBySlug.has(trip.slug))
      .map((trip, i) => ({
        id: `trip-item-${i}-${trip.slug}`,
        tourSlug: trip.slug,
        assignedDate: trip.date,
        departureCitySlug: trip.city,
        option: trip.option ?? null,
      }));
  const toPlaceItems = (plan: TripPlan): BuilderAttractionItem[] =>
    plan.places
      .filter((place) => attractionById.has(place.id))
      .map((place, i) => ({
        id: `attr-item-${i}-${place.id}`,
        attractionId: place.id,
        assignedDate: place.date,
      }));

  const [items, setItems] = useState<BuilderLineItem[]>(() => {
    if (shared) return toLineItems(shared);
    const baseDate = getDefaultStartDate();
    const initialSlugs: { slug: string; dayHint?: number }[] = [];

    if (urlPackage) {
      for (const s of urlPackage.tours) {
        if (tourBySlug.has(s)) initialSlugs.push({ slug: s });
      }
    } else if (urlToursParam) {
      const split = urlToursParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const s of split) {
        if (tourBySlug.has(s)) {
          initialSlugs.push({ slug: s });
        }
      }
    } else if (urlCollectionParam) {
      const col = collections.find((c) => c.slug === urlCollectionParam);
      if (col) {
        for (const item of col.items) {
          if (tourBySlug.has(item.tourSlug)) {
            initialSlugs.push({
              slug: item.tourSlug,
              dayHint: item.recommendedDay,
            });
          }
        }
      }
    }

    // Each trip takes the first day it runs that no other trip has taken.
    const taken: string[] = [];
    const lateMornings: string[] = [];
    return initialSlugs.map((entry, idx) => {
      const tour = tourBySlug.get(entry.slug)!;
      const hinted =
        addDaysToIsoDate(baseDate, Math.max(0, (entry.dayHint ?? 1) - 1)) ??
        baseDate;
      const city = tour.departureCitySlugs.includes(initialCity) ? initialCity : tour.primaryDepartureCity;
      const assignedDate = nextOpenDate(
        tour,
        initialCity,
        hinted,
        taken,
        undefined,
        lateMornings,
      );
      taken.push(...spanOf(assignedDate, tour.durationDays));
      const morning = lateReturnMorning(tour, city, assignedDate);
      if (morning) lateMornings.push(morning);
      return {
        id: `trip-item-${idx}-${entry.slug}`,
        tourSlug: entry.slug,
        assignedDate,
        departureCitySlug: tour.departureCitySlugs.includes(initialCity)
          ? initialCity
          : tour.primaryDepartureCity,
      };
    });
  });

  const [attractionItems, setAttractionItems] = useState<
    BuilderAttractionItem[]
  >(() => {
    if (shared) return toPlaceItems(shared);
    const id = searchParams.get("place") ?? "";
    return attractionById.has(id)
      ? [{ id: `attr-item-link-${id}`, attractionId: id, assignedDate: startDate }]
      : [];
  });

  const applyPlan = (plan: TripPlan) => {
    setStartDate(plan.start);
    setEndDate(plan.end);
    setAdults(plan.adults);
    setChildren(plan.children);
    setCityOverride(plan.city);
    setTransportPreference(plan.tier === "vip" ? "private" : "shared");
    setFreeDates(plan.freeDates);
    setItems(toLineItems(plan));
    setAttractionItems(toPlaceItems(plan));
    if (plan.hotel) setHotelName(plan.hotel);
    setSelectedPickupId(plan.pickupId);
    setPackageSlug(plan.package ?? null);
  };

  // Once the browser's own data can be read, the plan in progress comes back
  // and whatever this link brought is added to it.
  const [ready, setReady] = useState(false);
  if (isHydrated && !ready) {
    setReady(true);
    const linkCity =
      shared?.city ?? urlValidCity ?? collectionRecommendedCity;
    if (linkCity) setCityOverride(linkCity);
    setHotelName(stay.hotel);
    if (
      pickupLocations.some(
        (zone) =>
          zone.id === stay.pickupId &&
          zone.citySlug === (linkCity ?? preferredDepartureCity),
      )
    ) {
      setSelectedPickupId(stay.pickupId);
    }
    if (!shared && tripDraft && !isPlanEmpty(tripDraft)) {
      // A package leaves as a whole from its own town: the plan moves there with it.
      const moves = urlPackage && linkCity && linkCity !== tripDraft.city;
      if (moves) setHotelName("");
      applyPlan(
        addToPlan(
          urlPackage && linkCity
            ? {
                ...tripDraft,
                package: urlPackage.slug,
                city: linkCity,
                ...(moves ? { hotel: "", pickupId: "" } : {}),
                trips: tripDraft.trips.map((trip) =>
                  tourBySlug.get(trip.slug)?.departureCitySlugs.includes(linkCity)
                    ? { ...trip, city: linkCity }
                    : trip,
                ),
              }
            : tripDraft,
          {
            trips: items.map(({ tourSlug, departureCitySlug: city }) => ({
              slug: tourSlug,
              city,
            })),
            placeIds: attractionItems.map(({ attractionId }) => attractionId),
          },
          tourBySlug,
        ),
      );
      if (searchParams.get("format") === "vip") {
        setTransportPreference("private");
      }
    } else if (!shared && items.length > 0) {
      // A trip that first runs months from now sets the dates of a new plan.
      const dates = items.map((item) => item.assignedDate).sort();
      if (dates[0] > endDate) {
        setStartDate(dates[0]);
        setEndDate(
          [addDaysToIsoDate(dates[0], 5) ?? dates[0], ...dates].sort().at(-1)!,
        );
      } else {
        // The stay stretches to the last trip that still fits one plan.
        const latest = spanOf(startDate, MAX_PLAN_DAYS).at(-1)!;
        const last = items
          .flatMap((item) =>
            spanOf(
              item.assignedDate,
              tourBySlug.get(item.tourSlug)?.durationDays ?? 1,
            ),
          )
          .filter((day) => day <= latest)
          .sort()
          .at(-1);
        if (last && last > endDate) setEndDate(last);
      }
    }
  }
  const [targetAttractionDate, setTargetAttractionDate] = useState<string>("");

  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [catalogCategory, setCatalogCategory] = useState<
    ExperienceCategorySlug | "all"
  >("all");
  const [attractionSearch, setAttractionSearch] = useState<string>("");
  const [attractionRegion, setAttractionRegion] = useState<string>("all");
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<{
    quote: CustomTripRequest;
    plan: string;
  } | null>(null);
  const [, setQuoteVersion] = useState(0);
  const quoteSectionRef = useRef<HTMLDivElement | null>(null);
  const estimateActionRef = useRef<HTMLDivElement | null>(null);
  // The bar rests while the same action is already on screen.
  const [isRequestInView, setIsRequestInView] = useState(false);

  useEffect(() => {
    const targets = [quoteSectionRef.current, estimateActionRef.current].filter(
      (el) => el !== null,
    );
    const seen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target);
          else seen.delete(entry.target);
        }
        setIsRequestInView(seen.size > 0);
      },
      { threshold: 0.1 },
    );
    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab]);

  const tripDays = useMemo(
    () => getDaysBetween(startDate, endDate),
    [startDate, endDate],
  );

  const resolvedTargetAttractionDate =
    targetAttractionDate && tripDays.includes(targetAttractionDate)
      ? targetAttractionDate
      : (tripDays[0] ?? startDate);

  // Towns with an operator hotel list choose a listed hotel; each excursion then
  // shows its planned pickup. A hotel counts only for its own town's list, and a
  // name restored from a saved plan only when it is exactly a listed name and
  // the guest has not edited it since.
  const planHotel = !hasHotelList(departureCitySlug)
    ? undefined
    : hotelTouched
      ? getListedHotel(pickedHotelId, departureCitySlug)
      : (getListedHotel(pickedHotelId, departureCitySlug) ?? findListedHotelByName(departureCitySlug, hotelName));
  const planPickupText = (tourSlug: string, city: string = departureCitySlug): string =>
    plannedPickupText(locale, tourSlug, city, planHotel?.id);
  const cityPickups = useMemo(
    () => pickupLocations.filter((loc) => loc.citySlug === departureCitySlug),
    [pickupLocations, departureCitySlug],
  );

  const activeCityMeta =
    hubs.find((h) => h.slug === departureCitySlug) ?? hubs[0];

  const handleCityChange = (nextCity: DepartureHubSlug) => {
    setCityOverride(nextCity);
    // Trips that also leave from the new town follow it; the rest keep theirs.
    setItems((current) =>
      current.map((item) =>
        tourBySlug.get(item.tourSlug)?.departureCitySlugs.includes(nextCity)
          ? { ...item, departureCitySlug: nextCity }
          : item,
      ),
    );
    setPreferredDepartureCity(nextCity);
    // A hotel belongs to its town: neither it nor its pickup times move along.
    setSelectedPickupId("");
    setHotelName("");
    setPickedHotelId(undefined);
    setHotelTouched(false);
    setStay({ pickupId: "", hotel: "" });
  };

  const toggleFreeDate = (date: string) =>
    setFreeDates((current) =>
      current.includes(date)
        ? current.filter((d) => d !== date)
        : [...current, date].sort(),
    );


  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (nextStart > endDate) {
      setEndDate(addDaysToIsoDate(nextStart, 4) ?? nextStart);
    }
  };

  const toggleInterest = (catSlug: ExperienceCategorySlug) => {
    setInterests((current) =>
      current.includes(catSlug)
        ? current.filter((c) => c !== catSlug)
        : [...current, catSlug],
    );
  };

  const addTourToTrip = (tour: Tour) => {
    const taken = items.flatMap((item) =>
      spanOf(
        item.assignedDate,
        tourBySlug.get(item.tourSlug)?.durationDays ?? 1,
      ),
    );
    const lateMornings = items.flatMap((item) => {
      const other = tourBySlug.get(item.tourSlug);
      const morning = other && lateReturnMorning(other, item.departureCitySlug, item.assignedDate);
      return morning ? [morning] : [];
    });
    const placed = placeNewTrip(
      tour,
      departureCitySlug,
      { start: startDate, end: endDate },
      [...freeDates, ...taken],
      referenceDate,
      lateMornings,
    );
    // A trip that only runs weeks after the stay is not added: the list says why.
    const lastDay = spanOf(placed.date, tour.durationDays).at(-1)!;
    const daysPastStay = getDaysBetween(endDate, lastDay).length - 1;
    if (placed.kind === "no-departure" || (placed.kind === "after-range" && daysPastStay > 2)) {
      setNotAdded((current) => ({
        ...current,
        [tour.slug]: placed.kind === "after-range" ? placed.date : null,
      }));
      setPlacementAnnouncement(
        fill(tx(locale, "{title} does not run during your dates.", "{title}: nie kursuje w Twoich dniach."), {
          title: tour.title,
        }),
      );
      return;
    }
    setNotAdded((current) => withoutKey(current, tour.slug));
    let seq = items.length + 1;
    while (items.some((item) => item.id === `trip-item-${tour.slug}-${seq}`)) seq += 1;
    const id = `trip-item-${tour.slug}-${seq}`;
    setItems((current) => [
      ...current,
      {
        id,
        tourSlug: tour.slug,
        assignedDate: placed.date,
        departureCitySlug: placed.city,
      },
    ]);
    setPlacements((current) => ({ ...current, [id]: placed }));
    setPlacementAnnouncement(
      fill(placementCopy[placed.kind], {
        title: tour.title,
        date: formatDateLocalized(placed.date, locale),
      }),
    );
  };

  const addAttractionToTrip = (
    attraction: BuilderAttraction,
    dateOverride?: string,
  ) => {
    const assignedDate = dateOverride ?? resolvedTargetAttractionDate;
    setAttractionItems((current) => [
      ...current,
      {
        id: `attr-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        attractionId: attraction.id,
        assignedDate,
      },
    ]);
  };

  const replaceTourItem = (targetId: string, newTour: Tour) => {
    setItems((current) =>
      current.map((item) =>
        item.id === targetId
          ? {
              ...item,
              tourSlug: newTour.slug,
              departureCitySlug,
              option: null,
            }
          : item,
      ),
    );
    setReplaceTargetId(null);
  };

  const removeTourItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const removeAttractionItem = (id: string) => {
    setAttractionItems((current) => current.filter((item) => item.id !== id));
  };



  const updateItemDate = (id: string, nextDate: string) => {
    setPlacements((current) => withoutKey(current, id));
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, assignedDate: nextDate } : item,
      ),
    );
    if (nextDate < startDate) setStartDate(nextDate);
    if (nextDate > endDate) setEndDate(nextDate);
  };

  const updateAttractionDate = (id: string, nextDate: string) => {
    setAttractionItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, assignedDate: nextDate } : item,
      ),
    );
    if (nextDate < startDate) setStartDate(nextDate);
    if (nextDate > endDate) setEndDate(nextDate);
  };

  const updateItemOption = (id: string, option: VariantOption) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, option } : item)),
    );
  };

  const updateItemCity = (id: string, citySlug: DepartureHubSlug) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, departureCitySlug: citySlug } : item,
      ),
    );
  };

  const swapDays = (dateA: string, dateB: string) => {
    setItems((current) =>
      current.map((item) => {
        if (item.assignedDate === dateA) {
          return { ...item, assignedDate: dateB };
        }
        if (item.assignedDate === dateB) {
          return { ...item, assignedDate: dateA };
        }
        return item;
      }),
    );
    setAttractionItems((current) =>
      current.map((item) => {
        if (item.assignedDate === dateA) {
          return { ...item, assignedDate: dateB };
        }
        if (item.assignedDate === dateB) {
          return { ...item, assignedDate: dateA };
        }
        return item;
      }),
    );
  };

  const applyConflictSuggestion = (suggestion: TripConflictSuggestion) => {
    if (suggestion.type === "reschedule-date" && suggestion.date) {
      updateItemDate(suggestion.itemId, suggestion.date);
      return;
    }
    if (suggestion.type === "switch-departure-city" && suggestion.citySlug) {
      updateItemCity(suggestion.itemId, suggestion.citySlug);
      return;
    }
    if (suggestion.type === "alternative-tour" && suggestion.tourSlug) {
      const replacement = tourBySlug.get(suggestion.tourSlug);
      if (!replacement) return;
      setItems((current) =>
        current.map((item) =>
          item.id === suggestion.itemId
            ? { ...item, tourSlug: replacement.slug }
            : item,
        ),
      );
    }
  };

  // Core pricing, conflicts, and per-person Standard vs VIP comparison
  const {
    conflicts,
    availabilityWarnings,
    tripTotal,
    itemPriceRows,
  } = useMemo(() => {
    const planned: PlannedTripItem[] = [];
    const plannedById = new Map<string, PlannedTripItem>();
    const availWarnings: AvailabilityWarning[] = [];
    const mismatches: {
      itemId: string;
      tourTitle: string;
      itemCity: DepartureHubSlug;
    }[] = [];
    const pricedItems: TripPricedItemInput[] = [];
    const priceRows: {
      id: string;
      tourTitle: string;
      date: string;
      isOnRequest: boolean;
      amount: number | null;
      perPersonUnit: number | null;
      currency: "EUR" | "PLN" | "TND";
    }[] = [];

    let standardSum = 0;
    let vipSum = 0;
    let bothTiersPricedCount = 0;
    // Children (3 to 12) and infants (under 3) share the child rate, except
    // where an excursion lets under-3s travel free: its own rule decides.
    const travellerMix = {
      adults,
      children: children + infants,
      childAges: [
        ...Array.from({ length: children }, () => CHILD_AGE_FOR_PRICING),
        ...Array.from({ length: infants }, () => INFANT_AGE_FOR_PRICING),
      ],
    };

    const conflictHandledCodes = new Set([
      "CITY_NOT_SUPPORTED",
      "OUT_OF_SEASON",
      "DAY_OF_WEEK_UNAVAILABLE",
      "BLACKOUT_DATE",
    ]);

    for (const item of items) {
      const tour = tourBySlug.get(item.tourSlug);
      if (!tour) continue;

      const { option, variant } = findMatchingVariant(
        tour,
        item.departureCitySlug,
        transportPreference,
        item.option,
      );

      const plannedItem: PlannedTripItem = {
        id: item.id,
        tourSlug: tour.slug,
        tourTitle: tour.title,
        date: item.assignedDate,
        durationDays: tour.durationDays,
        durationHours: tour.durationHours,
        departureCitySlug: item.departureCitySlug,
        departureTime: option?.schedule.departureTime,
        returnTime: option?.schedule.returnTime,
      };
      planned.push(plannedItem);
      plannedById.set(item.id, plannedItem);

      if (item.departureCitySlug !== departureCitySlug) {
        mismatches.push({
          itemId: item.id,
          tourTitle: tour.title,
          itemCity: item.departureCitySlug,
        });
      }

      const rawAvail = isDateAvailableForTour(
        tour,
        item.assignedDate,
        item.departureCitySlug,
        referenceDate,
      );
      const avail = localizeAvailabilityResult(
        rawAvail,
        locale,
        item.assignedDate,
      );

      if (
        !avail.available &&
        (!avail.code || !conflictHandledCodes.has(avail.code))
      ) {
        const elsewhere = items
          .filter((other) => other.id !== item.id)
          .flatMap((other) =>
            spanOf(other.assignedDate, tourBySlug.get(other.tourSlug)?.durationDays ?? 1),
          );
        const placed = placeNewTrip(
          tour,
          item.departureCitySlug,
          { start: startDate, end: endDate },
          [...freeDates, ...elsewhere],
          referenceDate,
        );
        const nextDates =
          placed.kind === "no-departure"
            ? getNextAvailableDates(tour, item.departureCitySlug, 1, referenceDate)
            : [placed.date];
        availWarnings.push({
          itemId: item.id,
          tourSlug: tour.slug,
          tourTitle: tour.title,
          date: item.assignedDate,
          reason:
            avail.reason ??
            (tx(locale, "Unavailable on selected date.", "Brak dostępności w wybranym terminie.")),
          nextAvailableDate: nextDates[0] ?? null,
        });
      }

      const departsFromItemCity = tour.departureCitySlugs.includes(
        item.departureCitySlug,
      );

      if (variant && departsFromItemCity) {
        const priceCalc = calculateBookingPrice({
          priceRule: variant.priceRule,
          ...travellerMix,
          locale,
        });
        const isOnRequest = priceCalc.isOnRequest || priceCalc.total === null;
        pricedItems.push({
          id: item.id,
          tourSlug: tour.slug,
          tourTitle: tour.title,
          isOnRequest,
          estimatedTotal: isOnRequest ? null : priceCalc.total,
          currency: priceCalc.currency,
        });
        priceRows.push({
          id: item.id,
          tourTitle: tour.title,
          date: item.assignedDate,
          isOnRequest,
          amount: isOnRequest ? null : priceCalc.total,
          perPersonUnit: priceCalc.adultUnitPrice,
          currency: priceCalc.currency,
        });

        // Calculate Standard vs VIP side-by-side comparison for priced excursions
        const stdVariant = findMatchingVariant(
          tour,
          item.departureCitySlug,
          "shared",
        ).variant;
        const vipVariant = findMatchingVariant(
          tour,
          item.departureCitySlug,
          "private",
        ).variant;
        if (
          stdVariant &&
          vipVariant &&
          stdVariant.tourType === "group" &&
          vipVariant.tourType === "private"
        ) {
          const stdCalc = calculateBookingPrice({
            priceRule: stdVariant.priceRule,
            ...travellerMix,
            locale,
          });
          const vipCalc = calculateBookingPrice({
            priceRule: vipVariant.priceRule,
            ...travellerMix,
            locale,
          });
          if (stdCalc.total !== null && vipCalc.total !== null) {
            standardSum += stdCalc.total;
            vipSum += vipCalc.total;
            bothTiersPricedCount += 1;
          }
        }
      } else {
        pricedItems.push({
          id: item.id,
          tourSlug: tour.slug,
          tourTitle: tour.title,
          isOnRequest: true,
          estimatedTotal: null,
          currency: "EUR",
        });
        priceRows.push({
          id: item.id,
          tourTitle: tour.title,
          date: item.assignedDate,
          isOnRequest: true,
          amount: null,
          perPersonUnit: null,
          currency: "EUR",
        });
      }
    }

    const detectedConflicts = detectTripConflicts(planned, {
      tours,
      referenceDate,
      range: { start: startDate, end: endDate },
      stayCity: departureCitySlug,
    }).map((c) => localizeTripConflict(c, locale, plannedById, tourBySlug, departureCitySlug));

    const totalSummary = calculateTripSummaryTotal(pricedItems, locale);

    return {
      conflicts: detectedConflicts,
      availabilityWarnings: availWarnings,
      cityMismatches: mismatches,
      tripTotal: totalSummary,
      itemPriceRows: priceRows,
      tierComparison:
        bothTiersPricedCount > 0 && vipSum > standardSum
          ? {
              standardTotal: standardSum,
              vipTotal: vipSum,
              comparedCount: bothTiersPricedCount,
            }
          : null,
    };
  }, [
    items,
    tours,
    tourBySlug,
    transportPreference,
    departureCitySlug,
    adults,
    children,
    infants,
    startDate,
    endDate,
    freeDates,
    referenceDate,
    locale,
  ]);

  // Sorted dates spanning tripDays plus every day of every multi-day tour
  const sortedDates = useMemo(() => {
    const dateSet = new Set<string>(tripDays);
    for (const item of items) {
      dateSet.add(item.assignedDate);
      const tour = tourBySlug.get(item.tourSlug);
      for (let offset = 1; offset < (tour?.durationDays ?? 1); offset += 1) {
        const later = addDaysToIsoDate(item.assignedDate, offset);
        if (later) dateSet.add(later);
      }
    }
    for (const attr of attractionItems) {
      dateSet.add(attr.assignedDate);
    }
    return Array.from(dateSet).sort();
  }, [tripDays, items, attractionItems, tourBySlug]);

  const overloadWarnings = useMemo(
    () =>
      detectDayOverloads({
        sortedDates,
        excursions: items,
        attractions: attractionItems,
        tourBySlug,
        attractionById,
        keepFree: freeDates,
      }),
    [
      sortedDates,
      items,
      attractionItems,
      tourBySlug,
      attractionById,
      freeDates,
    ],
  );

  // Each clash also sits beside the excursions it concerns.
  const conflictsByItem = useMemo(() => {
    const byItem = new Map<string, typeof conflicts>();
    for (const conflict of conflicts) {
      for (const id of conflict.itemIds) {
        byItem.set(id, [...(byItem.get(id) ?? []), conflict]);
      }
    }
    return byItem;
  }, [conflicts]);

  const planNotes = useMemo(() => {
    const busy = new Set(attractionItems.map((item) => item.assignedDate));
    for (const item of items) {
      const days = tourBySlug.get(item.tourSlug)?.durationDays ?? 1;
      for (let i = 0; i < days; i += 1) {
        busy.add(addDaysToIsoDate(item.assignedDate, i) ?? item.assignedDate);
      }
    }
    return [
      ...freeDates
        .filter((date) => busy.has(date))
        .map((date) =>
          fill(discover.plan.freeClash, {
            date: formatDateLocalized(date, locale),
          }),
        ),
      ...detectFarApart(attractionItems, attractionById).map(
        ({ date, a, b, km }) =>
          `${formatDateLocalized(date, locale)}: ${fill(discover.plan.farApart, { a, b, km })}`,
      ),
    ];
  }, [
    items,
    attractionItems,
    freeDates,
    tourBySlug,
    attractionById,
    discover,
    locale,
  ]);

  const plan = useMemo<TripPlan>(
    () => ({
      start: startDate,
      end: endDate,
      city: departureCitySlug,
      adults,
      children,
      tier: transportPreference === "private" ? "vip" : "standard",
      hotel: hotelName.trim().slice(0, 120),
      pickupId: selectedPickupId,
      trips: items.map((item) => ({
        slug: item.tourSlug,
        date: item.assignedDate,
        city: item.departureCitySlug,
        ...(item.option ? { option: item.option } : {}),
      })),
      places: attractionItems.map((item) => ({
        id: item.attractionId,
        date: item.assignedDate,
      })),
      freeDates,
      ...(packageSlug ? { package: packageSlug } : {}),
    }),
    [
      packageSlug,
      startDate,
      endDate,
      departureCitySlug,
      adults,
      children,
      transportPreference,
      hotelName,
      selectedPickupId,
      items,
      attractionItems,
      freeDates,
    ],
  );

  const keptName = fill(discover.plan.kept, {
    date: formatDateLocalized(toIsoDateString(referenceDate), locale),
  });
  const started = useRef(false);
  useEffect(() => {
    if (!ready) return;
    if (!started.current) {
      started.current = true;
      // Someone else's plan must not push out the one already in progress.
      if (shared) keepDraft(keptName);
      // The link has done its work. Without this a reload would add it again.
      const url = new URL(window.location.href);
      if (["plan", "tours", "collection", "place", "package"].some((k) => url.searchParams.has(k))) {
        window.history.replaceState(null, "", url.pathname);
      }
    }
    if (!isPlanEmpty(plan) || getTripDraft()) setTripDraft(plan);
  }, [plan, ready, shared, keepDraft, keptName, setTripDraft]);

  const openPlan = (saved: SavedPlan) => {
    keepDraft(keptName);
    applyPlan(saved);
  };

  const placeNames = useMemo(
    () => Object.fromEntries(attractions.map(({ id, name }) => [id, name])),
    [attractions],
  );

  const overloadByDate = useMemo(
    () => new Map(overloadWarnings.map((w) => [w.date, w])),
    [overloadWarnings],
  );

  const visualDays: VisualDayEntry[] = useMemo(() => {
    return sortedDates.map((dateIso, idx) => {
      const startingHere = items
        .filter((item) => item.assignedDate === dateIso)
        .map((item) => {
          const tour = tourBySlug.get(item.tourSlug);
          if (!tour) return null;
          const { option } = findMatchingVariant(
            tour,
            item.departureCitySlug,
            transportPreference,
          );
          return {
            item,
            tour,
            departureTime: option?.schedule.departureTime,
            returnTime: option?.schedule.returnTime,
            tourDay: 1,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const continuingHere = items.flatMap((item) => {
        const tour = tourBySlug.get(item.tourSlug);
        if (!tour) return [];
        for (let day = 2; day <= tour.durationDays; day += 1) {
          if (addDaysToIsoDate(item.assignedDate, day - 1) === dateIso) {
            return [{ item, tour, tourDay: day }];
          }
        }
        return [];
      });

      const dayAttractions = attractionItems
        .filter((item) => item.assignedDate === dateIso)
        .map((item) => {
          const attraction = attractionById.get(item.attractionId);
          if (!attraction) return null;
          return { item, attraction };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const excursionHours = startingHere.reduce(
        (sum, e) =>
          sum + (e.tour.durationDays >= 2 ? 10 : Math.min(14, e.tour.durationHours)),
        0,
      );
      const attractionHours = dayAttractions.reduce(
        (sum, a) => sum + (a.attraction.visitMinutes + 25) / 60,
        0,
      );

      return {
        date: dateIso,
        dayNumber: idx + 1,
        excursions: [...startingHere, ...continuingHere],
        attractions: dayAttractions,
        plannedHours: excursionHours + attractionHours,
        overload: overloadByDate.get(dateIso),
      };
    });
  }, [
    sortedDates,
    items,
    attractionItems,
    tourBySlug,
    attractionById,
    transportPreference,
    overloadByDate,
  ]);

  const hasBlockingIssues =
    conflicts.some((c) => c.severity === "error") ||
    availabilityWarnings.length > 0;

  // Which excursions run during the stay, from the town they would leave from.
  const runsInStay = useMemo(() => {
    const result = new Map<string, boolean>();
    for (const tour of tours) {
      const city = tour.departureCitySlugs.includes(departureCitySlug)
        ? departureCitySlug
        : (tour.departureOptions.find((o) => o.isAvailable)?.citySlug ?? departureCitySlug);
      result.set(tour.slug, runsDuringStay(tour, city, tripDays, referenceDate));
    }
    return result;
  }, [tours, departureCitySlug, tripDays, referenceDate]);

  // Each planned trip, and the days it could move to: free at its hours and running.
  const plannedTrips = useMemo<PlannedTrip[]>(
    () =>
      items.flatMap((item) => {
        const tour = tourBySlug.get(item.tourSlug);
        return tour
          ? [{ id: item.id, tour, date: item.assignedDate, city: item.departureCitySlug }]
          : [];
      }),
    [items, tourBySlug],
  );
  const dayChoicesById = useMemo(() => {
    const result = new Map<string, DayChoice[]>();
    for (const trip of plannedTrips) {
      result.set(
        trip.id,
        dayChoicesFor(trip, tripDays, occupiedDays(plannedTrips, trip.id), referenceDate),
      );
    }
    return result;
  }, [plannedTrips, tripDays, referenceDate]);

  const tier = transportPreference === "private" ? "vip" : "standard";
  // Per adult and for the party, with options and the package discount.
  const planPricing = useMemo(
    () =>
      pricePlan({
        trips: items.map((item) => ({
          id: item.id,
          slug: item.tourSlug,
          city: item.departureCitySlug,
          option: item.option,
        })),
        tours: tourBySlug,
        tier,
        adults,
        packageSlug,
        stayCity: departureCitySlug,
        clashing: new Set(conflicts.flatMap((conflict) => conflict.itemIds)),
        unavailable: new Set([
          ...availabilityWarnings.map((warning) => warning.itemId),
          ...items
            .filter((item) => {
              const days = tourBySlug.get(item.tourSlug)?.durationDays ?? 1;
              return item.assignedDate < startDate || spanOf(item.assignedDate, days).at(-1)! > endDate;
            })
            .map((item) => item.id),
        ]),
      }),
    [items, tourBySlug, tier, adults, packageSlug, departureCitySlug, conflicts, availabilityWarnings, startDate, endDate],
  );
  const activePackage = packageSlug ? getPackage(packageSlug) : undefined;
  const packagesCopy = getPackagesCopy(locale);
  const packageRunsFromTown =
    !!activePackage && packageCities(activePackage, tourBySlug).includes(departureCitySlug);
  const packageRecap = (onDark: boolean) =>
    activePackage && (
      <PackageRecap
        pkg={activePackage}
        pricing={planPricing}
        titles={activePackage.tours.map((slug) => tourBySlug.get(slug)?.title ?? slug)}
        town={activeCityMeta?.name ?? departureCitySlug}
        locale={locale}
        onDark={onDark}
      />
    );

  // Prices per adult for the chosen format, and for the party. Child rates are
  // not shown until the operator confirms them: they come with the quote.
  const perPerson = useMemo(() => {
    let chosen = 0;
    let standard = 0;
    let vip = 0;
    let bothTiers = 0;
    let onRequest = 0;
    for (const trip of plannedTrips) {
      const std = getTierUnitPrice(trip.tour, trip.city, "group");
      const prv = getTierUnitPrice(trip.tour, trip.city, "private");
      const unit = transportPreference === "private" ? prv : std;
      if (unit === null) onRequest += 1;
      else chosen += unit;
      if (std !== null && prv !== null) {
        standard += std;
        vip += prv;
        bothTiers += 1;
      }
    }
    const priced = plannedTrips.length - onRequest;
    void chosen;
    return {
      chosen: priced > 0 ? planPricing.perPerson : null,
      party: priced > 0 ? planPricing.party : null,
      onRequest,
      standard: bothTiers > 0 ? standard : null,
      vip: bothTiers > 0 ? vip : null,
      comparedAll: bothTiers === plannedTrips.length,
    };
  }, [plannedTrips, transportPreference, planPricing]);

  // The picker shows a short list; "Show all" opens the whole of it for the
  // current search, and a new search starts short again.
  const pickerListKey = [pickerMode, catalogSearch, catalogCategory, attractionSearch, attractionRegion].join("|");
  const [wholeListFor, setWholeListFor] = useState<string | null>(null);
  const showWholeList = wholeListFor === pickerListKey;

  const planColumnRef = useRef<HTMLDivElement | null>(null);

  const filteredTours = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return tours.filter((tour) => {
      if (catalogCategory !== "all" && tour.category !== catalogCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tour.title.toLowerCase().includes(q) ||
        tour.subtitle.toLowerCase().includes(q) ||
        tour.destinationRegion.toLowerCase().includes(q)
      );
    });
  }, [tours, catalogSearch, catalogCategory]);

  const attractionRegions = useMemo(
    () => Array.from(new Set(attractions.map((a) => a.region))),
    [attractions],
  );

  const filteredAttractions = useMemo(() => {
    const q = attractionSearch.trim().toLowerCase();
    return attractions.filter((attr) => {
      if (attractionRegion !== "all" && attr.region !== attractionRegion) {
        return false;
      }
      if (!q) return true;
      return (
        attr.name.toLowerCase().includes(q) ||
        attr.description.toLowerCase().includes(q) ||
        (copy.regions[attr.region] ?? attr.region).toLowerCase().includes(q)
      );
    });
  }, [attractions, attractionSearch, attractionRegion, copy.regions]);

  const plannedTourCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.tourSlug, (map.get(item.tourSlug) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const plannedAttractionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of attractionItems) {
      map.set(item.attractionId, (map.get(item.attractionId) ?? 0) + 1);
    }
    return map;
  }, [attractionItems]);

  const replacingItem = replaceTargetId
    ? items.find((i) => i.id === replaceTargetId)
    : undefined;
  const replacingTour = replacingItem
    ? tourBySlug.get(replacingItem.tourSlug)
    : undefined;

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (items.length === 0 && attractionItems.length === 0) {
      nextErrors.plan = copy.quote.errors.emptyPlan;
    }
    if (!firstName.trim()) {
      nextErrors.firstName = copy.quote.errors.firstName;
    }
    if (!lastName.trim()) {
      nextErrors.lastName = copy.quote.errors.lastName;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = copy.quote.errors.email;
    }
    if (!phone.trim() || phone.trim().length < 6) {
      nextErrors.phone = copy.quote.errors.phone;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      const firstInvalid = (
        [
          ["firstName", "tb-first-name"],
          ["lastName", "tb-last-name"],
          ["email", "tb-email"],
          ["phone", "tb-phone"],
        ] as const
      ).find(([field]) => nextErrors[field]);
      if (firstInvalid) document.getElementById(firstInvalid[1])?.focus();
      return;
    }
    setFormErrors({});

    const pickupLabel =
      cityPickups.find((p) => p.id === selectedPickupId)?.name ??
      hotelName.trim();

    const attractionSummary =
      attractionItems.length > 0
        ? `Attractions: ${attractionItems
            .map((a) => {
              const found = attractionById.get(a.attractionId);
              return `${a.assignedDate}: ${found?.name ?? a.attractionId}`;
            })
            .join("; ")}`
        : "";

    const datesToCheck = hasBlockingIssues
      ? `Dates to check: ${[
          ...conflicts.map((c) => c.message),
          ...availabilityWarnings.map((w) => `${w.tourTitle} (${w.date})`),
        ].join("; ")}`
      : "";

    const pickupSummary = items
      .filter((item) => hasPickupSchedule(item.tourSlug, item.departureCitySlug))
      .map(
        (item) =>
          `${tourBySlug.get(item.tourSlug)?.title ?? item.tourSlug}: ${planPickupText(item.tourSlug, item.departureCitySlug)}`,
      )
      .join("; ");

    const combinedNotes = [
      specialRequests.trim(),
      pickupSummary ? `Hotel pickup: ${pickupSummary}` : "",
      attractionSummary,
      datesToCheck,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000);

    const payload = {
      countrySlug,
      departureCitySlug,
      preferredStartDate: startDate,
      durationDays: Math.min(14, Math.max(1, sortedDates.length)),
      adults,
      children,
      infants,
      preferredStyle:
        transportPreference === "private"
          ? ("private-standard" as const)
          : children + infants > 0
            ? ("family" as const)
            : ("small-group" as const),
      interests,
      selectedTourSlugs: items.map((i) => i.tourSlug),
      budgetBand: resolveBudgetBand(perPerson.party ?? 450, adults),
      selectedOptions: items.flatMap((item) =>
        item.option ? [{ tourSlug: item.tourSlug, option: item.option }] : [],
      ),
      packageOffer:
        activePackage && planPricing.package
          ? {
              slug: activePackage.slug,
              eligible: planPricing.package.eligible,
              subtotalPerAdult: planPricing.subtotal,
              supplementsPerAdult: planPricing.supplements,
              discountPerAdult: planPricing.discount,
              totalPerAdult: planPricing.perPerson,
              status: activePackage.status,
              minAdults: activePackage.minGuests?.value ?? null,
              minAdultsStatus: activePackage.minGuests?.status,
            }
          : undefined,
      pickupHotel: pickupLabel || undefined,
      leadTraveller: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || undefined,
      },
      notes: combinedNotes || undefined,
      locale,
    };

    const parsed = CustomTripRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const schemaErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[issue.path.length - 1] ?? "form");
        schemaErrors[key] = issue.message;
      }
      setFormErrors(schemaErrors);
      return;
    }

    const created = quoteService.submitCustomTripRequest(parsed.data);
    setSubmitted({ quote: created, plan: JSON.stringify(plan) });
    window.setTimeout(
      () => document.getElementById("tb-quote-confirmation")?.focus(),
      20,
    );
    setQuoteVersion((v) => v + 1);
  };

  const homeTown = departureCities.find((c) => c.slug === departureCitySlug);
  const totalPlannedCount = items.length + attractionItems.length;

  // Changing the plan after a request makes a new one possible.
  const submittedQuote =
    submitted?.plan === JSON.stringify(plan) ? submitted.quote : null;

  const closeRequest = useCallback(() => {
    // The step was added to the history when it opened, so Back closes it too.
    if (window.history.state?.planRequest) window.history.back();
    else {
      const url = new URL(window.location.href);
      url.searchParams.delete("request");
      window.history.replaceState(null, "", url);
    }
  }, []);

  const openRequest = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("request", "1");
    window.history.pushState({ planRequest: true }, "", url);
  };

  const isRequestOpen =
    ready && totalPlannedCount > 0 && searchParams.get("request") === "1";
  // A trip with no price in the chosen format (e.g. VIP-only in a Standard plan) needs a quote too.
  // A package that does not qualify is quoted; removing it makes the trips bookable one by one.
  const asksForQuote =
    !tripTotal.isCompleteTotal ||
    planPricing.onRequest > 0 ||
    hasBlockingIssues ||
    planPricing.package?.eligible === false;
  const requestLabel = submittedQuote
    ? copy.request.view
    : asksForQuote
      ? copy.request.quote
      : copy.request.book;
  // The same per-adult and party prices as the plan; child rates come with the quote.
  const totalText =
    perPerson.chosen === null
      ? messages.terminology.priceOnRequest
      : `${formatPriceEur(perPerson.chosen, locale)} ${copy.picker.perPerson}${perPerson.onRequest > 0 ? " +" : ""}`;
  const partyText =
    perPerson.party === null
      ? null
      : `${formatPriceEur(perPerson.party, locale)} ${fill(tx(locale, "for {who}", "razem: {who}"), {
          who: formatAdultsCount(adults, locale),
        })}`;
  const childNote =
    children + infants > 0
      ? `${[
          children > 0 ? formatChildrenCount(children, locale) : null,
          infants > 0 ? formatInfantsCount(infants, locale) : null,
        ]
          .filter(Boolean)
          .join(", ")}: ${tx(locale, "child rates are confirmed with your quote.", "ceny dla dzieci organizator potwierdza w wycenie.")}`
      : null;

  // One form, shown either at the end of the page or in the booking step.
  const requestPanel = submittedQuote ? (
    <div
      id="tb-quote-confirmation"
      tabIndex={-1}
      data-testid="tb-quote-confirmation"
      className="space-y-5 rounded-[1.75rem] bg-linen p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-olive">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {copy.quote.confirmationBadge}
        </span>
        <Badge tone="petrol">
          {transportPreference === "private"
            ? copy.setup.tierVip
            : copy.setup.tierStandard}
        </Badge>
      </div>

      <h3 className="font-display text-2xl text-ink sm:text-3xl">
        {copy.quote.confirmationRef}:{" "}
        <span className="tabular-nums text-accent">
          {submittedQuote.reference}
        </span>
      </h3>

      <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-paper p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate">{copy.setup.cityLabel}</dt>
          <dd className="mt-0.5 font-bold text-ink">
            {activeCityMeta?.name}
          </dd>
        </div>
        <div>
          <dt className="text-slate">
            {copy.setup.startDateLabel}
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-ink">
            {formatDateLocalized(
              submittedQuote.preferredStartDate,
              locale,
            )}{" "}
            · {formatDaysCount(submittedQuote.durationDays, locale)}
          </dd>
        </div>
        <div>
          <dt className="text-slate">{tb.travellersLabel}</dt>
          <dd className="mt-0.5 font-bold text-ink">
            {formatAdultsCount(submittedQuote.adults, locale)}
            {submittedQuote.children > 0
              ? `, ${formatChildrenCount(submittedQuote.children, locale)}`
              : ""}
            {(submittedQuote.infants ?? 0) > 0
              ? `, ${formatInfantsCount(submittedQuote.infants ?? 0, locale)}`
              : ""}
          </dd>
        </div>
        <div>
          <dt className="text-slate">
            {copy.quote.summaryTitle}
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-ink">
            {totalText}
            {partyText && <span className="block font-semibold">{partyText}</span>}
            {childNote && <span className="block font-normal text-slate">{childNote}</span>}
          </dd>
        </div>
      </dl>
      {packageRecap(false)}

      <p className="text-sm leading-relaxed text-slate">
        {copy.quote.confirmationNotice}
      </p>

      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={() => {
          setSubmitted(null);
          if (isRequestOpen) closeRequest();
        }}
      >
        {copy.quote.buildAnotherBtn}
      </Button>
    </div>
  ) : (
    <form
      onSubmit={handleQuoteSubmit}
      noValidate
      className="space-y-6 rounded-[1.75rem] bg-linen p-5 sm:p-8"
    >
      {formErrors.plan && (
        <p
          role="alert"
          className="rounded-2xl bg-terracotta/15 px-4 py-3 text-xs font-bold text-accent"
        >
          {formErrors.plan}
        </p>
      )}

      <fieldset className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <legend className="mb-3 text-base font-bold">
          {tx(locale, "Pickup from your hotel", "Odbiór z hotelu")}
        </legend>
                    {departureCitySlug !== "djerba" && (
                    <div className="min-w-0 ">
                      <label
                        htmlFor="tb-pickup-zone"
                        className={LABEL}
                      >
                        {copy.setup.pickupZoneLabel}
                      </label>
                      <select
                        id="tb-pickup-zone"
                        data-testid="tb-pickup-zone"
                        value={selectedPickupId}
                        onChange={(e) => {
                          setSelectedPickupId(e.target.value);
                          setStay({ pickupId: e.target.value, hotel: hotelName });
                        }}
                        className="field mt-1.5"
                      >
                        <option value="">{copy.setup.pickupZoneDefault}</option>
                        {cityPickups.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name} ({zone.pickupWindow})
                          </option>
                        ))}
                      </select>
                    </div>
                    )}
                    {hasHotelList(departureCitySlug) ? (
                    <div className="min-w-0 sm:col-span-2" data-testid="tb-hotel-picker">
                      <HotelPickupPicker
                        key={departureCitySlug}
                        city={departureCitySlug}
                        testId="tb"
                        value={{ hotelId: planHotel?.id, hotelText: hotelName }}
                        onChange={(next) => {
                          const name = next.hotelText ?? "";
                          setHotelTouched(true);
                          setPickedHotelId(next.hotelId);
                          setHotelName(name);
                          setStay({ pickupId: selectedPickupId, hotel: name });
                        }}
                      />
                    </div>
                    ) : (
                    <div className="min-w-0 ">
                      <label
                        htmlFor="tb-hotel-name"
                        className={LABEL}
                      >
                        {copy.setup.hotelLabel}
                      </label>
                      <input
                        id="tb-hotel-name"
                        type="text"
                        data-testid="tb-hotel-name"
                        autoComplete="off"
                        maxLength={120}
                        value={hotelName}
                        onChange={(e) => {
                          setHotelName(e.target.value);
                          setStay({
                            pickupId: selectedPickupId,
                            hotel: e.target.value,
                          });
                        }}
                        placeholder={copy.setup.hotelPlaceholder}
                        className="field mt-1.5"
                      />
                    </div>
                    )}
        <p className="text-[13px] leading-snug text-slate sm:col-span-2">
          {discover.stay.note} {discover.plan.hotelNote}
        </p>
        <div className="min-w-0 sm:col-span-2">
          <span className={LABEL}>{copy.setup.interestsLabel}</span>
          <div className="mt-2 flex flex-wrap gap-2">
                      {categories.map((cat) => {
                        const active = interests.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => toggleInterest(cat.slug)}
                            className={cn(
                              "min-h-11 rounded-full border px-4 text-sm font-bold transition-colors cursor-pointer",
                              active
                                ? "border-petrol bg-petrol text-ivory"
                                : "border-ink/15 text-ink hover:border-ink/40",
                            )}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="tb-first-name"
            className={LABEL}
          >
            {copy.quote.firstNameLabel} *
          </label>
          <input
            id="tb-first-name"
            required
            aria-describedby={
              formErrors.firstName ? "tb-first-name-error" : undefined
            }
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            aria-invalid={
              formErrors.firstName ? "true" : undefined
            }
            className={UNDERLINE_INPUT}
          />
          {formErrors.firstName && (
            <p id="tb-first-name-error" role="alert" className="mt-1 text-sm font-semibold text-accent">
              {formErrors.firstName}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tb-last-name"
            className={LABEL}
          >
            {copy.quote.lastNameLabel} *
          </label>
          <input
            id="tb-last-name"
            required
            aria-describedby={
              formErrors.lastName ? "tb-last-name-error" : undefined
            }
            type="text"
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            aria-invalid={
              formErrors.lastName ? "true" : undefined
            }
            className={UNDERLINE_INPUT}
          />
          {formErrors.lastName && (
            <p id="tb-last-name-error" role="alert" className="mt-1 text-sm font-semibold text-accent">
              {formErrors.lastName}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tb-email"
            className={LABEL}
          >
            {copy.quote.emailLabel} *
          </label>
          <input
            id="tb-email"
            required
            aria-describedby={
              formErrors.email ? "tb-email-error" : undefined
            }
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={formErrors.email ? "true" : undefined}
            className={UNDERLINE_INPUT}
          />
          {formErrors.email && (
            <p id="tb-email-error" role="alert" className="mt-1 text-sm font-semibold text-accent">
              {formErrors.email}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tb-phone"
            className={LABEL}
          >
            {copy.quote.phoneLabel} *
          </label>
          <input
            id="tb-phone"
            required
            aria-describedby={
              formErrors.phone ? "tb-phone-error" : undefined
            }
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+48 / +44 / +216…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={formErrors.phone ? "true" : undefined}
            className={UNDERLINE_INPUT}
          />
          {formErrors.phone && (
            <p id="tb-phone-error" role="alert" className="mt-1 text-sm font-semibold text-accent">
              {formErrors.phone}
            </p>
          )}
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label
            htmlFor="tb-whatsapp"
            className={LABEL}
          >
            {copy.quote.whatsappLabel}
          </label>
          <input
            id="tb-whatsapp"
            type="tel"
            inputMode="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className={UNDERLINE_INPUT}
          />
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label
            htmlFor="tb-notes"
            className={LABEL}
          >
            {copy.quote.notesLabel}
          </label>
          <textarea
            id="tb-notes"
            rows={3}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder={copy.quote.notesPlaceholder}
            className="field mt-1.5"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-ink/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[13px] leading-relaxed text-slate">
          {copy.quote.demoNote}
        </p>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          data-testid="tb-submit-quote"
          className="w-full shrink-0 sm:w-auto"
        >
          {copy.quote.submitBtn}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="pb-28 lg:pb-16">
      {/* Top Mode Switcher Bar */}
      <div>
        <div className="page-shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div
            role="tablist"
            aria-label={tb.title}
            className="inline-flex rounded-full bg-linen p-1 max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:justify-center"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "excursions"}
              data-testid="tb-tab-excursions"
              onClick={() => setActiveTab("excursions")}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors cursor-pointer",
                activeTab === "excursions"
                  ? "bg-petrol text-ivory"
                  : "text-ink hover:bg-ivory/70",
              )}
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.tabs.planner}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "transfer"}
              data-testid="tb-tab-transfer"
              onClick={() => setActiveTab("transfer")}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors cursor-pointer",
                activeTab === "transfer"
                  ? "bg-petrol text-ivory"
                  : "text-ink hover:bg-ivory/70",
              )}
            >
              <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.tabs.transfer}</span>
            </button>
          </div>

          {activeTab === "excursions" && totalPlannedCount > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#trip-picker"
                className="inline-flex min-h-11 items-center text-sm font-bold underline decoration-terracotta decoration-2 underline-offset-[5px] hover:text-accent"
              >
                {copy.quote.viewItineraryBtn}
              </a>
              <button
                type="button"
                onClick={() => {
                  setItems([]);
                  setAttractionItems([]);
                  setFreeDates([]);
                  setPackageSlug(null);
                }}
                className="min-h-11 cursor-pointer text-sm font-semibold text-slate hover:text-accent"
              >
                {copy.plan.clearPlan}
              </button>
            </div>
          )}
        </div>
      </div>

      {notice && activeTab === "excursions" && (
        <p
          role="status"
          data-testid="plan-notice"
          className="page-shell pt-5 font-semibold"
        >
          {discover.plan[notice]}
        </p>
      )}

      {activeTab === "transfer" ? (
        <section className="page-shell py-10 sm:py-14">
          <div className="mx-auto max-w-4xl">
            <TransferEnquiryForm />
          </div>
        </section>
      ) : (
        <>
          {/* Chapter 1: Trip Frame (Setup Strip) */}
          <section className="page-shell pt-8 sm:pt-12">
            <h2 className="sr-only">{copy.setup.title.join(" ")}</h2>
            <div className="rounded-[1.75rem] bg-linen p-3 sm:p-4">
              <div
                className={cn(
                  "search-bar grid grid-cols-2",
                  showCountry
                    ? "md:grid-cols-4 lg:grid-cols-[0.8fr_1fr_1fr_1fr_auto_auto_auto]"
                    : "md:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto_auto_auto]",
                )}
              >
                {/* Country: only worth a choice once there is more than one */}
                {showCountry && (
                <div className="min-w-0">
                  <label
                    htmlFor="tb-country-select"
                    className={LABEL}
                  >
                    {copy.setup.countryLabel}
                  </label>
                  <select
                    id="tb-country-select"
                    data-testid="tb-country-select"
                    value={countrySlug}
                    onChange={(e) => setCountrySlug(e.target.value)}
                    className={PILL_CONTROL}
                  >
                    {countries.map((country) => {
                      const cCopy = getLocalizedCountryCopy(country, locale);
                      const disabled = country.status !== "active";
                      return (
                        <option
                          key={country.slug}
                          value={country.slug}
                          disabled={disabled}
                        >
                          {cCopy.name}
                          {disabled ? ` (${copy.setup.countryComingSoon})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
                )}

                {/* Departure City */}
                <div className={cn("min-w-0", !showCountry && "max-md:col-span-2")}>
                  <label
                    htmlFor="tb-departure-city"
                    className={LABEL}
                  >
                    {copy.setup.cityLabel}
                  </label>
                  <select
                    id="tb-departure-city"
                    data-testid="tb-departure-city"
                    value={departureCitySlug}
                    onChange={(e) =>
                      handleCityChange(e.target.value as DepartureHubSlug)
                    }
                    className={PILL_CONTROL}
                  >
                    {hubs.map((hub) => (
                      <option key={hub.slug} value={hub.slug}>
                        {hub.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Start Date */}
                <div className="min-w-0">
                  <label
                    htmlFor="tb-start-date"
                    className={LABEL}
                  >
                    {copy.setup.startDateLabel}
                  </label>
                  <input
                    id="tb-start-date"
                    type="date"
                    data-testid="tb-start-date"
                    value={startDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className={cn(PILL_CONTROL, "tabular-nums")}
                  />
                </div>

                {/* End Date */}
                <div className="min-w-0">
                  <label
                    htmlFor="tb-end-date"
                    className={LABEL}
                  >
                    {copy.setup.endDateLabel}
                  </label>
                  <input
                    id="tb-end-date"
                    type="date"
                    data-testid="tb-end-date"
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={cn(PILL_CONTROL, "tabular-nums")}
                  />
                </div>

                {/* Adults Stepper */}
                <div className="min-w-0">
                  <span className={LABEL}>
                    {copy.setup.adultsLabel}
                  </span>
                  <div className="-ml-2.5 flex items-center">
                    <button
                      type="button"
                      data-testid="tb-adults-decrement"
                      onClick={() => setAdults((a) => Math.max(1, a - 1))}
                      disabled={adults <= 1}
                      aria-label={
                        tx(locale, "Decrease adults", "Zmniejsz liczbę dorosłych")
                      }
                      className={ROUND_BTN}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-6 text-center text-lg font-extrabold tabular-nums">
                      {adults}
                    </span>
                    <button
                      type="button"
                      data-testid="tb-adults-increment"
                      onClick={() => setAdults((a) => Math.min(30, a + 1))}
                      disabled={adults >= 30}
                      aria-label={
                        tx(locale, "Increase adults", "Zwiększ liczbę dorosłych")
                      }
                      className={ROUND_BTN}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Children Stepper */}
                <div className="min-w-0">
                  <span className={LABEL}>
                    {copy.setup.childrenLabel}{" "}
                    <span className="whitespace-nowrap text-xs">
                      {tx(locale, "3–12", "3–12 lat")}
                    </span>
                  </span>
                                    <div className="-ml-2.5 flex items-center">
                    <button
                      type="button"
                      data-testid="tb-children-decrement"
                      onClick={() => setChildren((c) => Math.max(0, c - 1))}
                      disabled={children <= 0}
                      aria-label={
                        tx(locale, "Decrease children", "Zmniejsz liczbę dzieci")
                      }
                      className={ROUND_BTN}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-6 text-center text-lg font-extrabold tabular-nums">
                      {children}
                    </span>
                    <button
                      type="button"
                      data-testid="tb-children-increment"
                      onClick={() => setChildren((c) => Math.min(20, c + 1))}
                      disabled={children >= 20}
                      aria-label={
                        tx(locale, "Increase children", "Zwiększ liczbę dzieci")
                      }
                      className={ROUND_BTN}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Infants: free on some Standard excursions, half price on the rest */}
                <div className="min-w-0">
                  <span className={LABEL} title={tx(locale, "Free on excursions that allow it; the child rate on the others and on VIP. To be confirmed by the operator.", "Bezpłatnie na wycieczkach, które to przewidują; na pozostałych i w VIP stawka dziecięca. Do potwierdzenia przez organizatora.")}>
                    {tx(locale, "Under 3", "Dzieci do 3 lat")}{" "}
                    <span className="whitespace-nowrap text-xs">
                      {tx(locale, "rate with the quote", "cena w wycenie")}
                    </span>
                  </span>
                  <div className="-ml-2.5 flex items-center">
                    <button
                      type="button"
                      data-testid="tb-infants-decrement"
                      onClick={() => setInfants((c) => Math.max(0, c - 1))}
                      disabled={infants <= 0}
                      aria-label={tx(locale, "Fewer children under 3", "Zmniejsz liczbę dzieci do 3 lat")}
                      className={ROUND_BTN}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span data-testid="tb-infants-count" className="min-w-6 text-center text-lg font-extrabold tabular-nums">
                      {infants}
                    </span>
                    <button
                      type="button"
                      data-testid="tb-infants-increment"
                      onClick={() => setInfants((c) => Math.min(10, c + 1))}
                      disabled={infants >= 10}
                      aria-label={tx(locale, "More children under 3", "Więcej dzieci do 3 lat")}
                      className={ROUND_BTN}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Standard or VIP */}
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div
                  role="group"
                  aria-label={copy.setup.tierLabel}
                  className="grid grid-cols-2 gap-1 rounded-[1.25rem] bg-paper p-1 md:col-span-2 lg:col-span-1"
                >
                  {(
                    [
                      {
                        id: "shared",
                        label: copy.setup.tierStandard,
                        hint: copy.setup.tierStandardHint,
                      },
                      {
                        id: "private",
                        label: copy.setup.tierVip,
                        hint: copy.setup.tierVipHint,
                      },
                    ] as const
                  ).map((opt) => {
                    const active = transportPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`tb-transport-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => setTransportPreference(opt.id)}
                        className={cn(
                          "min-h-14 cursor-pointer rounded-2xl px-4 py-2.5 text-left transition-colors",
                          active ? "bg-petrol text-ivory" : "hover:bg-linen/70",
                        )}
                      >
                        <span className="block font-extrabold leading-tight">
                          {opt.label}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block text-[13px] leading-snug",
                            active ? "text-ivory/80" : "text-slate",
                          )}
                        >
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>

              </div>
              <p className="px-2 pt-2.5 text-[13px] leading-snug text-slate">
                {tx(locale, "You give your hotel and pickup point with the request.", "Miejsce odbioru i hotel podasz w zapytaniu.")}
              </p>
            </div>
          </section>

          {/* Chapter 2: Two-Column Editorial Workspace */}
          <section id="trip-picker" className="page-shell py-10 sm:py-14">
            <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-x-14">
              {/* LEFT COLUMN: what to add. On a wide screen it stays in view and its
                  list scrolls on its own, so it never leaves a gap beside a long plan. */}
              <div
                data-testid="tb-catalogue"
                className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:flex-col"
              >
                <div className="shrink-0">
                  <h2 className="text-[clamp(1.6rem,2.4vw,2.1rem)] leading-none">
                    <SplitTitle parts={copy.picker.title} />
                  </h2>
                </div>

                {/* Picker Mode Switcher: Excursions vs Attractions */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex rounded-full bg-linen p-1">
                    <button
                      type="button"
                      data-testid="tb-picker-excursions"
                      onClick={() => setPickerMode("excursions")}
                      className={cn(
                        "min-h-11 rounded-full px-4 text-sm font-bold leading-tight transition-colors cursor-pointer",
                        pickerMode === "excursions"
                          ? "bg-petrol text-ivory"
                          : "text-ink hover:bg-ivory/70",
                      )}
                    >
                      {copy.picker.modeExcursions} ({tours.length})
                    </button>
                    <button
                      type="button"
                      data-testid="tb-picker-attractions"
                      onClick={() => setPickerMode("attractions")}
                      className={cn(
                        "min-h-11 rounded-full px-4 text-sm font-bold leading-tight transition-colors cursor-pointer",
                        pickerMode === "attractions"
                          ? "bg-petrol text-ivory"
                          : "text-ink hover:bg-ivory/70",
                      )}
                    >
                      {copy.picker.modeAttractions} ({attractions.length})
                    </button>
                  </div>

                  {pickerMode === "attractions" && (
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="tb-attraction-day"
                        className="text-xs font-bold text-slate"
                      >
                        {copy.picker.addToDayLabel}:
                      </label>
                      <select
                        id="tb-attraction-day"
                        data-testid="tb-attraction-target-day"
                        value={resolvedTargetAttractionDate}
                        onChange={(e) =>
                          setTargetAttractionDate(e.target.value)
                        }
                        className="field h-11 w-auto text-sm"
                      >
                        {tripDays.map((d, i) => (
                          <option key={d} value={d}>
                            {copy.plan.dayPrefix} {i + 1} ·{" "}
                            {formatDateLocalized(d, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Search + Filter Strip */}
                {pickerMode === "excursions" ? (
                  <div className="space-y-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
                    <div className="relative shrink-0">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                      <input
                        type="search"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder={copy.picker.searchExcursionsPlaceholder}
                        className="field rounded-full pl-10"
                      />
                    </div>
                    <div className="rail-bleed flex shrink-0 gap-1.5 overflow-x-auto sm:flex-wrap">
                      <button
                        type="button"
                        onClick={() => setCatalogCategory("all")}
                        className={cn(
                          "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors lg:min-h-9 lg:px-3 lg:text-[13px]",
                          catalogCategory === "all"
                            ? "border-petrol bg-petrol text-ivory"
                            : "border-ink/15 text-ink hover:border-ink/40",
                        )}
                      >
                        {copy.picker.allCategories}
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => setCatalogCategory(cat.slug)}
                          className={cn(
                            "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors lg:min-h-9 lg:px-3 lg:text-[13px]",
                            catalogCategory === cat.slug
                              ? "border-petrol bg-petrol text-ivory"
                              : "border-ink/15 text-ink hover:border-ink/40",
                          )}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>

                    {/* Excursions list. Phones see the first few, then all on request;
                        on a wide screen the column stays in view and scrolls on its own. */}
                    {(() => {
                      const here = filteredTours.filter((tour) =>
                        tour.departureCitySlugs.includes(departureCitySlug),
                      );
                      // Other towns of the same region only: Djerba and the mainland are never mixed.
                      const elsewhere = filteredTours.filter(
                        (tour) =>
                          !tour.departureCitySlugs.includes(departureCitySlug) &&
                          tourServesRegion(tour, departureCitySlug),
                      );
                      // Trips that run during the stay first; the rest stay listed, marked.
                      const byRuns = (list: Tour[]) => [
                        ...list.filter((tour) => runsInStay.get(tour.slug) !== false),
                        ...list.filter((tour) => runsInStay.get(tour.slug) === false),
                      ];
                      const shown = showOtherTowns ? byRuns([...here, ...elsewhere]) : byRuns(here);
                      return (
                        <>
                          <div
                            data-testid="tb-catalogue-list"
                            className="relative divide-y divide-ink/10 rounded-[1.5rem] bg-paper px-3 sm:px-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
                          >
                            {shown.length === 0 ? (
                              <p className="p-6 text-slate">{copy.picker.noMatches}</p>
                            ) : (
                              shown.map((tour, index) => {
                                const cover = tour.images[0];
                                const stdUnit = getTierUnitPrice(tour, departureCitySlug, "group");
                                const vipUnit = getTierUnitPrice(tour, departureCitySlug, "private");
                                const activeUnit =
                                  transportPreference === "private" ? vipUnit : stdUnit;
                                const countInPlan = plannedTourCounts.get(tour.slug) ?? 0;
                                const supportsCity = tour.departureCitySlugs.includes(departureCitySlug);
                                const runs = runsInStay.get(tour.slug) ?? true;
                                const refused = tour.slug in notAdded;
                                const nextDate = notAdded[tour.slug];
                                return (
                                  <article
                                    key={tour.slug}
                                    data-testid={`tb-catalogue-${tour.slug}`}
                                    data-runs={runs ? "true" : "false"}
                                    className={cn(
                                      "grid grid-cols-[clamp(3.5rem,18vw,4.5rem)_1fr_auto] items-center gap-3 py-3",
                                      !showWholeList && index >= PICKER_PAGE && "max-lg:hidden",
                                    )}
                                  >
                                    {cover ? (
                                      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-linen">
                                        <Image
                                          src={cover.src}
                                          alt={cover.alt}
                                          fill
                                          sizes="72px"
                                          className={cn("object-cover", !runs && "opacity-60 grayscale-[40%]")}
                                        />
                                      </div>
                                    ) : (
                                      <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-linen text-petrol">
                                        <Compass className="h-5 w-5" />
                                      </div>
                                    )}

                                    <div className="min-w-0">
                                      <p className="line-clamp-1 text-[13px] leading-snug text-slate">
                                        {formatDurationLocalized(tour.durationHours, tour.durationDays, locale)}
                                        {!supportsCity && (
                                          <span className="text-accent">
                                            {" · "}
                                            {fill(tx(locale, "from {city}", "z: {city}"), {
                                              city:
                                                getDepartureHubMeta(tour.primaryDepartureCity, locale)?.name ??
                                                tour.primaryDepartureCity,
                                            })}
                                          </span>
                                        )}
                                      </p>
                                      <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-[-0.015em] text-ink">
                                        <LocaleLink href={`/tours/${tour.slug}`} className="hover:text-petrol">
                                          {tour.title}
                                        </LocaleLink>
                                      </h3>
                                      {runs && !refused ? (
                                        <p className="mt-0.5 text-[13px] tabular-nums text-slate">
                                          {activeUnit !== null ? (
                                            <>
                                              <span className="text-[15px] font-extrabold text-ink">
                                                {formatPriceEur(activeUnit, locale)}
                                              </span>{" "}
                                              {copy.picker.perPerson}
                                              {transportPreference !== "private" &&
                                                vipUnit !== null &&
                                                stdUnit !== null &&
                                                vipUnit > stdUnit && (
                                                  <> · {copy.picker.vipLabel} {formatPriceEur(vipUnit, locale)}</>
                                                )}
                                            </>
                                          ) : (
                                            <span className="font-bold text-petrol">
                                              {messages.tourCard.onRequest}
                                            </span>
                                          )}
                                        </p>
                                      ) : (
                                        <p
                                          data-testid={`tb-not-running-${tour.slug}`}
                                          className="mt-0.5 text-[13px] font-semibold leading-snug text-accent"
                                        >
                                          {nextDate
                                            ? fill(
                                                tx(locale, "Does not run during your dates. Next: {date}.", "Nie kursuje w Twoich dniach. Najbliżej: {date}."),
                                                { date: formatDateLocalized(nextDate, locale) },
                                              )
                                            : tx(locale, "Does not run during your dates.", "Nie kursuje w Twoich dniach.")}
                                        </p>
                                      )}
                                    </div>

                                    <div className="flex flex-col items-center gap-0.5">
                                      <button
                                        type="button"
                                        data-testid={`tb-add-${tour.slug}`}
                                        aria-label={`${copy.picker.addExcursion}: ${tour.title}`}
                                        title={
                                          runs
                                            ? copy.picker.addExcursion
                                            : tx(locale, "Does not run during your dates", "Nie kursuje w Twoich dniach")
                                        }
                                        disabled={!runs}
                                        onClick={() => addTourToTrip(tour)}
                                        className={cn(
                                          "grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:bg-linen disabled:text-slate",
                                          countInPlan > 0
                                            ? "bg-aqua text-petrol-deep hover:bg-aqua/70"
                                            : "bg-petrol text-ivory hover:bg-petrol-deep",
                                        )}
                                      >
                                        {countInPlan > 0 ? (
                                          <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                        ) : (
                                          <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                        )}
                                      </button>
                                      {countInPlan > 0 && (
                                        <span className="text-center text-[12px] font-bold leading-tight text-olive">
                                          {copy.picker.addedCount(countInPlan)}
                                        </span>
                                      )}
                                    </div>
                                  </article>
                                );
                              })
                            )}
                            {elsewhere.length > 0 && (
                              <div className="py-3">
                                <button
                                  type="button"
                                  data-testid="tb-other-towns"
                                  aria-expanded={showOtherTowns}
                                  onClick={() => setShowOtherTowns((v) => !v)}
                                  className="min-h-11 cursor-pointer text-left text-sm font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
                                >
                                  {showOtherTowns
                                    ? fill(
                                        tx(locale, "Show only trips from {city}", "Pokaż tylko wyjazdy z: {city}"),
                                        { city: activeCityMeta?.name ?? "" },
                                      )
                                    : fill(
                                        tx(locale, "{count} more leave from other towns (the operator confirms how you get there)", "Jeszcze {count} z innych miast (dojazd do zbiórki potwierdza organizator)"),
                                        { count: elsewhere.length },
                                      )}
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="lg:hidden">
                            <ShowWholeList
                              total={shown.length}
                              shown={showWholeList}
                              onShow={() => setWholeListFor(pickerListKey)}
                              locale={locale}
                            />
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  /* Attractions & Landmarks Picker (Phase 5 records) */
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                      <input
                        type="search"
                        value={attractionSearch}
                        onChange={(e) => setAttractionSearch(e.target.value)}
                        placeholder={copy.picker.searchAttractionsPlaceholder}
                        className="field rounded-full pl-10"
                      />
                    </div>
                    <div className="rail-bleed flex gap-1.5 overflow-x-auto sm:flex-wrap">
                      <button
                        type="button"
                        onClick={() => setAttractionRegion("all")}
                        className={cn(
                          "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors",
                          attractionRegion === "all"
                            ? "border-petrol bg-petrol text-ivory"
                            : "border-ink/15 text-ink hover:border-ink/40",
                        )}
                      >
                        {copy.picker.allRegions}
                      </button>
                      {attractionRegions.map((reg) => (
                        <button
                          key={reg}
                          type="button"
                          onClick={() => setAttractionRegion(reg)}
                          className={cn(
                            "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors",
                            attractionRegion === reg
                              ? "border-petrol bg-petrol text-ivory"
                              : "border-ink/15 text-ink hover:border-ink/40",
                          )}
                        >
                          {copy.regions[reg] ?? reg}
                        </button>
                      ))}
                    </div>

                    <div className="relative divide-y divide-ink/10 rounded-[1.5rem] bg-paper px-3 sm:px-4">
                      {filteredAttractions.length === 0 ? (
                        <p className="p-6 text-slate">
                          {copy.picker.noMatches}
                        </p>
                      ) : (
                        filteredAttractions.slice(0, showWholeList ? undefined : PICKER_PAGE).map((attr) => {
                          const countInPlan =
                            plannedAttractionCounts.get(attr.id) ?? 0;
                          const matchingTour = attr.matchingTourSlugs[0]
                            ? tourBySlug.get(attr.matchingTourSlugs[0])
                            : undefined;

                          return (
                            <article
                              key={attr.id}
                              className="grid grid-cols-[clamp(3.5rem,20vw,5.25rem)_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[7rem_1fr_auto] sm:gap-4"
                            >
                              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-linen sm:aspect-[5/4]">
                                <Image
                                  src={attr.photo.src}
                                  alt={attr.photo.alt}
                                  fill
                                  sizes="112px"
                                  className="object-cover"
                                />
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-snug text-slate">
                                  <span>
                                    {copy.regions[attr.region] ?? attr.region}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {copy.attractionCategories[attr.category]}
                                  </span>
                                  <span>·</span>
                                  <span className="tabular-nums">
                                    {copy.picker.visitMinutes(attr.visitMinutes)}
                                  </span>
                                </div>
                                <h3 className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                                  {attr.name}
                                </h3>
                                <p className="line-clamp-2 text-[13px] leading-snug text-slate">
                                  {attr.description}
                                </p>
                                {matchingTour && (
                                  <button
                                    type="button"
                                    onClick={() => addTourToTrip(matchingTour)}
                                    className="inline-flex items-center gap-1 min-h-6 pt-0.5 text-left text-[13px] font-bold leading-snug text-petrol hover:underline cursor-pointer"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    <span>
                                      {copy.picker.includedInTour}:{" "}
                                      {matchingTour.title} (+{" "}
                                      {copy.picker.addMatchingTour})
                                    </span>
                                  </button>
                                )}
                              </div>

                              <div className="flex flex-col items-center gap-1">
                                <button
                                  type="button"
                                  data-testid={`tb-attraction-add-${attr.id}`}
                                  aria-label={`${copy.picker.addAttraction}: ${attr.name}`}
                                  title={copy.picker.addAttraction}
                                  onClick={() => addAttractionToTrip(attr)}
                                  className={cn(
                                    "grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors",
                                    countInPlan > 0
                                      ? "bg-aqua text-petrol-deep hover:bg-aqua/70"
                                      : "bg-petrol text-ivory hover:bg-petrol-deep",
                                  )}
                                >
                                  {countInPlan > 0 ? (
                                    <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                  ) : (
                                    <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                  )}
                                </button>
                                {countInPlan > 0 && (
                                  <span className="max-w-16 text-center text-xs font-bold leading-tight text-olive">
                                    {copy.picker.addedCount(countInPlan)}
                                  </span>
                                )}
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                    <ShowWholeList
                      total={filteredAttractions.length}
                      shown={showWholeList}
                      onShow={() => setWholeListFor(pickerListKey)}
                      locale={locale}
                    />
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: the plan, day by day, and what it costs. One place
                  for each trip; its price summary stays in view at the bottom. */}
              <div
                ref={planColumnRef}
                data-testid="tb-plan-column"
                className="min-w-0 space-y-4"
              >
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <h2 className="text-[clamp(1.6rem,2.4vw,2.1rem)] leading-none">
                    <SplitTitle parts={copy.plan.title} />
                  </h2>
                  {totalPlannedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="no-print inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-ink hover:bg-linen"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      {copy.review.printBtn}
                    </button>
                  )}
                  <p role="status" aria-live="polite" className="sr-only">
                    {placementAnnouncement}
                  </p>
                </div>

                {planNotes.length > 0 && (
                  <ul
                    data-testid="tb-plan-notes"
                    className="space-y-1 rounded-2xl bg-sand/45 px-4 py-3 text-sm font-medium"
                  >
                    {planNotes.map((note) => (
                      <li key={note} className="flex gap-2">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        {note}
                      </li>
                    ))}
                  </ul>
                )}

                {items.length === 0 && attractionItems.length === 0 ? (
                  <>
                    <EmptyState
                      icon={<Compass className="h-6 w-6" />}
                      title={copy.plan.emptyTitle}
                      description={copy.plan.emptyBody}
                      className="rounded-[1.5rem] border border-sand bg-linen/50"
                    />
                    {isHydrated && savedPlans.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-lg font-extrabold">{discover.plan.savedPlans}</h3>
                        <SavedPlans onOpen={openPlan} />
                      </div>
                    )}
                  </>
                ) : (
                  <ol data-testid="tb-itinerary" className="rounded-[1.5rem] bg-linen/60 px-3 sm:px-4">
                    {visualDays.map((day) => {
                      const kind = getDayKind(day, { start: startDate, end: endDate }, freeDates);
                      const stayIndex = tripDays.indexOf(day.date);
                      const starting = day.excursions.filter((e) => e.tourDay === 1);
                      const continuing = day.excursions.filter((e) => e.tourDay > 1);
                      const empty = day.excursions.length === 0 && day.attractions.length === 0;
                      return (
                        <li
                          key={day.date}
                          data-testid={`tb-day-${day.date}`}
                          data-kind={kind}
                          className="border-b border-ink/10 py-3 last:border-b-0"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <p className="text-[15px] font-extrabold">
                              {stayIndex >= 0 ? `${copy.plan.dayPrefix} ${stayIndex + 1}` : null}
                              <span className={cn("font-medium text-slate", stayIndex >= 0 && "ml-1.5")}>
                                {stayIndex >= 0 ? "· " : ""}
                                {formatDateLocalized(day.date, locale)}
                              </span>
                            </p>
                            <span
                              className={cn(
                                "text-[12px] font-bold uppercase tracking-[0.06em]",
                                kind === "outside" ? "text-accent" : "text-petrol",
                              )}
                            >
                              {pickLocalized(DAY_KIND_LABEL, locale)[kind]}
                            </span>
                          </div>

                          {day.overload && (
                            <div
                              data-testid="tb-overload-warning"
                              className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand/50 px-3 py-2 text-sm"
                            >
                              <span className="flex gap-2">
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                                {copy.overload.dayOverloaded(
                                  `${copy.plan.dayPrefix} ${day.overload.dayNumber}`,
                                  String(day.overload.plannedHours),
                                  day.overload.stopCount,
                                )}
                              </span>
                              {day.overload.suggestedFreeDate && day.overload.lastMoveableTarget && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const target = day.overload?.lastMoveableTarget;
                                    const to = day.overload?.suggestedFreeDate;
                                    if (!target || !to) return;
                                    if (target.kind === "attraction") updateAttractionDate(target.id, to);
                                    else updateItemDate(target.id, to);
                                  }}
                                  className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-petrol/35 bg-paper px-3 text-[13px] font-bold text-petrol hover:bg-petrol hover:text-ivory"
                                >
                                  {copy.overload.moveToFreeDay(
                                    formatDateLocalized(day.overload.suggestedFreeDate, locale),
                                  )}
                                </button>
                              )}
                            </div>
                          )}

                          {starting.map(({ item, tour, departureTime, returnTime }) => {
                            const priced = unitPrice(tour, item.departureCitySlug, tier, item.option);
                            const unit = priced ? priced.base + priced.supplement : null;
                            const optionChoices = variantChoices(tour, item.departureCitySlug, tier);
                            const chosenOption =
                              optionChoices.find((v) => v.option === item.option)?.option ??
                              optionChoices[0]?.option;
                            const choices = dayChoicesById.get(item.id) ?? [];
                            const cities = hubs.filter((hub) => tour.departureCitySlugs.includes(hub.slug));
                            const own = conflictsByItem.get(item.id) ?? [];
                            const availability = availabilityWarnings.find((w) => w.itemId === item.id);
                            const placed = placements[item.id];
                            const lastDay = spanOf(item.assignedDate, tour.durationDays).at(-1)!;
                            // Outside when it starts before the stay or is not back before it ends.
                            const outside = item.assignedDate < startDate || lastDay > endDate;
                            const fromOtherTown = item.departureCitySlug !== departureCitySlug;
                            const blockedLabel: Record<NonNullable<DayChoice["blocked"]>, string> = { busy: tx(locale, "busy", "zajęty"), "not-running": tx(locale, "does not run", "nie kursuje"), "past-stay": tx(locale, "ends after your stay", "kończy się po pobycie") };
                            return (
                              <article
                                key={item.id}
                                data-testid={`tb-item-${item.tourSlug}`}
                                className="mt-2.5 rounded-[1.25rem] bg-paper p-3"
                              >
                                <div className="grid grid-cols-[3.5rem_1fr_auto] items-start gap-3 sm:grid-cols-[4.25rem_1fr_auto]">
                                  <div className="relative aspect-square overflow-hidden rounded-xl bg-linen">
                                    {tour.images[0] && (
                                      <Image src={tour.images[0].src} alt="" fill sizes="68px" className="object-cover" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-[-0.015em]">
                                      <span className="sr-only">{copy.plan.excursionTag}, </span>
                                      {tour.title}
                                    </h3>
                                    <p className="mt-0.5 text-[13px] leading-snug text-slate">
                                      {formatDurationLocalized(tour.durationHours, tour.durationDays, locale)}
                                      {departureTime && returnTime
                                        ? ` · ${formatClock(departureTime)}–${formatClock(returnTime)}`
                                        : ""}
                                      {" · "}
                                      {fill(tx(locale, "from {city}", "z: {city}"), {
                                        city:
                                          hubs.find((h) => h.slug === item.departureCitySlug)?.name ??
                                          item.departureCitySlug,
                                      })}
                                    </p>
                                    {hasPickupSchedule(item.tourSlug, item.departureCitySlug) && (
                                      <p
                                        className="mt-0.5 text-[13px] font-semibold leading-snug text-ink"
                                        data-testid={`tb-item-pickup-${item.tourSlug}`}
                                      >
                                        {planPickupText(item.tourSlug, item.departureCitySlug)}
                                      </p>
                                    )}
                                    <InclusionList
                                      slug={tour.slug}
                                      tier={transportPreference === "private" && tour.tourTypes.includes("private") || !tour.tourTypes.includes("group") ? "vip" : "standard"}
                                      locale={locale}
                                      size="sm"
                                      className="mt-1"
                                    />
                                  </div>
                                  <p className="text-right leading-tight">
                                    <span className="block text-[15px] font-extrabold tabular-nums">
                                      {unit !== null ? formatPriceEur(unit, locale) : messages.tourCard.onRequest}
                                    </span>
                                    {unit !== null && (
                                      <span className="text-[12px] text-slate">{copy.picker.perPerson}</span>
                                    )}
                                  </p>
                                </div>

                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                  <label htmlFor={`move-day-${item.id}`} className="sr-only">
                                    {copy.plan.moveDayLabel}
                                  </label>
                                  <select
                                    id={`move-day-${item.id}`}
                                    data-testid={`tb-item-move-day-${item.tourSlug}`}
                                    value={tripDays.includes(item.assignedDate) ? item.assignedDate : ""}
                                    onChange={(e) => {
                                      if (e.target.value) updateItemDate(item.id, e.target.value);
                                    }}
                                    className="field h-11 min-w-0 flex-1 basis-48 text-sm"
                                  >
                                    {!tripDays.includes(item.assignedDate) && (
                                      <option value="">{formatDateLocalized(item.assignedDate, locale)}</option>
                                    )}
                                    {choices.map((choice, dIdx) => (
                                      <option
                                        key={choice.date}
                                        value={choice.date}
                                        disabled={choice.blocked !== null && choice.date !== item.assignedDate}
                                      >
                                        {copy.plan.dayPrefix} {dIdx + 1} · {formatDateLocalized(choice.date, locale)}
                                        {choice.blocked && choice.date !== item.assignedDate
                                          ? ` (${blockedLabel[choice.blocked]})`
                                          : ""}
                                      </option>
                                    ))}
                                  </select>
                                  {optionChoices.length > 1 && (
                                    <>
                                      <label htmlFor={`item-option-${item.id}`} className="sr-only">
                                        {packagesCopy.option}
                                      </label>
                                      <select
                                        id={`item-option-${item.id}`}
                                        data-testid={`tb-item-option-${item.tourSlug}`}
                                        value={chosenOption ?? ""}
                                        onChange={(e) => updateItemOption(item.id, e.target.value as VariantOption)}
                                        className="field h-11 w-auto min-w-0 text-sm"
                                      >
                                        {optionChoices.map((variant) => (
                                          <option key={variant.id} value={variant.option!}>
                                            {variant.title.replace(/^[^:]*:\s*/, "")} · {formatPriceEur(variant.priceRule.adultPrice!, locale)}
                                          </option>
                                        ))}
                                      </select>
                                    </>
                                  )}
                                  {cities.length > 1 && (
                                    <>
                                      <label htmlFor={`item-city-${item.id}`} className="sr-only">
                                        {copy.plan.cityLabel}
                                      </label>
                                      <select
                                        id={`item-city-${item.id}`}
                                        data-testid={`tb-item-city-${item.tourSlug}`}
                                        value={item.departureCitySlug}
                                        onChange={(e) => updateItemCity(item.id, e.target.value as DepartureHubSlug)}
                                        className="field h-11 w-auto min-w-0 text-sm"
                                      >
                                        {cities.map((hub) => (
                                          <option key={hub.slug} value={hub.slug}>
                                            {hub.name}
                                          </option>
                                        ))}
                                      </select>
                                    </>
                                  )}
                                  <div className="ml-auto flex items-center">
                                    <button
                                      type="button"
                                      data-testid={`tb-item-replace-${item.tourSlug}`}
                                      onClick={() => setReplaceTargetId(item.id)}
                                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-bold text-ink hover:bg-linen"
                                    >
                                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                      {copy.plan.replace}
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`tb-item-remove-${item.tourSlug}`}
                                      onClick={() => removeTourItem(item.id)}
                                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-bold text-accent hover:bg-linen"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      {copy.plan.remove}
                                    </button>
                                  </div>
                                </div>

                                {(outside || fromOtherTown || own.length > 0 || availability ||
                                  (placed && placed.kind !== "in-range")) && (
                                  <div
                                    data-testid={`tb-item-notes-${item.tourSlug}`}
                                    className="mt-2.5 space-y-2 border-t border-ink/10 pt-2.5 text-[14px] leading-snug"
                                  >
                                    {outside && !(placed && placed.kind !== "in-range") && (
                                      <p className="font-semibold text-ink">
                                        {lastDay > endDate
                                          ? fill(
                                              tx(locale, "It ends on {date}, after the last day of your stay. Choose another day or extend your stay.", "Kończy się {date}, po ostatnim dniu Twojego pobytu. Wybierz inny dzień albo przedłuż pobyt."),
                                              { date: formatDateLocalized(lastDay, locale) },
                                            )
                                          : tx(locale, "It starts before the first day of your stay. Choose another day.", "Zaczyna się przed pierwszym dniem pobytu. Wybierz inny dzień.")}
                                      </p>
                                    )}
                                    {placed && placed.kind !== "in-range" && (
                                      <p
                                        data-testid={`tb-item-placement-${item.tourSlug}`}
                                        data-kind={placed.kind}
                                        className="font-semibold text-ink"
                                      >
                                        {fill(placementCopy[placed.kind], {
                                          title: tour.title,
                                          date: formatDateLocalized(placed.date, locale),
                                        })}
                                      </p>
                                    )}
                                    {outside && lastDay > endDate && (
                                      <button
                                        type="button"
                                        data-testid={`tb-item-extend-${item.tourSlug}`}
                                        onClick={() => {
                                          setEndDate(lastDay);
                                          setPlacements((current) => withoutKey(current, item.id));
                                        }}
                                        className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-petrol/30 bg-linen/70 px-3 text-[13px] font-bold text-petrol hover:bg-petrol hover:text-ivory"
                                      >
                                        {fill(tx(locale, "Extend my stay to {date}", "Przedłuż pobyt do {date}"), {
                                          date: formatDateLocalized(lastDay, locale),
                                        })}
                                      </button>
                                    )}
                                    {fromOtherTown && (
                                      <p className="text-slate">
                                        {fill(
                                          tx(locale, "This trip does not leave from {home}. The operator confirms how you reach the meeting point.", "Ta wycieczka nie wyrusza z: {home}. Dojazd do miejsca zbiórki potwierdzi organizator."),
                                          { home: activeCityMeta?.name ?? departureCitySlug },
                                        )}
                                      </p>
                                    )}
                                    {own.map((conflict) => (
                                      <div
                                        key={conflict.id}
                                        data-testid={`tb-item-conflict-${item.tourSlug}`}
                                        className="rounded-xl bg-terracotta/12 p-3"
                                      >
                                        <p className="flex gap-2 font-semibold text-ink">
                                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                                          {conflict.message}
                                        </p>
                                        {conflict.suggestions && conflict.suggestions.some((s) => s.itemId === item.id) && (
                                          <div className="mt-2 flex flex-wrap gap-2">
                                            {conflict.suggestions
                                              .filter((sug) => sug.itemId === item.id)
                                              .slice(0, 2)
                                              .map((sug, sIdx) => (
                                                <button
                                                  key={`${conflict.id}-fix-${sIdx}`}
                                                  type="button"
                                                  data-testid={`tb-item-fix-${item.tourSlug}-${sIdx}`}
                                                  onClick={() => applyConflictSuggestion(sug)}
                                                  className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-petrol/30 bg-paper px-3 text-[13px] font-bold text-petrol hover:bg-petrol hover:text-ivory"
                                                >
                                                  {sug.label}
                                                </button>
                                              ))}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                    {availability && own.length === 0 && (
                                      <div className="rounded-xl bg-terracotta/12 p-3">
                                        <p className="flex gap-2 font-semibold text-ink">
                                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                                          {availability.reason}
                                        </p>
                                        {availability.nextAvailableDate && (
                                          <button
                                            type="button"
                                            data-testid={`tb-item-next-${item.tourSlug}`}
                                            onClick={() => updateItemDate(item.id, availability.nextAvailableDate!)}
                                            className="mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-petrol px-3 text-[13px] font-bold text-ivory hover:bg-petrol-deep"
                                          >
                                            {copy.conflicts.moveToNextDate(
                                              formatDateLocalized(availability.nextAvailableDate, locale),
                                            )}
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </article>
                            );
                          })}

                          {continuing.map(({ item, tour, tourDay, returnTime }) => (
                            <p
                              key={`${item.id}-${tourDay}`}
                              className="mt-2 rounded-xl bg-paper/70 px-3 py-2 text-sm leading-snug"
                            >
                              <span className="font-semibold">
                                {fill(tx(locale, "Day {n} of {of}", "Dzień {n} z {of}"), {
                                  n: tourDay,
                                  of: tour.durationDays,
                                })}
                                :{" "}
                              </span>
                              {tour.title}
                              {tourDay === tour.durationDays && returnTime
                                ? fill(tx(locale, " · back about {time}", " · powrót ok. {time}"), {
                                    time: formatClock(returnTime),
                                  })
                                : ""}
                            </p>
                          ))}

                          {day.attractions.map(({ item, attraction: attr }) => (
                            <article
                              key={item.id}
                              data-testid={`tb-attraction-item-${item.attractionId}`}
                              className="mt-2.5 grid grid-cols-[3.5rem_1fr] items-center gap-3 rounded-[1.25rem] bg-paper p-3 sm:grid-cols-[4.25rem_1fr]"
                            >
                              <div className="relative aspect-square overflow-hidden rounded-xl bg-linen">
                                <Image src={attr.photo.src} alt="" fill sizes="68px" className="object-cover" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-[15px] font-extrabold leading-snug">{attr.name}</h3>
                                <p className="text-[13px] text-slate">
                                  {copy.plan.attractionTag} · {copy.picker.visitMinutes(attr.visitMinutes)}
                                </p>
                                <div className="mt-2 flex items-center gap-2">
                                  <select
                                    aria-label={copy.plan.moveDayLabel}
                                    value={tripDays.includes(item.assignedDate) ? item.assignedDate : ""}
                                    onChange={(e) => {
                                      if (e.target.value) updateAttractionDate(item.id, e.target.value);
                                    }}
                                    className="field h-11 min-w-0 flex-1 text-sm"
                                  >
                                    {tripDays.map((d, dIdx) => (
                                      <option key={d} value={d}>
                                        {copy.plan.dayPrefix} {dIdx + 1} · {formatDateLocalized(d, locale)}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => removeAttractionItem(item.id)}
                                    aria-label={copy.plan.remove}
                                    className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-accent hover:bg-linen"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            </article>
                          ))}

                          {empty && kind !== "outside" && (
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm text-slate">
                                {kind === "free"
                                  ? tx(locale, "Kept free: no trips on this day.", "Wolne: bez wycieczek tego dnia.")
                                  : tx(locale, "Free day: beach, hotel or nothing at all.", "Wolny dzień: plaża, hotel albo nic.")}
                              </p>
                              <button
                                type="button"
                                data-testid={`tb-free-day-${stayIndex + 1}`}
                                aria-pressed={freeDates.includes(day.date)}
                                onClick={() => toggleFreeDate(day.date)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold hover:text-accent"
                              >
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "flex h-4 w-4 items-center justify-center rounded border-2 border-petrol",
                                    freeDates.includes(day.date) && "bg-petrol text-ivory",
                                  )}
                                >
                                  {freeDates.includes(day.date) && <Check className="h-3 w-3" strokeWidth={3} />}
                                </span>
                                {tx(locale, "Keep free", "Zostaw wolny")}
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}

                {/* What it costs: per adult, for the party, and the request beside it */}
                <div
                  data-testid="tb-price-estimate"
                  className={cn(
                    "rounded-[1.5rem] bg-linen p-5 shadow-[0_18px_40px_-28px_rgba(4,42,48,0.55)] sm:p-6",
                    // With the price breakdown the panel is too tall to float over the plan;
                    // the header's "Book my plan" stays in reach.
                    !(perPerson.chosen !== null && (activePackage || planPricing.supplements > 0)) && "lg:sticky lg:bottom-4",
                  )}
                >
                  {totalPlannedCount === 0 ? (
                    <div className="space-y-3">
                      <p className="text-sm text-slate">
                        {tx(locale, "Add an excursion to see the price per person and for your party.", "Dodaj wycieczkę, aby zobaczyć cenę za osobę i za całą grupę.")}
                      </p>
                      <a
                        href="#trip-picker"
                        data-testid="tb-estimate-start"
                        className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
                      >
                        {copy.request.start}
                      </a>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[13px] font-semibold text-slate">
                          {transportPreference === "private" ? copy.setup.tierVip : copy.setup.tierStandard}
                          {" · "}
                          {fill(tx(locale, "{n} trips", "wycieczki: {n}"), { n: items.length })}
                          {attractionItems.length > 0
                            ? fill(tx(locale, ", {n} places", ", miejsca: {n}"), { n: attractionItems.length })
                            : ""}
                        </p>
                        {perPerson.chosen !== null ? (
                          <>
                            <p data-testid="tb-per-person" className="leading-none">
                              <span className="text-[2.2rem] font-extrabold tracking-[-0.05em] tabular-nums">
                                {formatPriceEur(perPerson.chosen, locale)}
                              </span>{" "}
                              <span className="text-sm text-slate">
                                {copy.picker.perPerson}
                                {perPerson.onRequest > 0 ? " +" : ""}
                              </span>
                            </p>
                            <p data-testid="tb-party-total" className="text-[15px]">
                              <strong className="tabular-nums">{formatPriceEur(perPerson.party!, locale)}</strong>{" "}
                              {fill(tx(locale, "for {who}", "razem: {who}"), {
                                who: formatAdultsCount(adults, locale),
                              })}
                            </p>
                          </>
                        ) : (
                          <p className="text-2xl font-extrabold text-petrol">{messages.terminology.priceOnRequest}</p>
                        )}
                        {perPerson.chosen !== null && (activePackage || planPricing.supplements > 0) && (
                          <div data-testid="tb-price-breakdown" className="mt-3 space-y-2 border-t border-ink/15 pt-3">
                            {activePackage && planPricing.package && (
                              <div
                                data-testid="tb-package"
                                data-eligible={planPricing.package.eligible}
                                className="space-y-1"
                              >
                                <p className="flex flex-wrap items-center justify-between gap-x-3 text-[15px] font-bold">
                                  <span>
                                    {packagesCopy.planTitle}: {pickLocalized(activePackage.title, locale)}
                                  </span>
                                  <button
                                    type="button"
                                    data-testid="tb-package-remove"
                                    onClick={() => setPackageSlug(null)}
                                    className="min-h-11 cursor-pointer text-[13px] font-semibold text-slate underline underline-offset-4 hover:text-accent"
                                  >
                                    {packagesCopy.remove}
                                  </button>
                                </p>
                                <p className={cn("text-[13px] font-semibold", planPricing.package.eligible ? "text-olive" : "text-accent")}>
                                  {planPricing.package.eligible
                                    ? `${packagesCopy.eligible} · ${packagesCopy.allIncluded(activePackage.tours.length)}`
                                    : packagesCopy.notEligible}
                                </p>
                                <p data-testid="tb-package-minimum" className="text-[13px] leading-snug text-slate">
                                  {activePackage.minGuests ? packagesCopy.minimum(activePackage.minGuests.value) : packagesCopy.minimumUnset}
                                  {activePackage.minGuests?.status === "proposed" && ` · ${packagesCopy.minimumProposed}`}
                                </p>
                                {planPricing.package.issues.length > 0 && (
                                  <ul data-testid="tb-package-issues" className="space-y-1 text-[13px] leading-snug">
                                    {planPricing.package.issues.map(({ issue, slug: issueSlug }) => {
                                      const issueTour = issueSlug ? tourBySlug.get(issueSlug) : undefined;
                                      const title = issueTour?.title ?? issueSlug ?? "";
                                      return (
                                        <li key={`${issue}-${issueSlug}`} className="flex flex-wrap items-center gap-x-2">
                                          {issue === "mixed-cities" && !packageRunsFromTown
                                            ? packagesCopy.notInTown(activeCityMeta?.name ?? departureCitySlug)
                                            : packagesCopy.issue[issue](
                                                issue === "minimum"
                                                  ? String(activePackage.minGuests?.value ?? "")
                                                  : issue === "mixed-cities"
                                                    ? (activeCityMeta?.name ?? departureCitySlug)
                                                    : title,
                                              )}
                                          {issue === "mixed-cities" && packageRunsFromTown && (
                                            <button
                                              type="button"
                                              data-testid="tb-package-one-town"
                                              onClick={() =>
                                                setItems((current) =>
                                                  current.map((item) =>
                                                    planPricing.package!.tripIds.includes(item.id)
                                                      ? { ...item, departureCitySlug }
                                                      : item,
                                                  ),
                                                )
                                              }
                                              className="min-h-11 cursor-pointer font-bold underline underline-offset-4 hover:text-accent"
                                            >
                                              {packagesCopy.oneTown(activeCityMeta?.name ?? departureCitySlug)}
                                            </button>
                                          )}
                                          {issue === "minimum" && activePackage.minGuests && (
                                            <button
                                              type="button"
                                              data-testid="tb-package-set-minimum"
                                              onClick={() => setAdults(activePackage.minGuests!.value)}
                                              className="min-h-11 cursor-pointer font-bold underline underline-offset-4 hover:text-accent"
                                            >
                                              {packagesCopy.setMinimum(activePackage.minGuests.value)}
                                            </button>
                                          )}
                                          {issue === "missing" && issueTour && (
                                            <button
                                              type="button"
                                              onClick={() => addTourToTrip(issueTour)}
                                              className="min-h-11 cursor-pointer font-bold underline underline-offset-4 hover:text-accent"
                                            >
                                              <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                                              {issueTour.title}
                                            </button>
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            )}
                            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-[14px] tabular-nums">
                              <dt className="text-slate">{packagesCopy.subtotal}</dt>
                              <dd data-testid="tb-breakdown-subtotal" className="text-right">{formatPriceEur(planPricing.subtotal, locale)}</dd>
                              {planPricing.supplements > 0 && (
                                <>
                                  <dt className="text-slate">{packagesCopy.supplements}</dt>
                                  <dd data-testid="tb-breakdown-supplements" className="text-right">+{formatPriceEur(planPricing.supplements, locale)}</dd>
                                </>
                              )}
                              {planPricing.discount > 0 && (
                                <>
                                  <dt className="text-slate">{packagesCopy.discount}</dt>
                                  <dd data-testid="tb-breakdown-discount" className="text-right font-bold text-olive">−{formatPriceEur(planPricing.discount, locale)}</dd>
                                </>
                              )}
                              <dt className="font-bold">{packagesCopy.total}</dt>
                              <dd data-testid="tb-breakdown-total" className="text-right font-bold">{formatPriceEur(planPricing.perPerson, locale)}</dd>
                              <dt className="text-slate">{packagesCopy.party(formatAdultsCount(adults, locale))}</dt>
                              <dd data-testid="tb-breakdown-party" className="text-right">{formatPriceEur(planPricing.party, locale)}</dd>
                            </dl>
                            {activePackage?.status === "proposed" && (
                              <p className="text-[12px] leading-snug text-slate">{packagesCopy.planNote}</p>
                            )}
                          </div>
                        )}
                        {perPerson.onRequest > 0 && perPerson.chosen !== null && (
                          <p className="text-[13px] text-slate">
                            {fill(
                              tx(locale, "+ {n} on request, priced by the operator.", "+ wycieczki na zapytanie: {n}, wycenia je organizator."),
                              { n: perPerson.onRequest },
                            )}
                          </p>
                        )}
                        {childNote && (
                          <p data-testid="tb-child-note" className="text-[13px] text-slate">{childNote}</p>
                        )}
                        {perPerson.standard !== null && perPerson.vip !== null && perPerson.vip > perPerson.standard && (
                          <p className="text-[13px] tabular-nums text-slate">
                            {transportPreference === "private"
                              ? `${copy.setup.tierStandard}: ${formatPriceEur(perPerson.standard, locale)}`
                              : `${copy.setup.tierVip}: ${formatPriceEur(perPerson.vip, locale)}`}
                            {" "}{copy.picker.perPerson}
                            {perPerson.comparedAll ? "" : tx(locale, " (trips offering both)", " (wycieczki z obiema opcjami)")}
                          </p>
                        )}
                      </div>
                      <div ref={estimateActionRef} className="space-y-2 sm:w-60">
                        {hasBlockingIssues && !submittedQuote && (
                          <p className="flex gap-2 text-[13px] leading-snug">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            {tx(locale, "Some trips need another day; see the notes in the plan.", "Część wycieczek wymaga zmiany dnia; zobacz uwagi w planie.")}
                          </p>
                        )}
                        <Button
                          type="button"
                          variant="primary"
                          size="lg"
                          data-testid="tb-estimate-request"
                          onClick={openRequest}
                          className="w-full"
                        >
                          {requestLabel}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <p className="text-center text-[12px] leading-snug text-slate">
                          {submittedQuote
                            ? `${copy.quote.confirmationRef}: ${submittedQuote.reference}`
                            : copy.request.reassure}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* The day sheet: printed only. On screen the plan above is the itinerary. */}
          <div className="hidden print:block">
          <VisualTripReview
            locale={locale}
            days={visualDays}
            onSwapDays={swapDays}
            freeDates={freeDates}
            onToggleFree={toggleFreeDate}
            stay={{ start: startDate, end: endDate }}
          />
          </div>
          {homeTown && <PlanMap days={visualDays} home={homeTown} />}
          {totalPlannedCount > 0 && (
            <div className="page-shell">
              <PlanShare
                plan={plan}
                tours={tours}
                placeNames={placeNames}
                pickupName={
                  cityPickups.find((p) => p.id === selectedPickupId)?.name
                }
                packageDiscount={planPricing.discount}
                onOpen={openPlan}
              />
            </div>
          )}

          <BottomSheet
            isOpen={isRequestOpen}
            onClose={closeRequest}
            title={submittedQuote ? copy.quote.confirmationBadge : requestLabel}
            description={submittedQuote ? undefined : copy.request.intro}
            closeLabel={messages.common.close}
            size="xl"
            dataTestId="tb-request-sheet"
          >
            <div
              className={cn(
                "grid grid-cols-1 gap-5 pb-4 lg:items-start",
                !submittedQuote && "lg:grid-cols-[0.8fr_1.4fr]",
              )}
            >
              {!submittedQuote && (
                <aside
                  data-testid="tb-request-recap"
                  className="min-w-0 space-y-3 rounded-[1.5rem] bg-petrol p-5 text-ivory on-dark"
                >
                  <div className="flex items-baseline justify-between gap-3 lg:block">
                    <p className="text-sm text-aqua">{copy.quote.summaryTitle}</p>
                    <p className="text-right text-2xl font-extrabold leading-none tracking-[-0.04em] tabular-nums lg:mt-2 lg:text-left lg:text-[2.2rem]">
                      {totalText}
                    </p>
                  </div>
                  {partyText && <p data-testid="tb-recap-party" className="text-sm tabular-nums">{partyText}</p>}
                  {childNote && <p className="text-[13px] leading-snug text-aqua">{childNote}</p>}
                  {activePackage && <div className="border-t border-ivory/20 pt-3">{packageRecap(true)}</div>}
                  <p className="text-sm leading-snug">
                    {formatDateLocalized(startDate, locale)} –{" "}
                    {formatDateLocalized(endDate, locale)}
                    <br />
                    {formatAdultsCount(adults, locale)}
                    {children > 0
                      ? `, ${formatChildrenCount(children, locale)}`
                      : ""}
                    {infants > 0 ? `, ${formatInfantsCount(infants, locale)}` : ""}
                    {" · "}
                    {activeCityMeta?.name}
                    {" · "}
                    {transportPreference === "private"
                      ? copy.setup.tierVip
                      : copy.setup.tierStandard}
                  </p>
                  <details
                    open={
                      typeof window !== "undefined" && window.innerWidth >= 1024
                    }
                    className="border-t border-ivory/20 pt-3"
                  >
                    <summary className="min-h-11 cursor-pointer content-center font-bold">
                      {copy.mobileBar.plannedLabel(
                        items.length,
                        attractionItems.length,
                      )}
                    </summary>
                    <ul className="space-y-2 pb-1 text-sm">
                      {itemPriceRows.map((row) => (
                        <li key={row.id} className="flex justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block text-[13px] text-aqua">
                              {formatDateLocalized(row.date, locale)}
                            </span>
                            {row.tourTitle}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {row.amount === null || row.perPersonUnit === null
                              ? messages.tourCard.onRequest
                              : `${formatPriceEur(row.perPersonUnit, locale)} ${copy.picker.perPerson}`}
                          </span>
                        </li>
                      ))}
                      {attractionItems.map((item) => (
                        <li key={item.id}>
                          <span className="block text-[13px] text-aqua">
                            {formatDateLocalized(item.assignedDate, locale)}
                          </span>
                          {placeNames[item.attractionId]}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {hasBlockingIssues && (
                    <p className="text-sm leading-snug">{copy.request.clash}</p>
                  )}
                </aside>
              )}
              <div className="min-w-0">{isRequestOpen && requestPanel}</div>
            </div>
          </BottomSheet>

          {/* Replace Excursion Modal */}
          <Modal
            isOpen={replaceTargetId !== null}
            onClose={() => setReplaceTargetId(null)}
            title={
              replacingTour
                ? copy.picker.replacingLabel(replacingTour.title)
                : copy.plan.replace
            }
          >
            <div className="max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
              {tours.map((tour) => (
                <button
                  key={tour.slug}
                  type="button"
                  onClick={() =>
                    replaceTargetId && replaceTourItem(replaceTargetId, tour)
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3 text-left transition-colors hover:bg-linen cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {tour.title}
                    </p>
                    <p className="text-xs text-slate">
                      {tour.durationLabel} · {tour.destinationRegion}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-petrol">
                    {copy.plan.replace}
                  </span>
                </button>
              ))}
            </div>
          </Modal>

          {/* Mobile Sticky Bottom Summary Bar */}
          {totalPlannedCount > 0 && !isRequestInView && (
            <div
              data-action-bar
              data-testid="tb-mobile-sticky-bar"
              className="no-print fixed inset-x-3 bottom-[calc(var(--bar-bottom)+max(0.5rem,var(--bar-safe)))] z-30 rounded-[1.25rem] bg-paper px-3.5 py-2.5 shadow-[0_12px_34px_-12px_rgba(4,42,48,0.45)] ring-1 ring-sand lg:hidden"
            >
              <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
                <div className="min-w-0">
                  {perPerson.chosen !== null ? (
                    <>
                      <p className="truncate leading-tight tabular-nums text-ink">
                        <span className="text-lg font-extrabold">{formatPriceEur(perPerson.chosen, locale)}</span>{" "}
                        <span className="text-[13px] text-slate">{copy.picker.perPerson}</span>
                      </p>
                      <p className="truncate text-xs font-semibold tabular-nums text-slate">
                        {fill(tx(locale, "{total} in all", "{total} razem"), {
                          total: formatPriceEur(perPerson.party!, locale),
                        })}
                        {" · "}
                        {copy.mobileBar.plannedLabel(items.length, attractionItems.length)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="truncate text-xs font-semibold text-slate">
                        {copy.mobileBar.plannedLabel(items.length, attractionItems.length)}
                      </p>
                      <p className="truncate text-lg font-extrabold leading-tight text-petrol">
                        {messages.terminology.priceOnRequest}
                      </p>
                    </>
                  )}
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  data-testid="tb-mobile-sticky-submit"
                  onClick={openRequest}
                  className="shrink-0"
                >
                  {requestLabel}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
