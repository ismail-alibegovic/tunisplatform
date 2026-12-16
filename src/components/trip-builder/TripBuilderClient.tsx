"use client";

import { getSiteCopy } from "@/lib/i18n/site";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Minus,
  Plus,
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
import { DayLine } from "@/components/ui/DayLine";
import { EmptyState } from "@/components/ui/EmptyState";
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
  formatPriceEur,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import {
  calculateBookingPrice,
  calculateTripSummaryTotal,
  type TripPricedItemInput,
} from "@/lib/pricing";
import { addToPlan, nextOpenDate, placeNewTrip, spanOf, type Placement } from "@/lib/planEdit";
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
import {
  CustomTripRequestSchema,
  type CustomTripRequest,
  type DepartureCity,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type PickupLocation,
  type Tour,
} from "@/types/domain";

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
  isPl,
}: {
  total: number;
  shown: boolean;
  onShow: () => void;
  isPl: boolean;
}) {
  if (shown || total <= PICKER_PAGE) return null;
  return (
    <button
      type="button"
      data-testid="tb-picker-show-all"
      onClick={onShow}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/20 px-5 text-[15px] font-bold hover:border-petrol"
    >
      {isPl ? `Pokaż wszystkie (${total})` : `Show all ${total}`}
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

  const localizedSuggestions = conflict.suggestions?.map((sug) => {
    const targetItem = plannedById.get(sug.itemId);
    if (sug.type === "reschedule-date" && sug.date) {
      return {
        ...sug,
        label: `Przenieś „${targetItem?.tourTitle ?? ""}” na ${formatDateLocalized(sug.date, "pl")}`,
      };
    }
    if (sug.type === "switch-departure-city" && sug.citySlug) {
      const cityName =
        getDepartureHubMeta(sug.citySlug, "pl")?.name ?? sug.citySlug;
      return {
        ...sug,
        label: `Zmień wyjazd na: ${cityName}`,
      };
    }
    if (sug.type === "alternative-tour" && sug.tourSlug) {
      const altTour = tourBySlug.get(sug.tourSlug);
      return {
        ...sug,
        label: `Wypróbuj „${altTour?.title ?? sug.tourSlug}” (${targetItem ? formatDateLocalized(targetItem.date, "pl") : ""})`,
      };
    }
    return sug;
  });

  let message = conflict.message;
  const dateStr = conflict.affectedDates[0]
    ? formatDateLocalized(conflict.affectedDates[0], "pl")
    : "";

  switch (conflict.code) {
    case "CITY_NOT_SUPPORTED":
      if (firstItem) {
        const cityName =
          getDepartureHubMeta(firstItem.departureCitySlug, "pl")?.name ??
          firstItem.departureCitySlug;
        message = `„${firstItem.tourTitle}” nie wyrusza z miasta ${cityName}.`;
      }
      break;
    case "OUT_OF_SEASON":
      if (firstItem) {
        message = `„${firstItem.tourTitle}” nie kursuje w tym sezonie w dniu ${dateStr}.`;
      }
      break;
    case "BLACKOUT_DATE":
      if (firstItem) {
        message = `„${firstItem.tourTitle}” nie ma zaplanowanego wyjazdu w dniu ${dateStr} (wyjątek w kalendarzu).`;
      }
      break;
    case "DAY_OF_WEEK_UNAVAILABLE":
      if (firstItem) {
        message = `„${firstItem.tourTitle}” nie kursuje w wybrany dzień tygodnia (${dateStr}).`;
      }
      break;
    case "DUPLICATE_TOUR_SAME_DAY":
      if (firstItem) {
        message = `Wycieczka „${firstItem.tourTitle}” została zaplanowana dwukrotnie na dzień ${dateStr}.`;
      }
      break;
    case "MULTI_DAY_OVERLAP":
      if (firstItem && secondItem) {
        const multi = firstItem.durationDays > 1 ? firstItem : secondItem;
        const other = firstItem.durationDays > 1 ? secondItem : firstItem;
        const overlapFormatted = conflict.affectedDates
          .map((d) => formatDateLocalized(d, "pl"))
          .join(", ");
        message = `„${multi.tourTitle}” (program ${multi.durationDays}-dniowy) zajmuje ${multi.durationDays === 2 ? "zarówno Dzień 1, jak i Dzień 2" : `dni 1–${multi.durationDays}`}, nakładając się na „${other.tourTitle}” (${overlapFormatted}).`;
      }
      break;
    case "INCOMPATIBLE_DEPARTURE_CITY":
      if (firstItem && secondItem) {
        const cityA =
          getDepartureHubMeta(firstItem.departureCitySlug, "pl")?.name ??
          firstItem.departureCitySlug;
        const cityB =
          getDepartureHubMeta(secondItem.departureCitySlug, "pl")?.name ??
          secondItem.departureCitySlug;
        message =
          conflict.severity === "error"
            ? `Nie można wyruszyć jednocześnie z miasta ${cityA} i ${cityB} tego samego dnia (${dateStr}).`
            : `Wybrane miasta wyjazdu obejmują dwa różne regiony (${cityA} i ${cityB}) — potwierdź lokalizację swojego hotelu.`;
      }
      break;
    case "SAME_DAY_OVERLAP":
      if (firstItem && secondItem) {
        message = `Godziny wycieczek „${firstItem.tourTitle}” oraz „${secondItem.tourTitle}” w dniu ${dateStr} nakładają się na siebie lub mają zbyt krótką przerwę.`;
      }
      break;
    case "TIGHT_TRANSFER_WINDOW":
      if (firstItem && secondItem) {
        message = `„${firstItem.tourTitle}” wraca późnym wieczorem (${firstItem.returnTime ?? ""}), co zostawia mało czasu przed porannym wyjazdem „${secondItem.tourTitle}” (${secondItem.departureTime ?? ""}) następnego dnia.`;
      }
      break;
  }

  return {
    ...conflict,
    message,
    suggestions: localizedSuggestions,
  };
}

export function TripBuilderClient({
  tours,
  attractions,
  collections,
  departureCities,
  pickupLocations,
}: TripBuilderClientProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const placementCopy: Record<Placement["kind"], string> = isPl
    ? {
        "in-range": "Dodano „{title}” na {date}: pierwszy wolny dzień pobytu, w którym się odbywa.",
        "after-range":
          "„{title}” nie odbywa się w żaden wolny dzień pobytu. Ustawiono {date}, po ostatnim dniu: zmień dzień albo przedłuż pobyt.",
        "no-departure":
          "Nie znaleźliśmy wyjazdu „{title}” w wolny dzień. Ustawiono {date}; zmień dzień przy tej wycieczce.",
      }
    : {
        "in-range": "{title} added on {date}, the first free day of your stay when it runs.",
        "after-range":
          "{title} does not run on a free day of your stay. It is set for {date}, after your last day: change the day or extend your stay.",
        "no-departure":
          "We found no departure of {title} on a free day. It is set for {date}; change the day beside it.",
      };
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
  const [showOptionalSetup, setShowOptionalSetup] = useState(false);

  const referenceDate = useMemo(() => new Date(), []);

  const collectionRecommendedCity = useMemo(() => {
    if (!urlCollectionParam) return null;
    return (
      collections.find((c) => c.slug === urlCollectionParam)?.recommendedHub ??
      null
    );
  }, [urlCollectionParam, collections]);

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
  const [freeDates, setFreeDates] = useState<string[]>(shared?.freeDates ?? []);
  const [interests, setInterests] = useState<ExperienceCategorySlug[]>([]);
  const [transportPreference, setTransportPreference] = useState<
    "shared" | "private"
  >(() => (searchParams.get("format") === "vip" ? "private" : "shared"));
  const [selectedPickupId, setSelectedPickupId] = useState<string>("");
  const [hotelName, setHotelName] = useState<string>("");
  const [specialRequests, setSpecialRequests] = useState<string>("");

  const toLineItems = (plan: TripPlan): BuilderLineItem[] =>
    plan.trips
      .filter((trip) => tourBySlug.has(trip.slug))
      .map((trip, i) => ({
        id: `trip-item-${i}-${trip.slug}`,
        tourSlug: trip.slug,
        assignedDate: trip.date,
        departureCitySlug: trip.city,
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

    if (urlToursParam) {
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
    return initialSlugs.map((entry, idx) => {
      const tour = tourBySlug.get(entry.slug)!;
      const hinted =
        addDaysToIsoDate(baseDate, Math.max(0, (entry.dayHint ?? 1) - 1)) ??
        baseDate;
      const assignedDate = nextOpenDate(
        tour,
        initialCity,
        hinted,
        taken,
      );
      taken.push(...spanOf(assignedDate, tour.durationDays));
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
      applyPlan(
        addToPlan(
          tripDraft,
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
  const [quoteVersion, setQuoteVersion] = useState(0);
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

  const savedQuotes = useMemo(() => {
    void quoteVersion;
    if (!isHydrated) return [];
    return quoteService.listQuotes();
  }, [isHydrated, quoteVersion]);

  const tripDays = useMemo(
    () => getDaysBetween(startDate, endDate),
    [startDate, endDate],
  );

  const resolvedTargetAttractionDate =
    targetAttractionDate && tripDays.includes(targetAttractionDate)
      ? targetAttractionDate
      : (tripDays[0] ?? startDate);

  const cityPickups = useMemo(
    () => pickupLocations.filter((loc) => loc.citySlug === departureCitySlug),
    [pickupLocations, departureCitySlug],
  );

  const activeCityMeta =
    hubs.find((h) => h.slug === departureCitySlug) ?? hubs[0];

  const handleCityChange = (nextCity: DepartureHubSlug) => {
    setCityOverride(nextCity);
    setPreferredDepartureCity(nextCity);
    setSelectedPickupId("");
    setStay({ pickupId: "", hotel: hotelName });
  };

  const toggleFreeDate = (date: string) =>
    setFreeDates((current) =>
      current.includes(date)
        ? current.filter((d) => d !== date)
        : [...current, date].sort(),
    );

  const syncAllItemsToTripCity = () => {
    setItems((current) =>
      current.map((item) => ({
        ...item,
        departureCitySlug,
      })),
    );
  };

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
    const placed = placeNewTrip(
      tour,
      departureCitySlug,
      { start: startDate, end: endDate },
      [...freeDates, ...taken],
      referenceDate,
    );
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

  const moveTourItem = (index: number, direction: -1 | 1) => {
    setItems((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const copyList = [...current];
      const [moved] = copyList.splice(index, 1);
      copyList.splice(targetIndex, 0, moved);
      return copyList;
    });
  };

  const moveAttractionItem = (index: number, direction: -1 | 1) => {
    setAttractionItems((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const copyList = [...current];
      const [moved] = copyList.splice(index, 1);
      copyList.splice(targetIndex, 0, moved);
      return copyList;
    });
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
    cityMismatches,
    tripTotal,
    itemPriceRows,
    tierComparison,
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
            (isPl
              ? "Brak dostępności w wybranym terminie."
              : "Unavailable on selected date."),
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
    }).map((c) => localizeTripConflict(c, locale, plannedById, tourBySlug));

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
    isPl,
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
      })),
      places: attractionItems.map((item) => ({
        id: item.attractionId,
        date: item.assignedDate,
      })),
      freeDates,
    }),
    [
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
      if (["plan", "tours", "collection", "place"].some((k) => url.searchParams.has(k))) {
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

  // The picker shows a short list; "Show all" opens the whole of it for the
  // current search, and a new search starts short again.
  const pickerListKey = [pickerMode, catalogSearch, catalogCategory, attractionSearch, attractionRegion].join("|");
  const [wholeListFor, setWholeListFor] = useState<string | null>(null);
  const showWholeList = wholeListFor === pickerListKey;

  const planColumnRef = useRef<HTMLDivElement | null>(null);
  const [planFits, setPlanFits] = useState(true);
  useEffect(() => {
    const column = planColumnRef.current;
    if (!column) return;
    const measure = () =>
      // 6rem of header above, a little air below.
      setPlanFits(column.getBoundingClientRect().height <= window.innerHeight - 120);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(column);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [activeTab]);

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

    const combinedNotes = [
      specialRequests.trim(),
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
      budgetBand: resolveBudgetBand(tripTotal.pricedSubtotal ?? 450, adults),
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
  const asksForQuote = !tripTotal.isCompleteTotal || hasBlockingIssues;
  const requestLabel = submittedQuote
    ? copy.request.view
    : asksForQuote
      ? copy.request.quote
      : copy.request.book;
  const totalText =
    tripTotal.pricedSubtotal === null
      ? messages.terminology.priceOnRequest
      : `${formatPriceEur(tripTotal.pricedSubtotal, locale)}${
          tripTotal.hasOnRequestItems ? " +" : ""
        }`;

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
            {tripTotal.pricedSubtotal !== null
              ? formatPriceEur(tripTotal.pricedSubtotal, locale)
              : messages.terminology.priceOnRequest}
          </dd>
        </div>
      </dl>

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
                href="#trip-visual-review"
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
                        isPl ? "Zmniejsz liczbę dorosłych" : "Decrease adults"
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
                        isPl ? "Zwiększ liczbę dorosłych" : "Increase adults"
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
                      {isPl ? "3–12 lat · −50%" : "3–12 · half price"}
                    </span>
                  </span>
                                    <div className="-ml-2.5 flex items-center">
                    <button
                      type="button"
                      data-testid="tb-children-decrement"
                      onClick={() => setChildren((c) => Math.max(0, c - 1))}
                      disabled={children <= 0}
                      aria-label={
                        isPl ? "Zmniejsz liczbę dzieci" : "Decrease children"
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
                        isPl ? "Zwiększ liczbę dzieci" : "Increase children"
                      }
                      className={ROUND_BTN}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Infants: free on some Standard excursions, half price on the rest */}
                <div className="min-w-0">
                  <span className={LABEL} title={isPl ? "Bezpłatnie na wycieczkach, które to przewidują; na pozostałych i w VIP stawka dziecięca. Do potwierdzenia przez organizatora." : "Free on excursions that allow it; the child rate on the others and on VIP. To be confirmed by the operator."}>
                    {isPl ? "Dzieci do 3 lat" : "Under 3"}{" "}
                    <span className="whitespace-nowrap text-xs">
                      {isPl ? "często bezpłatnie" : "often free"}
                    </span>
                  </span>
                  <div className="-ml-2.5 flex items-center">
                    <button
                      type="button"
                      data-testid="tb-infants-decrement"
                      onClick={() => setInfants((c) => Math.max(0, c - 1))}
                      disabled={infants <= 0}
                      aria-label={isPl ? "Zmniejsz liczbę dzieci do 3 lat" : "Fewer children under 3"}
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
                      aria-label={isPl ? "Więcej dzieci do 3 lat" : "More children under 3"}
                      className={ROUND_BTN}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Standard or VIP, then where the hotel is */}
              <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr]">
                <div
                  role="group"
                  aria-label={copy.setup.tierLabel}
                  className="grid grid-cols-2 gap-1 rounded-[1.25rem] bg-paper p-1 md:col-span-2 xl:col-span-1"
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

                  <div className="min-w-0 rounded-[1.25rem] bg-paper px-4 pb-1 pt-2.5">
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
                      className="field field-bare"
                    >
                      <option value="">{copy.setup.pickupZoneDefault}</option>
                      {cityPickups.map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          {zone.name} ({zone.pickupWindow})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-0 rounded-[1.25rem] bg-paper px-4 pb-1 pt-2.5">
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
                      className="field field-bare"
                    />
                  </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6 px-2 pt-2.5">
                <p className="max-w-3xl text-[13px] leading-snug text-slate">
                  {discover.stay.note} {discover.plan.hotelNote}
                </p>
                <button
                  type="button"
                  aria-expanded={showOptionalSetup}
                  onClick={() => setShowOptionalSetup((v) => !v)}
                  className="min-h-11 cursor-pointer text-sm font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
                >
                  {showOptionalSetup
                    ? copy.setup.hideOptional
                    : copy.setup.showOptional}
                </button>
              </div>
                  {showOptionalSetup && (
                  <div className="px-2 pb-2">
                    <span className={LABEL}>
                      {copy.setup.interestsLabel}
                    </span>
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
                  )}
            </div>
          </section>

          {/* Schedule Conflicts, Availability & Overload Advisories */}
          {(conflicts.length > 0 ||
            availabilityWarnings.length > 0 ||
            overloadWarnings.length > 0 ||
            planNotes.length > 0 ||
            cityMismatches.length > 0) && (
            <section className="page-shell pt-6 space-y-3">
              {/* Blocking / Advisory Trip Conflicts */}
              {(conflicts.length > 0 || availabilityWarnings.length > 0) && (
                <div
                  id="trip-conflicts"
                  data-testid="trip-conflicts-banner"
                  role="alert"
                  className={cn(
                    "space-y-3 rounded-[1.5rem] p-4 sm:p-5",
                    hasBlockingIssues
                      ? "bg-terracotta/15"
                      : "bg-aqua/40",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {hasBlockingIssues ? (
                        <AlertOctagon className="h-5 w-5 shrink-0 text-accent" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-petrol" />
                      )}
                      <h3 className="text-lg">
                        {hasBlockingIssues
                          ? copy.conflicts.blockingTitle
                          : copy.conflicts.advisoryTitle}
                      </h3>
                    </div>
                    <Badge tone={hasBlockingIssues ? "terracotta" : "petrol"}>
                      {conflicts.length + availabilityWarnings.length}
                    </Badge>
                  </div>

                  <ul className="space-y-3">
                    {conflicts.map((conflict) => (
                      <li
                        key={conflict.id}
                        className="rounded-2xl bg-paper p-4 space-y-2.5"
                      >
                        <p className="text-sm font-semibold text-ink">
                          {conflict.message}
                        </p>
                        {conflict.suggestions &&
                          conflict.suggestions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-slate">
                                {copy.conflicts.quickFixes}:
                              </span>
                              {conflict.suggestions.map((sug, sIdx) => (
                                <button
                                  key={`${conflict.id}-sug-${sIdx}`}
                                  type="button"
                                  data-testid={`tb-fix-${conflict.code.toLowerCase()}-${sIdx}`}
                                  onClick={() => applyConflictSuggestion(sug)}
                                  className="inline-flex min-h-11 items-center rounded-full border border-petrol/30 bg-linen/70 px-3 py-1 text-xs font-bold text-petrol transition-colors hover:bg-petrol hover:text-ivory cursor-pointer"
                                >
                                  {sug.label}
                                </button>
                              ))}
                            </div>
                          )}
                      </li>
                    ))}

                    {availabilityWarnings.map((warn) => (
                      <li
                        key={`avail-${warn.itemId}`}
                        className="rounded-2xl bg-paper p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink">
                            {warn.tourTitle} ({formatDateLocalized(warn.date, locale)})
                          </p>
                          <p className="text-xs text-slate">{warn.reason}</p>
                        </div>
                        {warn.nextAvailableDate && (
                          <button
                            type="button"
                            onClick={() =>
                              updateItemDate(warn.itemId, warn.nextAvailableDate!)
                            }
                            className="inline-flex min-h-11 items-center rounded-full border border-petrol bg-petrol px-3.5 py-1 text-xs font-bold text-ivory hover:bg-petrol-deep cursor-pointer"
                          >
                            {copy.conflicts.moveToNextDate(
                              formatDateLocalized(
                                warn.nextAvailableDate,
                                locale,
                              ),
                            )}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {planNotes.length > 0 && (
                <ul
                  data-testid="tb-plan-notes"
                  role="status"
                  className="space-y-1.5 rounded-[1.5rem] bg-sand/45 p-5 font-medium"
                >
                  {planNotes.map((note) => (
                    <li key={note} className="flex gap-2.5">
                      <AlertTriangle
                        className="mt-1 h-4 w-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      {note}
                    </li>
                  ))}
                </ul>
              )}

              {/* Day Overload Warnings */}
              {overloadWarnings.length > 0 && (
                <div
                  data-testid="tb-overload-warning"
                  className="rounded-[1.5rem] bg-sand/45 p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-accent">
                    <Clock className="h-4 w-4 shrink-0" />
                    <h3 className="text-lg">
                      {copy.overload.title}
                    </h3>
                  </div>
                  <ul className="space-y-2.5">
                    {overloadWarnings.map((warn) => (
                      <li
                        key={`overload-${warn.date}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3 text-sm"
                      >
                        <span className="font-medium text-ink">
                          {copy.overload.dayOverloaded(
                            `${copy.plan.dayPrefix} ${warn.dayNumber} (${formatDateLocalized(warn.date, locale)})`,
                            String(warn.plannedHours),
                            warn.stopCount,
                          )}
                        </span>
                        {warn.suggestedFreeDate && warn.lastMoveableTarget && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                warn.lastMoveableTarget?.kind === "attraction"
                              ) {
                                updateAttractionDate(
                                  warn.lastMoveableTarget.id,
                                  warn.suggestedFreeDate!,
                                );
                              } else if (warn.lastMoveableTarget) {
                                updateItemDate(
                                  warn.lastMoveableTarget.id,
                                  warn.suggestedFreeDate!,
                                );
                              }
                            }}
                            className="inline-flex min-h-11 items-center rounded-full border border-petrol/35 bg-linen px-3.5 py-1 text-xs font-bold text-petrol hover:bg-petrol hover:text-ivory cursor-pointer"
                          >
                            {copy.overload.moveToFreeDay(
                              formatDateLocalized(
                                warn.suggestedFreeDate,
                                locale,
                              ),
                            )}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* City Mismatch Notice */}
              {cityMismatches.length > 0 && activeCityMeta && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand bg-linen/70 px-5 py-3.5 text-sm">
                  <span className="font-medium text-ink">
                    {copy.plan.syncCityBanner(
                      cityMismatches.length,
                      activeCityMeta.name,
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={syncAllItemsToTripCity}
                  >
                    {copy.plan.syncCityBtn(activeCityMeta.name)}
                  </Button>
                </div>
              )}
            </section>
          )}

          {/* Chapter 2: Two-Column Editorial Workspace */}
          <section id="trip-picker" className="page-shell py-10 sm:py-14">
            <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.1fr_1fr] lg:items-start">
              {/* LEFT COLUMN: Excursions & Attractions Picker */}
              <div className="min-w-0 space-y-6">
                <div>
                  <h2 className="text-[clamp(1.9rem,3.2vw,2.75rem)] leading-none">
                    <SplitTitle parts={copy.picker.title} />
                  </h2>
                </div>

                {/* Picker Mode Switcher: Excursions vs Attractions */}
                <div className="flex flex-wrap items-center justify-between gap-3">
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
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                      <input
                        type="search"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder={copy.picker.searchExcursionsPlaceholder}
                        className="field rounded-full pl-10"
                      />
                    </div>
                    <div className="rail-bleed flex gap-1.5 overflow-x-auto sm:flex-wrap">
                      <button
                        type="button"
                        onClick={() => setCatalogCategory("all")}
                        className={cn(
                          "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors",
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
                            "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors",
                            catalogCategory === cat.slug
                              ? "border-petrol bg-petrol text-ivory"
                              : "border-ink/15 text-ink hover:border-ink/40",
                          )}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>

                    {/* Excursions list: the first few, then all on request (no scroll box inside the page) */}
                    <div className="relative divide-y divide-ink/10 rounded-[1.5rem] bg-paper px-3 sm:px-4">
                      {filteredTours.length === 0 ? (
                        <p className="p-6 text-slate">
                          {copy.picker.noMatches}
                        </p>
                      ) : (
                        filteredTours.slice(0, showWholeList ? undefined : PICKER_PAGE).map((tour) => {
                          const cover = tour.images[0];
                          const stdUnit = getTierUnitPrice(
                            tour,
                            departureCitySlug,
                            "group",
                          );
                          const vipUnit = getTierUnitPrice(
                            tour,
                            departureCitySlug,
                            "private",
                          );
                          const activeUnit =
                            transportPreference === "private"
                              ? (vipUnit ?? stdUnit)
                              : (stdUnit ?? vipUnit);
                          const countInPlan = plannedTourCounts.get(tour.slug) ?? 0;
                          const supportsCity =
                            tour.departureCitySlugs.includes(departureCitySlug);

                          return (
                            <article
                              key={tour.slug}
                              className="grid grid-cols-[clamp(3.5rem,20vw,5.25rem)_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[7rem_1fr_auto] sm:gap-4"
                            >
                              {cover ? (
                                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-linen sm:aspect-[5/4]">
                                  <Image
                                    src={cover.src}
                                    alt={cover.alt}
                                    fill
                                    sizes="112px"
                                    className="object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-linen text-petrol sm:aspect-[5/4]">
                                  <Compass className="h-5 w-5" />
                                </div>
                              )}

                              <div className="min-w-0 space-y-1">
                                <div className="text-[13px] leading-snug text-slate max-sm:line-clamp-1">
                                  <span>{tour.durationLabel}</span>
                                  <span> · </span>
                                  <span>{tour.destinationRegion}</span>
                                  {!supportsCity && (
                                    <span className="text-accent">
                                      ·{" "}
                                      {
                                        getDepartureHubMeta(
                                          tour.primaryDepartureCity,
                                          locale,
                                        )?.name
                                      }
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-base font-extrabold leading-snug tracking-[-0.02em] text-ink">
                                  <LocaleLink
                                    href={`/tours/${tour.slug}`}
                                    className="hover:text-petrol"
                                  >
                                    {tour.title}
                                  </LocaleLink>
                                </h3>
                                <div className="flex flex-wrap items-baseline gap-x-3 pt-0.5 text-[13px]">
                                  {activeUnit !== null ? (
                                    <span className="text-base font-extrabold tabular-nums text-ink">
                                      {formatPriceEur(activeUnit, locale)}{" "}
                                      <span className="text-[13px] font-normal text-slate">
                                        {copy.picker.perPerson}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="font-bold text-petrol">
                                      {messages.tourCard.onRequest}
                                    </span>
                                  )}
                                  {stdUnit !== null &&
                                    vipUnit !== null &&
                                    vipUnit > stdUnit && (
                                      <span className="tabular-nums text-slate max-sm:hidden">
                                        {copy.picker.standardLabel}{" "}
                                        {formatPriceEur(stdUnit, locale)} ·{" "}
                                        {copy.picker.vipLabel}{" "}
                                        {formatPriceEur(vipUnit, locale)}
                                      </span>
                                    )}
                                </div>
                              </div>

                              <div className="flex flex-col items-center gap-1">
                                <button
                                  type="button"
                                  data-testid={`tb-add-${tour.slug}`}
                                  aria-label={`${copy.picker.addExcursion}: ${tour.title}`}
                                  title={copy.picker.addExcursion}
                                  onClick={() => addTourToTrip(tour)}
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
                      total={filteredTours.length}
                      shown={showWholeList}
                      onShow={() => setWholeListFor(pickerListKey)}
                      isPl={isPl}
                    />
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
                      isPl={isPl}
                    />
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: Planned Sequence + Simulated Quote Estimate.
                  It stays in view while it fits the screen; a longer plan
                  scrolls with the page, so nothing in it is ever cut off. */}
              <div
                ref={planColumnRef}
                data-testid="tb-plan-column"
                data-sticky={planFits ? "true" : "false"}
                className={cn("min-w-0 space-y-6", planFits && "lg:sticky lg:top-24")}
              >
                <div>
                  <h2 className="text-[clamp(1.9rem,3.2vw,2.75rem)] leading-none">
                    <SplitTitle parts={copy.plan.title} />
                  </h2>
                  <p role="status" aria-live="polite" className="sr-only">
                    {placementAnnouncement}
                  </p>
                </div>

                {/* Planned Items List */}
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
                        <h3 className="mb-2 text-lg font-extrabold">
                          {discover.plan.savedPlans}
                        </h3>
                        <SavedPlans onOpen={openPlan} />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, idx) => {
                      const tour = tourBySlug.get(item.tourSlug);
                      if (!tour) return null;
                      const { option } = findMatchingVariant(
                        tour,
                        item.departureCitySlug,
                        transportPreference,
                      );
                      const priceRow = itemPriceRows.find(
                        (r) => r.id === item.id,
                      );

                      return (
                        <article
                          key={item.id}
                          data-testid={`tb-item-${item.tourSlug}`}
                          className="rounded-[1.5rem] bg-paper p-3 sm:p-4"
                        >
                          <div className="grid grid-cols-[5.25rem_1fr] gap-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                            <div className="relative aspect-square overflow-hidden rounded-xl bg-linen sm:aspect-[5/4]">
                              {tour.images[0] && (
                                <Image
                                  src={tour.images[0].src}
                                  alt=""
                                  fill
                                  sizes="112px"
                                  className="object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-baseline justify-between gap-3">
                                <p className="text-[13px] text-slate">
                                  <span className="sr-only">
                                    {copy.plan.excursionTag},{" "}
                                  </span>
                                  {tour.durationLabel}
                                </p>
                                <span className="shrink-0 text-lg font-extrabold leading-none tabular-nums tracking-[-0.03em]">
                                  {priceRow &&
                                  !priceRow.isOnRequest &&
                                  priceRow.amount !== null
                                    ? formatPriceEur(priceRow.amount, locale)
                                    : messages.tourCard.onRequest}
                                </span>
                              </div>
                              <h3 className="mt-1 text-base font-extrabold leading-tight tracking-[-0.02em] sm:text-lg">
                                {tour.title}
                              </h3>
                              {option?.schedule.departureTime &&
                                option?.schedule.returnTime && (
                                  <DayLine
                                    departure={option.schedule.departureTime}
                                    back={option.schedule.returnTime}
                                    days={tour.durationDays}
                                    locale={locale}
                                    note={false}
                                    className="mt-2"
                                  />
                                )}
                            </div>
                          </div>

                          {/* Controls: Move to day, Date, Departure City */}
                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1.5fr_1.1fr_1fr] [&>div:first-child]:max-sm:col-span-2">
                            <div className="min-w-0">
                              <label
                                htmlFor={`move-day-${item.id}`}
                                className={LABEL}
                              >
                                {copy.plan.moveDayLabel}
                              </label>
                              <select
                                id={`move-day-${item.id}`}
                                data-testid={`tb-item-move-day-${item.tourSlug}`}
                                value={
                                  tripDays.includes(item.assignedDate)
                                    ? item.assignedDate
                                    : ""
                                }
                                onChange={(e) => {
                                  if (e.target.value) {
                                    updateItemDate(item.id, e.target.value);
                                  }
                                }}
                                className="field mt-1 h-11 text-sm"
                              >
                                {!tripDays.includes(item.assignedDate) && (
                                  <option value="">
                                    {formatDateLocalized(
                                      item.assignedDate,
                                      locale,
                                    )}
                                  </option>
                                )}
                                {tripDays.map((d, dIdx) => (
                                  <option key={d} value={d}>
                                    {copy.plan.dayPrefix} {dIdx + 1} · {formatDateLocalized(d, locale)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="min-w-0">
                              <label
                                htmlFor={`item-date-${item.id}`}
                                className={LABEL}
                              >
                                {copy.plan.dateLabel}
                              </label>
                              <input
                                id={`item-date-${item.id}`}
                                type="date"
                                data-testid={`tb-item-date-${item.tourSlug}`}
                                value={item.assignedDate}
                                onChange={(e) =>
                                  updateItemDate(item.id, e.target.value)
                                }
                                className="field mt-1 h-11 text-sm tabular-nums"
                              />
                            </div>

                            <div className="min-w-0">
                              <label
                                htmlFor={`item-city-${item.id}`}
                                className={LABEL}
                              >
                                {copy.plan.cityLabel}
                              </label>
                              <select
                                id={`item-city-${item.id}`}
                                value={item.departureCitySlug}
                                onChange={(e) =>
                                  updateItemCity(
                                    item.id,
                                    e.target.value as DepartureHubSlug,
                                  )
                                }
                                className="field mt-1 h-11 text-sm"
                              >
                                {hubs.map((hub) => (
                                  <option key={hub.slug} value={hub.slug}>
                                    {hub.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Beside the excursion: where it went, and what clashes with it */}
                          {(() => {
                            const placed = placements[item.id];
                            const own = conflictsByItem.get(item.id) ?? [];
                            const cityNote =
                              item.departureCitySlug !== departureCitySlug
                                ? fill(
                                    isPl
                                      ? "Wyjazd z: {city}. Z miasta {home} ta wycieczka nie wyrusza; dojazd do miejsca zbiórki potwierdzi organizator."
                                      : "Leaves from {city}: it does not depart from {home}. The operator confirms how you reach the meeting point.",
                                    {
                                      city: hubs.find((h) => h.slug === item.departureCitySlug)?.name ?? item.departureCitySlug,
                                      home: activeCityMeta?.name ?? departureCitySlug,
                                    },
                                  )
                                : null;
                            if (!placed && own.length === 0 && !cityNote) return null;
                            const outside = item.assignedDate > endDate || item.assignedDate < startDate;
                            const lastDay = spanOf(item.assignedDate, tour.durationDays).at(-1)!;
                            return (
                              <div
                                data-testid={`tb-item-notes-${item.tourSlug}`}
                                className="mt-3 space-y-2 border-t border-ink/10 pt-3 text-[14px] leading-snug"
                              >
                                {placed && (
                                  <p
                                    data-testid={`tb-item-placement-${item.tourSlug}`}
                                    data-kind={placed.kind}
                                    className={placed.kind === "in-range" ? "text-slate" : "font-semibold text-ink"}
                                  >
                                    {fill(placementCopy[placed.kind], {
                                      title: tour.title,
                                      date: formatDateLocalized(placed.date, locale),
                                    })}
                                  </p>
                                )}
                                {cityNote && <p className="text-slate">{cityNote}</p>}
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
                                    {fill(isPl ? "Przedłuż pobyt do {date}" : "Extend my stay to {date}", {
                                      date: formatDateLocalized(lastDay, locale),
                                    })}
                                  </button>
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
                                    {conflict.suggestions && conflict.suggestions.length > 0 && (
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        {conflict.suggestions
                                          .filter((sug) => sug.itemId === item.id)
                                          .map((sug, sIdx) => (
                                            <button
                                              key={`${conflict.id}-inline-${sIdx}`}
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
                              </div>
                            );
                          })()}

                          {/* Reorder / Replace / Remove row */}
                          <div className="-mb-1.5 mt-1.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`tb-item-move-up-${item.tourSlug}`}
                                onClick={() => moveTourItem(idx, -1)}
                                disabled={idx === 0}
                                aria-label={copy.plan.moveUp}
                                className={ROUND_BTN}
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                data-testid={`tb-item-move-down-${item.tourSlug}`}
                                onClick={() => moveTourItem(idx, 1)}
                                disabled={idx === items.length - 1}
                                aria-label={copy.plan.moveDown}
                                className={ROUND_BTN}
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center sm:gap-2">
                              <button
                                type="button"
                                data-testid={`tb-item-replace-${item.tourSlug}`}
                                onClick={() => setReplaceTargetId(item.id)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2 text-sm font-bold sm:px-3 text-ink transition-colors hover:bg-linen"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>{copy.plan.replace}</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`tb-item-remove-${item.tourSlug}`}
                                onClick={() => removeTourItem(item.id)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2 text-sm font-bold sm:px-3 text-accent transition-colors hover:bg-linen"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{copy.plan.remove}</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}

                    {/* Planned Standalone Attraction Stops */}
                    {attractionItems.map((item, idx) => {
                      const attr = attractionById.get(item.attractionId);
                      if (!attr) return null;

                      return (
                        <article
                          key={item.id}
                          data-testid={`tb-attraction-item-${item.attractionId}`}
                          className="rounded-[1.5rem] bg-paper p-3 sm:p-4"
                        >
                          <div className="grid grid-cols-[5.25rem_1fr] items-center gap-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                            <div className="relative aspect-[5/4] overflow-hidden rounded-xl bg-linen">
                              <Image
                                src={attr.photo.src}
                                alt=""
                                fill
                                sizes="112px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] text-slate">
                                {copy.plan.attractionTag} ·{" "}
                                {copy.regions[attr.region] ?? attr.region} ·{" "}
                                {copy.picker.visitMinutes(attr.visitMinutes)}
                              </p>
                              <h3 className="mt-0.5 text-base font-extrabold leading-tight tracking-[-0.02em] sm:text-lg">
                                {attr.name}
                              </h3>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <select
                              aria-label={copy.plan.moveDayLabel}
                              value={
                                tripDays.includes(item.assignedDate)
                                  ? item.assignedDate
                                  : ""
                              }
                              onChange={(e) => {
                                if (e.target.value) {
                                  updateAttractionDate(item.id, e.target.value);
                                }
                              }}
                              className="field h-11 min-w-0 text-sm"
                            >
                              {tripDays.map((d, dIdx) => (
                                <option key={d} value={d}>
                                  {copy.plan.dayPrefix} {dIdx + 1} · {formatDateLocalized(d, locale)}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => moveAttractionItem(idx, -1)}
                                disabled={idx === 0}
                                aria-label={copy.plan.moveUp}
                                className={ROUND_BTN}
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveAttractionItem(idx, 1)}
                                disabled={idx === attractionItems.length - 1}
                                aria-label={copy.plan.moveDown}
                                className={ROUND_BTN}
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeAttractionItem(item.id)}
                                aria-label={copy.plan.remove}
                                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-accent transition-colors hover:bg-linen"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Simulated Quote Summary Panel */}
                <div
                  data-testid="tb-price-estimate"
                  className="space-y-4 rounded-[1.5rem] bg-linen p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-lg font-bold">
                      {tripTotal.hasOnRequestItems &&
                      tripTotal.pricedSubtotal !== null
                        ? messages.pricing.partialEstimateLabel
                        : copy.quote.summaryTitle}
                    </span>
                    <Badge
                      tone={
                        hasBlockingIssues || tripTotal.hasOnRequestItems
                          ? "petrol"
                          : "olive"
                      }
                    >
                      {hasBlockingIssues
                        ? isPl
                          ? "Sprawdź terminy"
                          : "Check Schedule First"
                        : tripTotal.hasOnRequestItems
                          ? isPl
                            ? "Wymaga wyceny"
                            : "Operator Quote Required"
                          : isPl
                            ? "Szacunek orientacyjny"
                            : "Estimate"}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate">{getSiteCopy(locale).demo.terms}</p>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate">
                    <span>
                      <strong className="text-ink">
                        {copy.setup.cityLabel}:
                      </strong>{" "}
                      {activeCityMeta?.name}
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-ink">
                        {tb.travellersLabel}:
                      </strong>{" "}
                      {formatAdultsCount(adults, locale)}
                      {children > 0
                        ? `, ${formatChildrenCount(children, locale)}`
                        : ""}
                      {infants > 0 ? `, ${formatInfantsCount(infants, locale)}` : ""}
                    </span>
                    <span>·</span>
                    <span className="font-bold text-petrol">
                      {transportPreference === "private"
                        ? copy.setup.tierVip
                        : copy.setup.tierStandard}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-sm text-slate">
                      {isPl
                        ? "Dodaj wycieczki, aby zobaczyć zestawienie cen za osobę i orientacyjną sumę w EUR."
                        : "Add an excursion to see the price per person and the total."}
                    </p>
                  ) : (
                    <>
                      <ul className="space-y-2 border-t border-ink/15 pt-4 text-[15px]">
                        {itemPriceRows.map((row) => (
                          <li
                            key={row.id}
                            className="flex items-baseline justify-between gap-3"
                          >
                            <span className="min-w-0 truncate text-ink/90">
                              <span className="block text-[13px] leading-tight tabular-nums text-slate">
                                {formatDateLocalized(row.date, locale)}
                              </span>
                              <span className="font-semibold">
                                {row.tourTitle}
                              </span>
                            </span>
                            <span className="shrink-0 tabular-nums font-bold text-ink">
                              {row.isOnRequest || row.amount === null ? (
                                <span className="text-petrol">
                                  {messages.tourCard.onRequest}
                                </span>
                              ) : (
                                formatPriceEur(row.amount, locale)
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="border-t border-ink/15 pt-3 space-y-2">
                        {tripTotal.pricedItemCount > 0 &&
                        tripTotal.onRequestCount > 0 &&
                        tripTotal.pricedSubtotal !== null ? (
                          <>
                            <p className="font-display text-2xl text-ink break-words">
                              {formatPriceEur(
                                tripTotal.pricedSubtotal,
                                locale,
                              )}{" "}
                              <span className="font-sans text-sm font-normal text-slate">
                                {isPl
                                  ? `(wycenione) + ${tripTotal.onRequestCount} na zapytanie`
                                  : `(priced items) + ${tripTotal.onRequestCount} ${tripTotal.onRequestCount === 1 ? "item" : "items"} on request`}
                              </span>
                            </p>
                            <p className="text-xs font-semibold text-petrol leading-relaxed">
                              {messages.pricing.partialEstimateNote}
                            </p>
                          </>
                        ) : tripTotal.isCompleteTotal &&
                          tripTotal.pricedSubtotal !== null ? (
                          <p className="text-[2.6rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
                            {formatPriceEur(tripTotal.pricedSubtotal, locale)}
                          </p>
                        ) : (
                          <p className="font-display text-2xl text-petrol">
                            {messages.terminology.priceOnRequest}
                          </p>
                        )}

                        {/* Live Per-Person Standard vs VIP Comparison */}
                        {tierComparison && (
                          <div className="space-y-1.5 rounded-2xl bg-paper p-4 text-sm">
                            <p className="font-bold text-ink">
                              {copy.quote.tierComparisonTitle}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "tabular-nums",
                                  transportPreference === "shared"
                                    ? "font-extrabold text-petrol"
                                    : "text-slate",
                                )}
                              >
                                {copy.setup.tierStandard}:{" "}
                                {formatPriceEur(
                                  tierComparison.standardTotal,
                                  locale,
                                )}
                              </span>
                              <span
                                className={cn(
                                  "tabular-nums",
                                  transportPreference === "private"
                                    ? "font-extrabold text-petrol"
                                    : "text-slate",
                                )}
                              >
                                {copy.setup.tierVip}:{" "}
                                {formatPriceEur(tierComparison.vipTotal, locale)}
                              </span>
                            </div>
                            <p className="text-[13px] leading-snug text-slate">
                              {copy.quote.tierComparisonNote}
                            </p>
                          </div>
                        )}

                        {attractionItems.length > 0 && (
                          <p className="text-xs font-medium text-accent">
                            {copy.quote.attractionsNote(attractionItems.length)}
                          </p>
                        )}

                        <p className="text-[13px] leading-snug text-slate">
                          {copy.quote.perPersonNote}
                        </p>
                      </div>
                    </>
                  )}

                  <div
                    ref={estimateActionRef}
                    className="space-y-3 border-t border-ink/15 pt-4"
                  >
                    {totalPlannedCount === 0 ? (
                      <a
                        href="#trip-picker"
                        data-testid="tb-estimate-start"
                        className={buttonVariants({
                          variant: "outline",
                          size: "lg",
                          className: "w-full",
                        })}
                      >
                        {copy.request.start}
                      </a>
                    ) : (
                      <>
                        {hasBlockingIssues && !submittedQuote && (
                          <p className="flex gap-2 text-sm leading-snug">
                            <AlertTriangle
                              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                            <span>
                              {copy.request.clash}{" "}
                              <a
                                href="#trip-conflicts"
                                className="font-bold underline decoration-terracotta decoration-2 underline-offset-4"
                              >
                                {copy.request.seeClash}
                              </a>
                            </span>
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
                        <p className="text-center text-[13px] leading-snug text-slate">
                          {submittedQuote
                            ? `${copy.quote.confirmationRef}: ${submittedQuote.reference}`
                            : copy.request.reassure}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter 3: Visual Day-by-Day Review */}
          <VisualTripReview
            locale={locale}
            days={visualDays}
            onSwapDays={swapDays}
            freeDates={freeDates}
            onToggleFree={toggleFreeDate}
            stay={{ start: startDate, end: endDate }}
          />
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
                onOpen={openPlan}
              />
            </div>
          )}

          {/* Chapter 4: quote request. Hidden while the plan is empty: there
              is nothing to request yet, and the empty plan already points to
              the excursions. */}
          {(totalPlannedCount > 0 || savedQuotes.length > 0 || submittedQuote) && (
          <section
            ref={quoteSectionRef}
            id="trip-quote-form"
            className="page-shell py-14 sm:py-20"
          >
            <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-start">
              <div className="space-y-4">
                <h2 className="type-display-section text-ink">
                  <SplitTitle parts={copy.quote.formTitle} />
                </h2>
                <p className="max-w-md text-base leading-relaxed text-slate">
                  {copy.quote.formSubtitle}
                </p>

                {savedQuotes.length > 0 && (
                  <div className="mt-6 rounded-[1.25rem] bg-linen p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-petrol">
                      <FileCheck2 className="h-4 w-4 shrink-0" />
                      <h3 className="text-sm font-extrabold text-ink">
                        {copy.quote.savedQuotesTitle} ({savedQuotes.length})
                      </h3>
                    </div>
                    <ul className="space-y-2 text-xs">
                      {savedQuotes.slice(0, 4).map((q) => (
                        <li
                          key={q.id ?? q.reference}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2"
                        >
                          <span className="font-bold tabular-nums text-ink">
                            {q.reference}
                          </span>
                          <span className="text-slate tabular-nums">
                            {formatDateLocalized(q.preferredStartDate, locale)} ·{" "}
                            {formatDaysCount(q.durationDays, locale)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                {isRequestOpen ? null : requestPanel}
              </div>
            </div>
          </section>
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
                            {row.amount === null
                              ? messages.tourCard.onRequest
                              : formatPriceEur(row.amount, locale)}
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
                  <p className="truncate text-xs font-semibold text-slate">
                    {copy.mobileBar.plannedLabel(
                      items.length,
                      attractionItems.length,
                    )}
                  </p>
                  <p className="truncate font-display text-lg leading-tight text-ink tabular-nums">
                    {totalText}
                  </p>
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
