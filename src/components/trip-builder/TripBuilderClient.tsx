"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { TransferEnquiryForm } from "@/components/trip-builder/TransferEnquiryForm";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Modal } from "@/components/ui/Modal";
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
  formatDateLocalized,
  formatDaysCount,
  formatPriceEur,
  formatToursCount,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import {
  calculateBookingPrice,
  calculateTripSummaryTotal,
  getStartingPriceForTour,
  type TripPricedItemInput,
} from "@/lib/pricing";
import { quoteService } from "@/lib/services/quoteService";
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
  collections: ExtendedCollection[];
  departureCities: DepartureCity[];
  pickupLocations: PickupLocation[];
}

interface BuilderLineItem {
  id: string;
  tourSlug: string;
  assignedDate: string;
  departureCitySlug: DepartureHubSlug;
}

interface AvailabilityWarning {
  itemId: string;
  tourSlug: string;
  tourTitle: string;
  date: string;
  reason: string;
  nextAvailableDate: string | null;
}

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
  const count = Math.min(14, Math.max(1, diff + 1));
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

function localizeTripConflict(
  conflict: TripConflict,
  locale: ActiveLocale,
  plannedById: Map<string, PlannedTripItem>,
  tourBySlug: Map<string, Tour>,
): TripConflict {
  if (locale === "en") return conflict;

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
        message = `„${multi.tourTitle}” (program ${multi.durationDays}-dniowy) zajmuje zarówno Dzień 1, jak i Dzień 2, nakładając się na „${other.tourTitle}” (${overlapFormatted}).`;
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
  collections,
  departureCities,
  pickupLocations,
}: TripBuilderClientProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const tb = messages.tripBuilder;
  const hubs = useMemo(() => getLocalizedDepartureHubs(locale), [locale]);
  const countries = useMemo(() => getAllCountries(), []);
  const categories = useMemo(
    () => getLocalizedExperienceCategories(locale),
    [locale],
  );
  const [countrySlug, setCountrySlug] = useState<string>(DEFAULT_COUNTRY_SLUG);

  const searchParams = useSearchParams();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const tourBySlug = useMemo(
    () => new Map(tours.map((t) => [t.slug, t])),
    [tours],
  );

  const urlCityParam = searchParams.get("city");
  const urlToursParam = searchParams.get("tours");
  const urlCollectionParam = searchParams.get("collection");
  const urlTabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<"excursions" | "transfer">(() =>
    urlTabParam === "transfer" ? "transfer" : "excursions",
  );
  const referenceDate = useMemo(() => new Date(), []);

  const [cityOverride, setCityOverride] = useState<DepartureHubSlug | null>(
    null,
  );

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

  const [startDate, setStartDate] = useState<string>(() =>
    getDefaultStartDate(),
  );
  const [endDate, setEndDate] = useState<string>(
    () => addDaysToIsoDate(getDefaultStartDate(), 5) ?? getDefaultStartDate(),
  );
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [interests, setInterests] = useState<ExperienceCategorySlug[]>([]);
  const [transportPreference, setTransportPreference] = useState<
    "shared" | "private"
  >("shared");
  const [selectedPickupId, setSelectedPickupId] = useState<string>("");
  const [hotelName, setHotelName] = useState<string>("");
  const [targetBudgetEur, setTargetBudgetEur] = useState<number>(450);
  const [specialRequests, setSpecialRequests] = useState<string>("");

  const [items, setItems] = useState<BuilderLineItem[]>(() => {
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

    let dayCursor = 0;
    return initialSlugs.map((entry, idx) => {
      const tour = tourBySlug.get(entry.slug)!;
      const offset =
        entry.dayHint !== undefined ? Math.max(0, entry.dayHint - 1) : dayCursor;
      const candidateDate = addDaysToIsoDate(baseDate, offset) ?? baseDate;
      const nextAvailable = getNextAvailableDates(
        tour,
        initialCity,
        1,
        parseIsoDate(candidateDate) ?? new Date(),
      )[0];
      const assignedDate = nextAvailable ?? candidateDate;
      if (entry.dayHint === undefined) {
        dayCursor += tour.durationDays >= 2 ? 2 : 1;
      }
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

  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [catalogCategory, setCatalogCategory] = useState<
    ExperienceCategorySlug | "all"
  >("all");
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submittedQuote, setSubmittedQuote] =
    useState<CustomTripRequest | null>(null);
  const [quoteVersion, setQuoteVersion] = useState(0);
  const quoteSectionRef = useRef<HTMLDivElement | null>(null);
  const [isQuoteSectionVisible, setIsQuoteSectionVisible] = useState(false);

  useEffect(() => {
    const el = quoteSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsQuoteSectionVisible(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollToQuoteForm = () => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    quoteSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  const savedQuotes = useMemo(() => {
    void quoteVersion;
    if (!isHydrated) return [];
    return quoteService.listQuotes();
  }, [isHydrated, quoteVersion]);

  const tripDays = useMemo(
    () => getDaysBetween(startDate, endDate),
    [startDate, endDate],
  );

  const cityPickups = useMemo(
    () => pickupLocations.filter((loc) => loc.citySlug === departureCitySlug),
    [pickupLocations, departureCitySlug],
  );

  const handleCityChange = (nextCity: DepartureHubSlug) => {
    setCityOverride(nextCity);
    setPreferredDepartureCity(nextCity);
    setSelectedPickupId("");
  };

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
    const fallbackDate =
      items.length > 0
        ? addDaysToIsoDate(
            items[items.length - 1].assignedDate,
            (tourBySlug.get(items[items.length - 1].tourSlug)?.durationDays ??
              1) >= 2
              ? 2
              : 1,
          ) ?? startDate
        : startDate;

    const nextOpen =
      getNextAvailableDates(
        tour,
        departureCitySlug,
        1,
        parseIsoDate(fallbackDate) ?? new Date(),
      )[0] ?? fallbackDate;

    setItems((current) => [
      ...current,
      {
        id: `trip-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tourSlug: tour.slug,
        assignedDate: nextOpen,
        departureCitySlug,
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

  const moveTourItem = (index: number, direction: -1 | 1) => {
    setItems((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const copy = [...current];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const updateItemDate = (id: string, nextDate: string) => {
    setItems((current) =>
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

  const {
    conflicts,
    availabilityWarnings,
    cityMismatches,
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
      currency: "EUR" | "PLN" | "TND";
    }[] = [];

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
        const nextDates = getNextAvailableDates(
          tour,
          item.departureCitySlug,
          1,
          referenceDate,
        );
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
          adults,
          children,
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
          currency: priceCalc.currency,
        });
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
          currency: "EUR",
        });
      }
    }

    const detectedConflicts = detectTripConflicts(planned, {
      tours,
      referenceDate,
    }).map((c) => localizeTripConflict(c, locale, plannedById, tourBySlug));

    const totalSummary = calculateTripSummaryTotal(pricedItems, locale);

    return {
      conflicts: detectedConflicts,
      availabilityWarnings: availWarnings,
      cityMismatches: mismatches,
      tripTotal: totalSummary,
      itemPriceRows: priceRows,
    };
  }, [
    items,
    tours,
    tourBySlug,
    transportPreference,
    departureCitySlug,
    adults,
    children,
    referenceDate,
    locale,
    isPl,
  ]);

  const hasBlockingIssues =
    conflicts.some((c) => c.severity === "error") ||
    availabilityWarnings.length > 0;
  const hasAnyWarning =
    conflicts.length > 0 ||
    availabilityWarnings.length > 0 ||
    cityMismatches.length > 0;

  const timelineByDate = useMemo(() => {
    const dateSet = new Set<string>(tripDays);
    for (const item of items) {
      dateSet.add(item.assignedDate);
      const tour = tourBySlug.get(item.tourSlug);
      if (tour && tour.durationDays >= 2) {
        const day2 = addDaysToIsoDate(item.assignedDate, 1);
        if (day2) dateSet.add(day2);
      }
    }

    const sortedDates = Array.from(dateSet).sort();
    return sortedDates.map((dateIso, index) => {
      const startingHere = items
        .filter((item) => item.assignedDate === dateIso)
        .map((item) => ({
          item,
          tour: tourBySlug.get(item.tourSlug),
          isDayTwoContinuation: false,
        }))
        .filter(
          (
            entry,
          ): entry is {
            item: BuilderLineItem;
            tour: Tour;
            isDayTwoContinuation: boolean;
          } => Boolean(entry.tour),
        );

      const continuingHere = items
        .filter((item) => {
          const tour = tourBySlug.get(item.tourSlug);
          if (!tour || tour.durationDays < 2) return false;
          return addDaysToIsoDate(item.assignedDate, 1) === dateIso;
        })
        .map((item) => ({
          item,
          tour: tourBySlug.get(item.tourSlug)!,
          isDayTwoContinuation: true,
        }));

      return {
        dayNumber: index + 1,
        dateIso,
        entries: [...startingHere, ...continuingHere],
      };
    });
  }, [tripDays, items, tourBySlug]);

  const filteredCatalogTours = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return tours.filter((tour) => {
      if (
        catalogCategory !== "all" &&
        tour.category !== catalogCategory &&
        !tour.secondaryCategories.includes(catalogCategory)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tour.title.toLowerCase().includes(q) ||
        tour.destinationRegion.toLowerCase().includes(q) ||
        tour.subtitle.toLowerCase().includes(q)
      );
    });
  }, [tours, catalogSearch, catalogCategory]);

  const getQuoteErrorMessage = (key: string, fallback: string) => {
    if (!isPl) return fallback;
    switch (key) {
      case "leadTraveller.firstName":
        return messages.checkout.validation.firstNameRequired;
      case "leadTraveller.lastName":
        return messages.checkout.validation.lastNameRequired;
      case "leadTraveller.email":
        return messages.checkout.validation.emailInvalid;
      case "leadTraveller.phone":
        return messages.checkout.validation.phoneRequired;
      default:
        return fallback;
    }
  };

  const handleSubmitQuote = (event: React.FormEvent) => {
    event.preventDefault();
    setFormErrors({});

    const selectedPickup = cityPickups.find((p) => p.id === selectedPickupId);
    const pickupText = [selectedPickup?.name, hotelName.trim()]
      .filter(Boolean)
      .join(" — ");

    const summaryLines = [
      `Transport preference: ${transportPreference === "private" ? "VIP vehicle / boat" : "Shared small-group"}`,
      `Target budget: €${targetBudgetEur}`,
      `Date range: ${startDate} to ${endDate}`,
      `Schedule: ${items
        .map((it) => {
          const t = tourBySlug.get(it.tourSlug);
          return `${it.assignedDate}: ${t?.title ?? it.tourSlug} (from ${it.departureCitySlug})`;
        })
        .join("; ")}`,
      specialRequests.trim() ? `Requests: ${specialRequests.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      countrySlug,
      departureCitySlug,
      preferredStartDate: startDate,
      durationDays: Math.min(14, Math.max(1, tripDays.length)),
      adults,
      children,
      preferredStyle: (transportPreference === "private"
        ? "private-standard"
        : children > 0
          ? "family"
          : "small-group") as CustomTripRequest["preferredStyle"],
      interests,
      selectedTourSlugs: items.map((i) => i.tourSlug),
      budgetBand: resolveBudgetBand(targetBudgetEur, adults),
      pickupHotel: pickupText || undefined,
      leadTraveller: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || undefined,
        type: "adult" as const,
      },
      notes: summaryLines.slice(0, 2000),
      locale,
    };

    const parsed = CustomTripRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        errs[key] = getQuoteErrorMessage(key, issue.message);
      }
      setFormErrors(errs);
      return;
    }

    const created = quoteService.submitCustomTripRequest(parsed.data);
    setSubmittedQuote(created);
    setQuoteVersion((v) => v + 1);
  };

  const activeCityMeta =
    departureCities.find((c) => c.slug === departureCitySlug) ??
    getDepartureHubMeta(departureCitySlug, locale);

  return (
    <div className="space-y-8">
      {/* Mode Switcher: Multi-Day Excursions vs Optional VIP Transfer Enquiry */}
      <div
        role="tablist"
        aria-label={isPl ? "Tryb planowania podróży" : "Trip planning mode"}
        className="flex flex-wrap items-center gap-2 border-b border-sand pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "excursions"}
          onClick={() => setActiveTab("excursions")}
          data-testid="tb-tab-excursions"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "excursions"
              ? "border-terracotta bg-terracotta text-ivory"
              : "border-sand bg-linen/70 text-charcoal hover:bg-linen",
          )}
        >
          <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{tb.tabs.itinerary}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "transfer"}
          onClick={() => setActiveTab("transfer")}
          data-testid="tb-tab-transfer"
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "transfer"
              ? "border-terracotta bg-terracotta text-ivory"
              : "border-sand bg-linen/70 text-charcoal hover:bg-linen",
          )}
        >
          <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>
            {isPl ? "Zapytanie o Transfer VIP" : "VIP Transfer Enquiry"}
          </span>
          <span
            className={cn(
              "rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase",
              activeTab === "transfer"
                ? "bg-ivory/20 text-ivory"
                : "bg-ivory text-mediterranean",
            )}
          >
            {messages.tourCard.onRequest}
          </span>
        </button>
      </div>

      {activeTab === "transfer" ? (
        <div className="max-w-3xl">
          <TransferEnquiryForm />
        </div>
      ) : (
        <div className="space-y-10">
          {/* Schedule Check Alert Banner (dates, seasons, weekdays & conflicts) */}
          {hasAnyWarning && (
            <div
              role="alert"
              data-testid="trip-conflicts-banner"
              className={cn(
                "rounded-[4px] border p-4 sm:p-5",
                hasBlockingIssues
                  ? "border-terracotta bg-terracotta/10"
                  : "border-mediterranean/40 bg-mediterranean/10",
              )}
            >
              <div className="flex items-start gap-3">
                {hasBlockingIssues ? (
                  <AlertOctagon
                    className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-hover"
                    strokeWidth={1.75}
                  />
                ) : (
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-mediterranean"
                    strokeWidth={1.75}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                        {tb.conflictsTitle}
                      </p>
                      <h2 className="font-serif text-lg font-medium text-charcoal">
                        {hasBlockingIssues
                          ? isPl
                            ? "Wykryto kolizje lub brak dostępności"
                            : "Schedule or Availability Issues Found"
                          : isPl
                            ? "Uwagi o mieście wyjazdu i czasie przejazdu"
                            : "Departure City & Turnaround Notices"}
                      </h2>
                    </div>
                    {cityMismatches.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={syncAllItemsToTripCity}
                        className="min-h-[44px] lg:min-h-0 whitespace-normal text-left"
                      >
                        {isPl
                          ? `Ujednolić wyjazd wszystkich pozycji na: ${activeCityMeta?.name}`
                          : `Sync all excursions to ${activeCityMeta?.name}`}
                      </Button>
                    )}
                  </div>

                  <ul className="space-y-3 text-sm text-charcoal/90">
                    {conflicts.map((conflict) => (
                      <li
                        key={conflict.id}
                        className="rounded-[3px] border border-sand/80 bg-ivory/85 p-3 space-y-2"
                      >
                        <p className="min-w-0 break-words leading-relaxed">
                          <span
                            className={cn(
                              "mr-2 inline-block rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]",
                              conflict.severity === "error"
                                ? "bg-terracotta/15 text-terracotta-hover"
                                : "bg-mediterranean/15 text-mediterranean",
                            )}
                          >
                            {conflict.severity === "error"
                              ? isPl
                                ? "Wymaga korekty"
                                : "Action needed"
                              : isPl
                                ? "Uwaga"
                                : "Notice"}
                          </span>
                          {conflict.message}
                        </p>
                        {conflict.suggestions &&
                          conflict.suggestions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                                {tb.conflictSuggestionsLabel}:
                              </span>
                              {conflict.suggestions.map((suggestion, sIdx) => (
                                <button
                                  key={`${conflict.id}-sug-${sIdx}`}
                                  type="button"
                                  onClick={() =>
                                    applyConflictSuggestion(suggestion)
                                  }
                                  data-testid={`tb-fix-${conflict.code.toLowerCase()}-${sIdx}`}
                                  className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center rounded-[3px] border border-mediterranean/45 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-mediterranean transition-colors hover:border-terracotta hover:bg-ivory hover:text-terracotta cursor-pointer"
                                >
                                  {suggestion.label}
                                </button>
                              ))}
                            </div>
                          )}
                      </li>
                    ))}
                    {availabilityWarnings.map((warn) => (
                      <li
                        key={`avail-${warn.itemId}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-sand/80 bg-ivory/85 p-3"
                      >
                        <span className="min-w-0 break-words">
                          <strong className="text-charcoal">
                            {warn.tourTitle}
                          </strong>{" "}
                          ({formatDateLocalized(warn.date, locale)}):{" "}
                          {warn.reason}
                        </span>
                        {warn.nextAvailableDate && (
                          <button
                            type="button"
                            onClick={() =>
                              updateItemDate(
                                warn.itemId,
                                warn.nextAvailableDate!,
                              )
                            }
                            className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center rounded-[3px] border border-mediterranean/45 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-mediterranean hover:bg-ivory hover:text-terracotta cursor-pointer"
                          >
                            {isPl
                              ? `Przenieś na ${formatDateLocalized(warn.nextAvailableDate, "pl")}`
                              : `Move to ${warn.nextAvailableDate}`}
                          </button>
                        )}
                      </li>
                    ))}
                    {cityMismatches.map((mm) => (
                      <li
                        key={`mm-${mm.itemId}`}
                        className="rounded-[3px] border border-sand/80 bg-ivory/85 p-3 break-words"
                      >
                        {isPl ? (
                          <>
                            <strong>{mm.tourTitle}</strong> ma obecnie ustawiony
                            wyjazd z miasta{" "}
                            <span className="font-semibold">
                              {getDepartureHubMeta(mm.itemCity, locale)?.name ??
                                mm.itemCity}
                            </span>
                            , podczas gdy wybrana baza główna to{" "}
                            <span className="font-semibold">
                              {activeCityMeta?.name}
                            </span>
                            .
                          </>
                        ) : (
                          <>
                            <strong>{mm.tourTitle}</strong> is currently set to
                            depart from{" "}
                            <span className="font-semibold">
                              {getDepartureHubMeta(mm.itemCity, locale)?.name ??
                                mm.itemCity}
                            </span>{" "}
                            while your selected departure city is{" "}
                            <span className="font-semibold">
                              {activeCityMeta?.name}
                            </span>
                            .
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Main 12-Column Workspace */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Step 1 Parameters + Step 2 Excursion Lineup + Catalogue Picker */}
            <div className="lg:col-span-7 space-y-8">
              {/* Panel 1: Trip Parameters */}
              <section className="rounded-[3px] border border-sand bg-linen/50 p-4 sm:p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-petrol">
                      {isPl ? "Krok 01 · Parametry" : "Step 01 · Parameters"}
                    </span>
                    <h2 className="mt-0.5 font-serif text-xl sm:text-2xl text-ink">
                      {isPl
                        ? "Kraj, miasto wyjazdu, terminy i styl"
                        : "Country, Departure City, Dates & Style"}
                    </h2>
                  </div>
                  <Badge tone="petrol">
                    {isPl
                      ? `Okno: ${formatDaysCount(tripDays.length, "pl")}`
                      : `${tripDays.length}-Day Window`}
                  </Badge>
                </div>

                {/* Country Selector (Tunisia active, extensible preview) */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-b border-sand/70 pb-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-country-select"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {messages.country.label}
                    </label>
                    <select
                      id="tb-country-select"
                      value={countrySlug}
                      onChange={(e) => setCountrySlug(e.target.value)}
                      data-testid="tb-country-select"
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-ink"
                    >
                      {countries.map((country) => {
                        const localized = getLocalizedCountryCopy(
                          country,
                          locale,
                        );
                        const isPlanned = country.status !== "active";
                        return (
                          <option
                            key={country.slug}
                            value={country.slug}
                            disabled={isPlanned}
                          >
                            {localized.name}
                            {isPlanned
                              ? ` (${messages.country.plannedBadge})`
                              : ` (${messages.country.activeBadge})`}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <p className="text-xs text-slate leading-relaxed pb-1">
                      {messages.country.comingSoon}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Departure City */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-departure-city"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {tb.departureCityLabel}
                    </label>
                    <select
                      id="tb-departure-city"
                      value={departureCitySlug}
                      onChange={(e) =>
                        handleCityChange(e.target.value as DepartureHubSlug)
                      }
                      data-testid="tb-departure-city"
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    >
                      {hubs.map((city) => (
                        <option key={city.slug} value={city.slug}>
                          {city.name}
                          {city.isPrimary
                            ? ` (${messages.destinations.primaryHubBadge})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Transport Preference (Standard Shared Group vs VIP Transport) */}
                  <div className="min-w-0">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                      {isPl
                        ? "Transport i tempo podróży"
                        : "Transport & Pacing"}
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: "shared",
                            label: messages.terminology.sharedGroup,
                          },
                          {
                            id: "private",
                            label: isPl ? "Transport VIP" : "VIP Transport",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = transportPreference === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTransportPreference(opt.id)}
                            data-testid={`tb-transport-${opt.id}`}
                            className={cn(
                              "min-h-[44px] lg:min-h-0 rounded-[3px] border px-2.5 sm:px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                              active
                                ? "border-terracotta bg-terracotta text-ivory"
                                : "border-sand bg-ivory text-charcoal hover:bg-linen",
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Travel Start Date */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-start-date"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl
                        ? "Data przyjazdu / początku"
                        : "Arrival / Start Date"}
                    </label>
                    <input
                      id="tb-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      data-testid="tb-start-date"
                      className="mt-1.5 block w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>

                  {/* Travel End Date */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-end-date"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl
                        ? "Data wyjazdu / powrotu"
                        : "Departure / End Date"}
                    </label>
                    <input
                      id="tb-end-date"
                      type="date"
                      min={startDate}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      data-testid="tb-end-date"
                      className="mt-1.5 block w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>

                  {/* Adults & Children 44px Steppers */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-adults"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl ? "Dorośli (12+ lat)" : "Adults (12+ yrs)"}
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAdults((a) => Math.max(1, a - 1))}
                        disabled={adults <= 1}
                        aria-label={
                          isPl
                            ? "Zmniejsz liczbę dorosłych"
                            : "Decrease adults"
                        }
                        data-testid="tb-adults-decrement"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="tb-adults"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={30}
                        value={adults}
                        onChange={(e) =>
                          setAdults(
                            Math.min(
                              30,
                              Math.max(1, Number(e.target.value) || 1),
                            ),
                          )
                        }
                        className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                      />
                      <button
                        type="button"
                        onClick={() => setAdults((a) => Math.min(30, a + 1))}
                        disabled={adults >= 30}
                        aria-label={
                          isPl
                            ? "Zwiększ liczbę dorosłych"
                            : "Increase adults"
                        }
                        data-testid="tb-adults-increment"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="tb-children"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl ? "Dzieci (3–11 lat)" : "Children (3–11 yrs)"}
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setChildren((c) => Math.max(0, c - 1))}
                        disabled={children <= 0}
                        aria-label={
                          isPl
                            ? "Zmniejsz liczbę dzieci"
                            : "Decrease children"
                        }
                        data-testid="tb-children-decrement"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="tb-children"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={20}
                        value={children}
                        onChange={(e) =>
                          setChildren(
                            Math.min(
                              20,
                              Math.max(0, Number(e.target.value) || 0),
                            ),
                          )
                        }
                        className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                      />
                      <button
                        type="button"
                        onClick={() => setChildren((c) => Math.min(20, c + 1))}
                        disabled={children >= 20}
                        aria-label={
                          isPl
                            ? "Zwiększ liczbę dzieci"
                            : "Increase children"
                        }
                        data-testid="tb-children-increment"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Pickup Zone */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-pickup-zone"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {messages.checkout.pickupZoneLabel} (
                      {activeCityMeta?.name})
                    </label>
                    <select
                      id="tb-pickup-zone"
                      value={selectedPickupId}
                      onChange={(e) => setSelectedPickupId(e.target.value)}
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    >
                      <option value="">
                        {isPl
                          ? `Dowolna strefa w: ${activeCityMeta?.name}`
                          : `Any zone in ${activeCityMeta?.name}`}
                      </option>
                      {cityPickups.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Hotel / Riad Name */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-hotel"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl
                        ? "Hotel / riad / marina"
                        : "Hotel / Riad / Marina Berth"}
                    </label>
                    <input
                      id="tb-hotel"
                      type="text"
                      placeholder={messages.checkout.hotelPlaceholder}
                      value={hotelName}
                      onChange={(e) => setHotelName(e.target.value)}
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>

                  {/* Target Budget */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-budget"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {isPl
                        ? "Orientacyjny budżet łączny (EUR)"
                        : "Target Total Budget (EUR)"}
                    </label>
                    <input
                      id="tb-budget"
                      type="number"
                      inputMode="numeric"
                      min={50}
                      step={25}
                      value={targetBudgetEur}
                      onChange={(e) =>
                        setTargetBudgetEur(
                          Math.max(50, Number(e.target.value) || 50),
                        )
                      }
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>

                  {/* Special Requests */}
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-requests"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                    >
                      {messages.checkout.specialRequestsLabel}
                    </label>
                    <input
                      id="tb-requests"
                      type="text"
                      placeholder={
                        messages.checkout.specialRequestsPlaceholder
                      }
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>
                </div>

                {/* Interests Tags */}
                <div className="border-t border-sand pt-4">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                    {tb.customQuoteForm.interestsLabel}
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const selected = interests.includes(cat.slug);
                      return (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => toggleInterest(cat.slug)}
                          aria-pressed={selected}
                          className={cn(
                            "inline-flex min-h-[44px] lg:min-h-0 items-center rounded-[3px] border px-3 py-2 lg:py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            selected
                              ? "border-mediterranean bg-mediterranean text-ivory"
                              : "border-sand bg-ivory text-charcoal hover:bg-linen",
                          )}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Panel 2: Scheduled Excursions Lineup */}
              <section className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                      {isPl
                        ? "Krok 02 · Wybrane wycieczki"
                        : "Step 02 · Scheduled Excursions"}
                    </span>
                    <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                      {tb.itineraryTitle} ({items.length})
                    </h2>
                  </div>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setItems([])}
                      className="inline-flex min-h-[44px] lg:min-h-0 items-center px-2 text-xs font-medium text-slate hover:text-terracotta cursor-pointer"
                    >
                      {isPl ? "Wyczyść plan" : "Clear all"}
                    </button>
                  )}
                </div>

                {items.length === 0 ? (
                  <EmptyState
                    icon={<Compass className="h-5 w-5" />}
                    title={tb.emptyItineraryTitle}
                    description={tb.emptyItineraryBody}
                  />
                ) : (
                  <div className="space-y-4">
                    {items.map((item, idx) => {
                      const tour = tourBySlug.get(item.tourSlug);
                      if (!tour) return null;

                      const { option, variant } = findMatchingVariant(
                        tour,
                        item.departureCitySlug,
                        transportPreference,
                      );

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

                      const itemHasConflict = conflicts.some((c) =>
                        c.itemIds.includes(item.id),
                      );

                      const departsFromItemCity =
                        tour.departureCitySlugs.includes(
                          item.departureCitySlug,
                        );
                      const priceCalc =
                        variant && departsFromItemCity
                          ? calculateBookingPrice({
                              priceRule: variant.priceRule,
                              adults,
                              children,
                              locale,
                            })
                          : null;

                      return (
                        <div
                          key={item.id}
                          data-testid={`tb-item-${item.tourSlug}`}
                          className={cn(
                            "rounded-[4px] border p-4 space-y-3 transition-colors",
                            !avail.available || itemHasConflict
                              ? "border-terracotta/70 bg-terracotta/5"
                              : "border-sand bg-linen/50",
                          )}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-mediterranean">
                                  #{idx + 1}
                                </span>
                                {tour.durationDays >= 2 && (
                                  <Badge tone="terracotta">
                                    {isPl ? "Dwudniowa Sahara" : "2-Day Sahara"}
                                  </Badge>
                                )}
                                {!avail.available && (
                                  <Badge tone="terracotta">
                                    {avail.statusLabel}
                                  </Badge>
                                )}
                                {avail.available &&
                                  !itemHasConflict &&
                                  avail.status === "on-request" && (
                                    <Badge tone="mediterranean">
                                      {messages.availability.onRequest}
                                    </Badge>
                                  )}
                                {avail.available &&
                                  !itemHasConflict &&
                                  avail.status === "to-be-confirmed" && (
                                    <Badge tone="linen">
                                      {messages.availability.toBeConfirmed}
                                    </Badge>
                                  )}
                                {avail.available &&
                                  !itemHasConflict &&
                                  avail.status === "available" && (
                                    <Badge tone="olive">
                                      {isPl
                                        ? "Termin dostępny"
                                        : "Schedule check passed"}
                                    </Badge>
                                  )}
                              </div>
                              <LocaleLink
                                href={`/tours/${tour.slug}`}
                                className="block font-serif text-lg sm:text-xl font-medium text-charcoal hover:text-terracotta break-words"
                              >
                                {tour.title}
                              </LocaleLink>
                              <p className="text-xs text-slate">
                                {tour.durationLabel}
                                {option
                                  ? isPl
                                    ? ` · Wyjazd ${option.schedule.departureTime} · Powrót ${option.schedule.returnTime}`
                                    : ` · Departs ${option.schedule.departureTime} · Returns ${option.schedule.returnTime}`
                                  : ""}
                              </p>
                            </div>

                            <div className="sm:text-right shrink-0">
                              {priceCalc &&
                              !priceCalc.isOnRequest &&
                              priceCalc.total !== null ? (
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:block">
                                  <span className="font-serif text-lg font-semibold text-charcoal">
                                    {formatPriceEur(priceCalc.total, locale)}
                                  </span>
                                  <span className="text-[11px] text-slate sm:block">
                                    {variant?.title}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs font-semibold text-mediterranean">
                                  {messages.tourCard.onRequest}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Controls: Move to Day, Date, Hub, Reorder, Replace, Remove */}
                          <div className="space-y-3 border-t border-sand/80 pt-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                              <div className="sm:col-span-4 min-w-0">
                                <label
                                  htmlFor={`item-day-${item.id}`}
                                  className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                                >
                                  {isPl ? "Przenieś na dzień" : "Move to Day"}
                                </label>
                                <select
                                  id={`item-day-${item.id}`}
                                  value={item.assignedDate}
                                  onChange={(e) =>
                                    updateItemDate(item.id, e.target.value)
                                  }
                                  aria-label={
                                    isPl
                                      ? `Przenieś ${tour.title} na dzień`
                                      : `Move ${tour.title} to day`
                                  }
                                  data-testid={`tb-item-move-day-${item.tourSlug}`}
                                  className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-2.5 py-2 lg:py-1.5 text-base sm:text-xs text-charcoal"
                                >
                                  {timelineByDate.map((day) => (
                                    <option
                                      key={day.dateIso}
                                      value={day.dateIso}
                                    >
                                      {isPl ? "Dzień" : "Day"}{" "}
                                      {String(day.dayNumber).padStart(2, "0")} ·{" "}
                                      {formatDateLocalized(day.dateIso, locale)}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="sm:col-span-4 min-w-0">
                                <label
                                  htmlFor={`item-date-${item.id}`}
                                  className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                                >
                                  {isPl ? "Wybrana data" : "Assigned Date"}
                                </label>
                                <input
                                  id={`item-date-${item.id}`}
                                  type="date"
                                  value={item.assignedDate}
                                  onChange={(e) =>
                                    updateItemDate(item.id, e.target.value)
                                  }
                                  data-testid={`tb-item-date-${item.tourSlug}`}
                                  className="mt-1 block w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-2.5 py-2 lg:py-1.5 text-base sm:text-xs text-charcoal"
                                />
                              </div>

                              <div className="sm:col-span-4 min-w-0">
                                <label
                                  htmlFor={`item-city-${item.id}`}
                                  className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                                >
                                  {tb.departureCityLabel}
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
                                  className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-2.5 py-2 lg:py-1.5 text-base sm:text-xs text-charcoal"
                                >
                                  {hubs.map((h) => (
                                    <option key={h.slug} value={h.slug}>
                                      {h.name}
                                      {!tour.departureCitySlugs.includes(
                                        h.slug,
                                      )
                                        ? isPl
                                          ? " (Brak wyjazdu)"
                                          : " (Not supported)"
                                        : ""}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => moveTourItem(idx, -1)}
                                  disabled={idx === 0}
                                  aria-label={
                                    isPl
                                      ? "Przesuń wycieczkę wyżej"
                                      : "Move excursion up"
                                  }
                                  title={isPl ? "W górę" : "Move up"}
                                  data-testid={`tb-item-move-up-${item.tourSlug}`}
                                  className="inline-flex h-11 min-w-[44px] lg:h-8 lg:min-w-[32px] items-center justify-center gap-1 rounded-[3px] border border-sand bg-ivory px-2.5 lg:px-2 text-xs font-medium text-charcoal disabled:opacity-40 hover:bg-linen cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                  <span className="lg:hidden">
                                    {isPl ? "W górę" : "Up"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveTourItem(idx, 1)}
                                  disabled={idx === items.length - 1}
                                  aria-label={
                                    isPl
                                      ? "Przesuń wycieczkę niżej"
                                      : "Move excursion down"
                                  }
                                  title={isPl ? "W dół" : "Move down"}
                                  data-testid={`tb-item-move-down-${item.tourSlug}`}
                                  className="inline-flex h-11 min-w-[44px] lg:h-8 lg:min-w-[32px] items-center justify-center gap-1 rounded-[3px] border border-sand bg-ivory px-2.5 lg:px-2 text-xs font-medium text-charcoal disabled:opacity-40 hover:bg-linen cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                  <span className="lg:hidden">
                                    {isPl ? "W dół" : "Down"}
                                  </span>
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setReplaceTargetId(item.id)}
                                  aria-label={
                                    isPl
                                      ? `Zamień ${tour.title}`
                                      : `Replace ${tour.title}`
                                  }
                                  title={
                                    isPl
                                      ? "Zamień wycieczkę"
                                      : "Replace excursion"
                                  }
                                  data-testid={`tb-item-replace-${item.tourSlug}`}
                                  className="inline-flex h-11 lg:h-8 items-center justify-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-3 lg:px-2.5 text-xs font-medium text-charcoal hover:bg-linen cursor-pointer"
                                >
                                  <RefreshCw className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                                  <span>{isPl ? "Zamień" : "Swap"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeTourItem(item.id)}
                                  aria-label={
                                    isPl
                                      ? `Usuń ${tour.title}`
                                      : `Remove ${tour.title}`
                                  }
                                  title={tb.removeBtn}
                                  data-testid={`tb-item-remove-${item.tourSlug}`}
                                  className="inline-flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[3px] border border-sand bg-ivory text-terracotta hover:bg-terracotta/10 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Excursion Picker */}
              <section className="rounded-[4px] border border-sand bg-linen/50 p-4 sm:p-6 space-y-5">
                <div className="border-b border-sand pb-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
                    {tb.addItemBtn}
                  </span>
                  <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                    {isPl
                      ? `Dostępne wycieczki po Tunezji (${filteredCatalogTours.length})`
                      : `Available Tunisia Excursions (${filteredCatalogTours.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="relative sm:col-span-7 min-w-0">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" />
                    <input
                      type="search"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder={messages.catalogue.searchPlaceholder}
                      aria-label={messages.catalogue.searchLabel}
                      className="w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory pl-9 pr-3 py-2 text-base sm:text-sm text-charcoal"
                    />
                  </div>
                  <div className="sm:col-span-5 min-w-0">
                    <select
                      value={catalogCategory}
                      onChange={(e) =>
                        setCatalogCategory(
                          e.target.value as ExperienceCategorySlug | "all",
                        )
                      }
                      aria-label={messages.catalogue.categoryLabel}
                      className="w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                    >
                      <option value="all">
                        {messages.catalogue.allCategories}
                      </option>
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="max-h-[440px] lg:max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredCatalogTours.map((tour) => {
                    const departsFromHub =
                      tour.departureCitySlugs.includes(departureCitySlug);
                    const start = getStartingPriceForTour(
                      tour,
                      departsFromHub ? departureCitySlug : undefined,
                      locale,
                    );
                    return (
                      <div
                        key={tour.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-sand bg-ivory p-3.5"
                      >
                        <div className="min-w-[160px] flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-serif text-base font-medium text-charcoal break-words">
                              {tour.title}
                            </span>
                            {!departsFromHub && (
                              <Badge tone="sand">
                                {isPl
                                  ? "Tylko z innego miasta"
                                  : "Other city only"}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate">
                            {tour.durationLabel} ·{" "}
                            {!start.isOnRequest && start.amount !== null
                              ? `${messages.pricing.from} ${formatPriceEur(start.amount, locale)}`
                              : messages.terminology.priceOnRequest}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={departsFromHub ? "mediterranean" : "outline"}
                          onClick={() => addTourToTrip(tour)}
                          data-testid={`tb-add-${tour.slug}`}
                          className="min-h-[44px] min-w-[76px] lg:min-h-0 lg:min-w-0 shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isPl ? "Dodaj" : "Add"}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right Column: Visual Day-by-Day Summary, Conditional Estimate & Quote Request */}
            <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              {/* Day-by-Day Itinerary Summary */}
              <div className="overflow-hidden rounded-[3px] border border-sand bg-linen/70">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-petrol px-4 py-4 sm:px-6 text-ivory">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                      {isPl ? "Krok 03 · Plan dzień po dniu" : "Step 03 · Day-by-Day Plan"}
                    </span>
                    <h2 className="mt-0.5 font-serif text-xl sm:text-2xl text-ivory">
                      {isPl ? "Przegląd planu" : "Itinerary Overview"}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-aqua">
                    <Users className="h-3.5 w-3.5" />
                    {isPl
                      ? `${adults}D${children > 0 ? ` · ${children}Dz` : ""}`
                      : `${adults}A${children > 0 ? ` · ${children}C` : ""}`}
                  </span>
                </div>

                <div className="p-4 sm:p-6 space-y-5">

                <div className="space-y-3 lg:max-h-[380px] lg:overflow-y-auto lg:pr-1">
                  {timelineByDate.map((day) => (
                    <div
                      key={day.dateIso}
                      className="rounded-[3px] border border-sand bg-ivory p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean">
                          {isPl ? "Dzień" : "Day"}{" "}
                          {String(day.dayNumber).padStart(2, "0")}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate">
                          <Calendar className="h-3 w-3 shrink-0" />
                          {formatDateLocalized(day.dateIso, locale)}
                        </span>
                      </div>

                      {day.entries.length === 0 ? (
                        <p className="mt-1.5 text-xs italic text-slate">
                          {isPl
                            ? `Wolny dzień wypoczynkowy w: ${activeCityMeta?.name}`
                            : `Free coastal / leisure day in ${activeCityMeta?.name}`}
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {day.entries.map(
                            ({ item, tour, isDayTwoContinuation }) => (
                              <li
                                key={`${item.id}-${isDayTwoContinuation ? "d2" : "d1"}`}
                                className="border-l-2 border-terracotta pl-2.5 text-xs"
                              >
                                <p className="font-semibold text-charcoal break-words">
                                  {tour.title}
                                </p>
                                <p className="text-slate">
                                  {isDayTwoContinuation
                                    ? isPl
                                      ? "Dzień 2 kontynuacja i wieczorny powrót nad morze"
                                      : "Day 2 continuation & evening return to coast"
                                    : `${tour.durationLabel} · ${messages.pricing.fromCityPrefix} ${
                                        getDepartureHubMeta(
                                          item.departureCitySlug,
                                          locale,
                                        )?.name ?? item.departureCitySlug
                                      }`}
                                </p>
                              </li>
                            ),
                          )}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>

                {/* Honest Trip Pricing Summary (powered by calculateTripSummaryTotal) */}
                <div
                  className="rounded-[3px] border border-sand bg-ivory p-4 space-y-3"
                  data-testid="tb-price-estimate"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                      {tripTotal.hasOnRequestItems &&
                      tripTotal.pricedSubtotal !== null
                        ? messages.pricing.partialEstimateLabel
                        : tb.tripSummaryTitle}
                    </span>
                    <Badge
                      tone={
                        hasBlockingIssues || tripTotal.hasOnRequestItems
                          ? "mediterranean"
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
                            : "Illustrative Subtotal"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate border-b border-sand/70 pb-2.5">
                    <span>
                      <strong className="text-charcoal">
                        {tb.departureCityLabel}:
                      </strong>{" "}
                      {activeCityMeta?.name}
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-charcoal">
                        {tb.travellersLabel}:
                      </strong>{" "}
                      {formatAdultsCount(adults, locale)}
                      {children > 0
                        ? `, ${formatChildrenCount(children, locale)}`
                        : ""}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-sm text-slate">
                      {isPl
                        ? "Dodaj wycieczki, aby zobaczyć zestawienie cen i orientacyjną sumę w EUR."
                        : "Add excursions to see itemised prices and calculate an illustrative subtotal where rates are published."}
                    </p>
                  ) : (
                    <>
                      {/* Itemised line summary */}
                      <ul className="space-y-1.5 text-xs">
                        {itemPriceRows.map((row) => (
                          <li
                            key={row.id}
                            className="flex items-baseline justify-between gap-2"
                          >
                            <span className="min-w-0 truncate text-charcoal/85">
                              <span className="font-mono text-[11px] text-slate mr-1.5">
                                {row.date}
                              </span>
                              {row.tourTitle}
                            </span>
                            <span className="shrink-0 font-mono font-medium text-charcoal">
                              {row.isOnRequest || row.amount === null ? (
                                <span className="text-mediterranean">
                                  {messages.tourCard.onRequest}
                                </span>
                              ) : (
                                formatPriceEur(row.amount, locale)
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="border-t border-sand pt-2.5 space-y-1.5">
                        {tripTotal.pricedItemCount > 0 &&
                        tripTotal.onRequestCount > 0 &&
                        tripTotal.pricedSubtotal !== null ? (
                          <>
                            <p className="font-serif text-xl sm:text-2xl font-semibold text-charcoal break-words">
                              {formatPriceEur(
                                tripTotal.pricedSubtotal,
                                locale,
                              )}{" "}
                              <span className="text-sm font-sans font-normal text-slate">
                                {isPl
                                  ? `(wycenione) + ${tripTotal.onRequestCount} na zapytanie`
                                  : `(priced items) + ${tripTotal.onRequestCount} ${tripTotal.onRequestCount === 1 ? "item" : "items"} on request`}
                              </span>
                            </p>
                            <p className="text-xs font-medium text-mediterranean leading-relaxed">
                              {messages.pricing.partialEstimateNote}
                            </p>
                          </>
                        ) : tripTotal.isCompleteTotal &&
                          tripTotal.pricedSubtotal !== null ? (
                          <p className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal break-words">
                            {formatPriceEur(tripTotal.pricedSubtotal, locale)}
                          </p>
                        ) : (
                          <p className="font-serif text-2xl font-semibold text-mediterranean">
                            {messages.terminology.priceOnRequest}
                          </p>
                        )}

                        <p className="text-xs text-slate leading-relaxed">
                          {hasBlockingIssues
                            ? isPl
                              ? "Rozwiąż powyższe uwagi dotyczące dat lub miast wyjazdu przed wysłaniem planu."
                              : "Resolve the schedule or availability notices above before relying on this summary."
                            : tripTotal.note ??
                              (isPl
                                ? `Orientacyjna suma dla: ${formatAdultsCount(adults, "pl")}${
                                    children > 0
                                      ? ` i ${formatChildrenCount(children, "pl")}`
                                      : ""
                                  } (${transportPreference === "private" ? "Transport VIP" : messages.terminology.sharedGroup}). Ostateczny harmonogram i ceny potwierdza lokalny organizator.`
                                : `Illustrative subtotal for ${adults} adult${adults > 1 ? "s" : ""}${
                                    children > 0
                                      ? ` & ${children} child${children > 1 ? "ren" : ""}`
                                      : ""
                                  } (${transportPreference === "private" ? "VIP Transport" : "Shared Group"}). Final schedule and pricing are confirmed by our local operator.`)}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                </div>
              </div>

              {/* Quote Submission Card */}
              <div
                ref={quoteSectionRef}
                id="tb-quote-section"
                className="scroll-mt-24 rounded-[4px] border border-sand bg-ivory p-4 sm:p-6"
              >
                {submittedQuote ? (
                  <div
                    className="space-y-4"
                    data-testid="tb-quote-confirmation"
                  >
                    <div className="flex items-center gap-2.5 text-olive">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em]">
                        {tb.customQuoteForm.successTitle}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl sm:text-2xl font-medium text-charcoal break-words">
                      {tb.customQuoteForm.referenceLabel}:{" "}
                      <span className="font-mono text-terracotta break-all">
                        {submittedQuote.reference}
                      </span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="mediterranean">
                        {messages.booking.statuses.pendingConfirmation}
                      </Badge>
                      <Badge tone="linen">
                        {formatToursCount(
                          submittedQuote.selectedTourSlugs.length,
                          locale,
                        )}
                      </Badge>
                    </div>
                    <p className="text-sm text-charcoal/85 leading-relaxed">
                      {isPl ? (
                        <>
                          Dziękujemy,{" "}
                          <strong>
                            {submittedQuote.leadTraveller.firstName}{" "}
                            {submittedQuote.leadTraveller.lastName}
                          </strong>
                          . Twoje zapytanie dotyczące wyjazdu z miasta{" "}
                          <strong>
                            {
                              getDepartureHubMeta(
                                submittedQuote.departureCitySlug,
                                "pl",
                              )?.name
                            }
                          </strong>{" "}
                          od dnia{" "}
                          <span className="font-mono">
                            {formatDateLocalized(
                              submittedQuote.preferredStartDate,
                              "pl",
                            )}
                          </span>{" "}
                          zostało zapisane lokalnie w tej przeglądarce jako
                          podgląd.
                        </>
                      ) : (
                        <>
                          Thank you,{" "}
                          <strong>
                            {submittedQuote.leadTraveller.firstName}{" "}
                            {submittedQuote.leadTraveller.lastName}
                          </strong>
                          . Your custom trip specification from{" "}
                          <strong>
                            {
                              getDepartureHubMeta(
                                submittedQuote.departureCitySlug,
                                "en",
                              )?.name
                            }
                          </strong>{" "}
                          starting{" "}
                          <span className="font-mono">
                            {formatDateLocalized(
                              submittedQuote.preferredStartDate,
                              "en",
                            )}
                          </span>{" "}
                          has been saved locally in this browser as a demo
                          preview.
                        </>
                      )}
                    </p>
                    <p className="rounded-[3px] border border-mediterranean/30 bg-linen/70 p-3 text-xs text-charcoal/85 leading-relaxed">
                      {tb.customQuoteForm.successBody}{" "}
                      {messages.brand.demoDisclaimer}
                    </p>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSubmittedQuote(null)}
                        className="min-h-[44px] lg:min-h-0 w-full sm:w-auto"
                      >
                        {isPl
                          ? "Zmień i wyślij ponownie"
                          : "Modify & Submit Another"}
                      </Button>
                      <LocaleLink
                        href="/tours"
                        className={buttonVariants({
                          variant: "mediterranean",
                          size: "sm",
                          className: "min-h-[44px] lg:min-h-0 w-full sm:w-auto",
                        })}
                      >
                        {messages.checkout.browseToursBtn}
                      </LocaleLink>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitQuote} className="space-y-4">
                    <div className="border-b border-sand pb-3">
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                        {isPl
                          ? "Krok 04 · Wycena indywidualna"
                          : "Step 04 · Concierge Quote"}
                      </span>
                      <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                        {tb.requestCustomQuoteBtn}
                      </h2>
                      <p className="mt-1 text-xs text-slate">
                        {isPl
                          ? "Zapisz zaplanowany program jako lokalne zapytanie w tej przeglądarce (żaden e-mail nie jest wysyłany do organizatora)."
                          : "Save your planned itinerary as a local demo quote preview in this browser (no email is sent to the operator)."}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="min-w-0">
                        <label
                          htmlFor="tb-first-name"
                          className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                        >
                          {messages.checkout.firstName} *
                        </label>
                        <input
                          id="tb-first-name"
                          type="text"
                          autoComplete="given-name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                        />
                        {formErrors["leadTraveller.firstName"] && (
                          <p className="mt-1 text-xs text-terracotta-hover">
                            {formErrors["leadTraveller.firstName"]}
                          </p>
                        )}
                      </div>

                      <div className="min-w-0">
                        <label
                          htmlFor="tb-last-name"
                          className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                        >
                          {messages.checkout.lastName} *
                        </label>
                        <input
                          id="tb-last-name"
                          type="text"
                          autoComplete="family-name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                        />
                        {formErrors["leadTraveller.lastName"] && (
                          <p className="mt-1 text-xs text-terracotta-hover">
                            {formErrors["leadTraveller.lastName"]}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="tb-email"
                        className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                      >
                        {messages.checkout.email} *
                      </label>
                      <input
                        id="tb-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                      />
                      {formErrors["leadTraveller.email"] && (
                        <p className="mt-1 text-xs text-terracotta-hover">
                          {formErrors["leadTraveller.email"]}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="min-w-0">
                        <label
                          htmlFor="tb-phone"
                          className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                        >
                          {messages.checkout.phone} *
                        </label>
                        <input
                          id="tb-phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+48 / +44…"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                        />
                        {formErrors["leadTraveller.phone"] && (
                          <p className="mt-1 text-xs text-terracotta-hover">
                            {formErrors["leadTraveller.phone"]}
                          </p>
                        )}
                      </div>

                      <div className="min-w-0">
                        <label
                          htmlFor="tb-whatsapp"
                          className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                        >
                          {messages.checkout.whatsapp}
                        </label>
                        <input
                          id="tb-whatsapp"
                          type="tel"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="min-h-[48px] w-full"
                      data-testid="tb-submit-quote"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>{tb.customQuoteForm.submitBtn}</span>
                    </Button>
                  </form>
                )}
              </div>

              {/* Previously Saved Browser Quotes */}
              {savedQuotes.length > 0 && (
                <div className="rounded-[4px] border border-sand bg-linen/60 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 shrink-0 text-mediterranean" />
                    <h3 className="font-serif text-lg font-medium text-charcoal">
                      {isPl
                        ? `Zapisane zapytania o wycenę (${savedQuotes.length})`
                        : `Your Saved Quote Requests (${savedQuotes.length})`}
                    </h3>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {savedQuotes.slice(0, 4).map((q) => (
                      <li
                        key={q.id ?? q.reference}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3 py-2"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-semibold text-charcoal break-all">
                            {q.reference}
                          </span>
                          <span className="ml-2 text-slate">
                            {messages.pricing.fromCityPrefix}{" "}
                            {
                              getDepartureHubMeta(q.departureCitySlug, locale)
                                ?.name
                            }{" "}
                            · {formatToursCount(q.selectedTourSlugs.length, locale)}
                          </span>
                        </div>
                        <Badge tone="mediterranean">
                          {isPl ? "Oczekuje" : "Pending"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>

          {/* Mobile & Tablet Sticky Bottom Bar (<1024px) */}
          {!isQuoteSectionVisible && (
            <div
              data-testid="tb-mobile-sticky-bar"
              className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(26,24,22,0.08)] backdrop-blur-sm lg:hidden"
            >
              <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block truncate font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                    {items.length === 0
                      ? isPl
                        ? "Własny plan podróży"
                        : "Custom Itinerary"
                      : `${formatToursCount(items.length, locale)} · ${
                          tripTotal.hasOnRequestItems
                            ? isPl
                              ? "Część."
                              : "Partial est."
                            : isPl
                              ? "Szac."
                              : "Est."
                        }`}
                  </span>
                  <span className="block truncate font-serif text-lg font-semibold leading-tight text-charcoal">
                    {items.length === 0
                      ? isPl
                        ? "Dodaj wycieczki"
                        : "Add excursions"
                      : tripTotal.pricedSubtotal !== null
                        ? `${formatPriceEur(tripTotal.pricedSubtotal, locale)}${
                            tripTotal.onRequestCount > 0
                              ? ` + ${tripTotal.onRequestCount} ${isPl ? "wyc." : "quote"}`
                              : ""
                          }`
                        : messages.terminology.priceOnRequest}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={scrollToQuoteForm}
                  data-testid="tb-mobile-sticky-submit"
                  className="min-h-[44px] shrink-0 px-3.5 sm:px-5 text-xs sm:text-sm"
                >
                  <span>
                    {submittedQuote
                      ? isPl
                        ? "Zobacz wycenę"
                        : "View quote"
                      : isPl
                        ? "Zapisz zapytanie"
                        : "Save quote request"}
                  </span>
                </Button>
              </div>
            </div>
          )}

          {/* Replace Excursion Modal */}
          <Modal
            isOpen={replaceTargetId !== null}
            onClose={() => setReplaceTargetId(null)}
            title={isPl ? "Zamień wycieczkę" : "Replace Excursion"}
            description={
              isPl
                ? "Wybierz inną wycieczkę dla tego dnia w planie."
                : "Choose a replacement excursion for this day slot."
            }
            size="lg"
          >
            <div className="max-h-[420px] space-y-2.5 overflow-y-auto">
              {tours.map((tour) => {
                const compatible =
                  tour.departureCitySlugs.includes(departureCitySlug);
                return (
                  <div
                    key={tour.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[3px] border border-sand bg-linen/50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-base font-medium text-charcoal break-words">
                        {tour.title}
                      </p>
                      <p className="text-xs text-slate flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />{" "}
                          {tour.durationLabel}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />{" "}
                          {compatible
                            ? isPl
                              ? `Wyjazd z: ${activeCityMeta?.name}`
                              : `Departs ${activeCityMeta?.name}`
                            : isPl
                              ? "Inne miasta"
                              : "Other cities"}
                        </span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={compatible ? "primary" : "outline"}
                      onClick={() =>
                        replaceTargetId &&
                        replaceTourItem(replaceTargetId, tour)
                      }
                      className="min-h-[44px] lg:min-h-0 w-full sm:w-auto shrink-0"
                    >
                      {isPl ? "Wybierz" : "Select"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
