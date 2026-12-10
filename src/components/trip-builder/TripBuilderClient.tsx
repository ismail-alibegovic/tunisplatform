"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
import { Modal } from "@/components/ui/Modal";
import { brandConfig } from "@/config/brand";
import {
  DEPARTURE_HUBS,
  EXPERIENCE_CATEGORIES,
  getDepartureHubMeta,
} from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  detectTripConflicts,
  getNextAvailableDates,
  isDateAvailableForTour,
  type PlannedTripItem,
  type TripConflictSuggestion,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import type { ExtendedCollection } from "@/lib/data";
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
  formatDisplayDate,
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

export function TripBuilderClient({
  tours,
  collections,
  departureCities,
  pickupLocations,
}: TripBuilderClientProps) {
  const searchParams = useSearchParams();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const tourBySlug = useMemo(
    () => new Map(tours.map((t) => [t.slug, t])),
    [tours],
  );

  // Determine initial parameters from URL query params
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
    urlCityParam && DEPARTURE_HUBS.some((h) => h.slug === urlCityParam)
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

  // Initial excursion items from ?tours= or ?collection=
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

  // Catalogue picker & swap modal state
  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [catalogCategory, setCatalogCategory] = useState<
    ExperienceCategorySlug | "all"
  >("all");
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  // Lead traveller & submission state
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

  // Build PlannedTripItems and run detectTripConflicts + calculateTripSummaryTotal
  const {
    conflicts,
    availabilityWarnings,
    cityMismatches,
    tripTotal,
    itemPriceRows,
  } = useMemo(() => {
    const planned: PlannedTripItem[] = [];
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

    // Codes already surfaced with rich suggestions by detectTripConflicts({ tours, referenceDate })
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

      planned.push({
        id: item.id,
        tourSlug: tour.slug,
        tourTitle: tour.title,
        date: item.assignedDate,
        durationDays: tour.durationDays,
        durationHours: tour.durationHours,
        departureCitySlug: item.departureCitySlug,
        departureTime: option?.schedule.departureTime,
        returnTime: option?.schedule.returnTime,
      });

      if (item.departureCitySlug !== departureCitySlug) {
        mismatches.push({
          itemId: item.id,
          tourTitle: tour.title,
          itemCity: item.departureCitySlug,
        });
      }

      const avail = isDateAvailableForTour(
        tour,
        item.assignedDate,
        item.departureCitySlug,
        referenceDate,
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
          reason: avail.reason ?? "Unavailable on selected date.",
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
    });
    const totalSummary = calculateTripSummaryTotal(pricedItems);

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
  ]);

  const hasBlockingIssues =
    conflicts.some((c) => c.severity === "error") ||
    availabilityWarnings.length > 0;
  const hasAnyWarning =
    conflicts.length > 0 ||
    availabilityWarnings.length > 0 ||
    cityMismatches.length > 0;

  // Build Day-by-Day timeline rows across tripDays + any item dates outside window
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
        .filter((entry): entry is { item: BuilderLineItem; tour: Tour; isDayTwoContinuation: boolean } =>
          Boolean(entry.tour),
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

  const handleSubmitQuote = (event: React.FormEvent) => {
    event.preventDefault();
    setFormErrors({});

    const selectedPickup = cityPickups.find((p) => p.id === selectedPickupId);
    const pickupText = [selectedPickup?.name, hotelName.trim()]
      .filter(Boolean)
      .join(" — ");

    const summaryLines = [
      `Transport preference: ${transportPreference === "private" ? "Private vehicle / boat" : "Shared small-group"}`,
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
    };

    const parsed = CustomTripRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        errs[key] = issue.message;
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
    getDepartureHubMeta(departureCitySlug);

  return (
    <div className="space-y-8">
      {/* Mode Switcher: Multi-Day Excursions vs Optional Private Transfer Enquiry */}
      <div
        role="tablist"
        aria-label="Trip planning mode"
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
          <span>Plan Multi-Day Excursions</span>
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
          <span>Private Transfer Enquiry</span>
          <span
            className={cn(
              "rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase",
              activeTab === "transfer"
                ? "bg-ivory/20 text-ivory"
                : "bg-ivory text-mediterranean",
            )}
          >
            On request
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
                    Schedule check (dates, seasons &amp; weekdays)
                  </p>
                  <h2 className="font-serif text-lg font-medium text-charcoal">
                    {hasBlockingIssues
                      ? "Schedule or Availability Issues Found"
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
                    Sync all excursions to {activeCityMeta?.name}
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
                        {conflict.severity === "error" ? "Action needed" : "Notice"}
                      </span>
                      {conflict.message}
                    </p>
                    {conflict.suggestions && conflict.suggestions.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                          One-click fix:
                        </span>
                        {conflict.suggestions.map((suggestion, sIdx) => (
                          <button
                            key={`${conflict.id}-sug-${sIdx}`}
                            type="button"
                            onClick={() => applyConflictSuggestion(suggestion)}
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
                      on <span className="font-mono">{warn.date}</span>:{" "}
                      {warn.reason}
                    </span>
                    {warn.nextAvailableDate && (
                      <button
                        type="button"
                        onClick={() =>
                          updateItemDate(warn.itemId, warn.nextAvailableDate!)
                        }
                        className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center rounded-[3px] border border-mediterranean/45 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-mediterranean hover:bg-ivory hover:text-terracotta cursor-pointer"
                      >
                        Move to {warn.nextAvailableDate}
                      </button>
                    )}
                  </li>
                ))}
                {cityMismatches.map((mm) => (
                  <li
                    key={`mm-${mm.itemId}`}
                    className="rounded-[3px] border border-sand/80 bg-ivory/85 p-3 break-words"
                  >
                    <strong>{mm.tourTitle}</strong> is currently set to depart
                    from{" "}
                    <span className="font-semibold">
                      {getDepartureHubMeta(mm.itemCity)?.name ?? mm.itemCity}
                    </span>{" "}
                    while your selected departure city is{" "}
                    <span className="font-semibold">
                      {activeCityMeta?.name}
                    </span>
                    .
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
          <section className="rounded-[4px] border border-sand bg-linen/65 p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                  Step 01 · Parameters
                </span>
                <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                  Departure City, Dates, Travellers &amp; Style
                </h2>
              </div>
              <Badge tone="ivory">{tripDays.length}-Day Window</Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Departure City */}
              <div className="min-w-0">
                <label
                  htmlFor="tb-departure-city"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  Departure City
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
                  {DEPARTURE_HUBS.map((city) => (
                    <option key={city.slug} value={city.slug}>
                      {city.name}
                      {city.isPrimary ? " (Primary Departure City)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Transport Preference */}
              <div className="min-w-0">
                <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                  Transport &amp; Pacing
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "shared", label: "Shared Group" },
                      { id: "private", label: "Private Vehicle" },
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
                  Arrival / Start Date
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
                  Departure / End Date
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

              {/* Adults & Children Steppers */}
              <div className="min-w-0">
                <label
                  htmlFor="tb-adults"
                  className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
                >
                  Adults (12+ yrs)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    disabled={adults <= 1}
                    aria-label="Decrease adults"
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
                        Math.min(30, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                    className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                  />
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(30, a + 1))}
                    disabled={adults >= 30}
                    aria-label="Increase adults"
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
                  Children (3–11 yrs)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    disabled={children <= 0}
                    aria-label="Decrease children"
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
                        Math.min(20, Math.max(0, Number(e.target.value) || 0)),
                      )
                    }
                    className="min-h-[44px] w-full min-w-0 flex-1 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-center font-mono text-base sm:text-sm font-medium text-charcoal"
                  />
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(20, c + 1))}
                    disabled={children >= 20}
                    aria-label="Increase children"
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
                  Pickup Zone ({activeCityMeta?.name})
                </label>
                <select
                  id="tb-pickup-zone"
                  value={selectedPickupId}
                  onChange={(e) => setSelectedPickupId(e.target.value)}
                  className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                >
                  <option value="">Any zone in {activeCityMeta?.name}</option>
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
                  Hotel / Riad / Marina Berth
                </label>
                <input
                  id="tb-hotel"
                  type="text"
                  placeholder="e.g. Iberostar Selection Kuriat Palace"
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
                  Target Total Budget (EUR)
                </label>
                <input
                  id="tb-budget"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  step={25}
                  value={targetBudgetEur}
                  onChange={(e) =>
                    setTargetBudgetEur(Math.max(50, Number(e.target.value) || 50))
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
                  Special Requests / Accessibility
                </label>
                <input
                  id="tb-requests"
                  type="text"
                  placeholder="Child seat, language guide, dietary needs…"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="mt-1.5 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                />
              </div>
            </div>

            {/* Interests Tags */}
            <div className="border-t border-sand pt-4">
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                Experience Interests
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {EXPERIENCE_CATEGORIES.map((cat) => {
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
                  Step 02 · Scheduled Excursions
                </span>
                <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                  Your Excursion Lineup ({items.length})
                </h2>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="inline-flex min-h-[44px] lg:min-h-0 items-center px-2 text-xs font-medium text-slate hover:text-terracotta cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="No excursions added yet"
                description="Pick excursions from the catalogue below to assign travel dates and run our schedule check (dates, seasons & weekdays)."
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

                  const avail = isDateAvailableForTour(
                    tour,
                    item.assignedDate,
                    item.departureCitySlug,
                    referenceDate,
                  );

                  const itemHasConflict = conflicts.some((c) =>
                    c.itemIds.includes(item.id),
                  );

                  const departsFromItemCity = tour.departureCitySlugs.includes(
                    item.departureCitySlug,
                  );
                  const priceCalc =
                    variant && departsFromItemCity
                      ? calculateBookingPrice({
                          priceRule: variant.priceRule,
                          adults,
                          children,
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
                              <Badge tone="terracotta">2-Day Sahara</Badge>
                            )}
                            {!avail.available && (
                              <Badge tone="terracotta">
                                {avail.statusLabel}
                              </Badge>
                            )}
                            {avail.available &&
                              !itemHasConflict &&
                              avail.status === "on-request" && (
                                <Badge tone="mediterranean">On request</Badge>
                              )}
                            {avail.available &&
                              !itemHasConflict &&
                              avail.status === "to-be-confirmed" && (
                                <Badge tone="linen">
                                  Availability to be confirmed
                                </Badge>
                              )}
                            {avail.available &&
                              !itemHasConflict &&
                              avail.status === "available" && (
                                <Badge tone="olive">
                                  Schedule check passed
                                </Badge>
                              )}
                          </div>
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="block font-serif text-lg sm:text-xl font-medium text-charcoal hover:text-terracotta break-words"
                          >
                            {tour.title}
                          </Link>
                          <p className="text-xs text-slate">
                            {tour.durationLabel}
                            {option
                              ? ` · Departs ${option.schedule.departureTime} · Returns ${option.schedule.returnTime}`
                              : ""}
                          </p>
                        </div>

                        <div className="sm:text-right shrink-0">
                          {priceCalc &&
                          !priceCalc.isOnRequest &&
                          priceCalc.total !== null ? (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:block">
                              <span className="font-serif text-lg font-semibold text-charcoal">
                                {formatPrice(
                                  priceCalc.total,
                                  priceCalc.currency,
                                )}
                              </span>
                              <span className="text-[11px] text-slate sm:block">
                                {variant?.title}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-mediterranean">
                              On request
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
                              Move to Day
                            </label>
                            <select
                              id={`item-day-${item.id}`}
                              value={item.assignedDate}
                              onChange={(e) =>
                                updateItemDate(item.id, e.target.value)
                              }
                              aria-label={`Move ${tour.title} to day`}
                              data-testid={`tb-item-move-day-${item.tourSlug}`}
                              className="mt-1 w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-2.5 py-2 lg:py-1.5 text-base sm:text-xs text-charcoal"
                            >
                              {timelineByDate.map((day) => (
                                <option key={day.dateIso} value={day.dateIso}>
                                  Day {String(day.dayNumber).padStart(2, "0")} ·{" "}
                                  {formatDisplayDate(day.dateIso)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-4 min-w-0">
                            <label
                              htmlFor={`item-date-${item.id}`}
                              className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                            >
                              Assigned Date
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
                              Departure City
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
                              {DEPARTURE_HUBS.map((h) => (
                                <option key={h.slug} value={h.slug}>
                                  {h.name}
                                  {!tour.departureCitySlugs.includes(h.slug)
                                    ? " (Not supported)"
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
                              aria-label="Move excursion up"
                              title="Move up"
                              data-testid={`tb-item-move-up-${item.tourSlug}`}
                              className="inline-flex h-11 min-w-[44px] lg:h-8 lg:min-w-[32px] items-center justify-center gap-1 rounded-[3px] border border-sand bg-ivory px-2.5 lg:px-2 text-xs font-medium text-charcoal disabled:opacity-40 hover:bg-linen cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                              <span className="lg:hidden">Up</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => moveTourItem(idx, 1)}
                              disabled={idx === items.length - 1}
                              aria-label="Move excursion down"
                              title="Move down"
                              data-testid={`tb-item-move-down-${item.tourSlug}`}
                              className="inline-flex h-11 min-w-[44px] lg:h-8 lg:min-w-[32px] items-center justify-center gap-1 rounded-[3px] border border-sand bg-ivory px-2.5 lg:px-2 text-xs font-medium text-charcoal disabled:opacity-40 hover:bg-linen cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                              <span className="lg:hidden">Down</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReplaceTargetId(item.id)}
                              aria-label={`Replace ${tour.title}`}
                              title="Replace excursion"
                              data-testid={`tb-item-replace-${item.tourSlug}`}
                              className="inline-flex h-11 lg:h-8 items-center justify-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-3 lg:px-2.5 text-xs font-medium text-charcoal hover:bg-linen cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                              <span>Swap</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTourItem(item.id)}
                              aria-label={`Remove ${tour.title}`}
                              title="Remove excursion"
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
                Add to Itinerary
              </span>
              <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                Available Tunisia Excursions ({filteredCatalogTours.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-7 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" />
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search El Jem, Kuriat, Sahara, quad…"
                  aria-label="Search excursions to add"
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
                  aria-label="Filter excursions by category"
                  className="w-full min-w-0 max-w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm text-charcoal"
                >
                  <option value="all">All categories</option>
                  {EXPERIENCE_CATEGORIES.map((c) => (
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
                          <Badge tone="sand">Other city only</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate">
                        {tour.durationLabel} ·{" "}
                        {!start.isOnRequest && start.amount !== null
                          ? `From ${formatPrice(start.amount, start.currency)}`
                          : "Price on request"}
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
                      <span>Add</span>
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
          <div className="rounded-[4px] border border-sand bg-linen p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3.5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                  Step 03 · Day-by-Day Plan
                </span>
                <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                  Itinerary Overview
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-slate">
                <Users className="h-3.5 w-3.5 text-mediterranean" />
                {adults}A{children > 0 ? ` · ${children}C` : ""}
              </span>
            </div>

            <div className="space-y-3 lg:max-h-[380px] lg:overflow-y-auto lg:pr-1">
              {timelineByDate.map((day) => (
                <div
                  key={day.dateIso}
                  className="rounded-[3px] border border-sand bg-ivory p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean">
                      Day {String(day.dayNumber).padStart(2, "0")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {formatDisplayDate(day.dateIso)}
                    </span>
                  </div>

                  {day.entries.length === 0 ? (
                    <p className="mt-1.5 text-xs italic text-slate">
                      Free coastal / leisure day in {activeCityMeta?.name}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {day.entries.map(({ item, tour, isDayTwoContinuation }) => (
                        <li
                          key={`${item.id}-${isDayTwoContinuation ? "d2" : "d1"}`}
                          className="border-l-2 border-terracotta pl-2.5 text-xs"
                        >
                          <p className="font-semibold text-charcoal break-words">
                            {tour.title}
                          </p>
                          <p className="text-slate">
                            {isDayTwoContinuation
                              ? "Day 2 continuation & evening return to coast"
                              : `${tour.durationLabel} · From ${
                                  getDepartureHubMeta(item.departureCitySlug)
                                    ?.name ?? item.departureCitySlug
                                }`}
                          </p>
                        </li>
                      ))}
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
                  {tripTotal.hasOnRequestItems && tripTotal.pricedSubtotal !== null
                    ? "Partial Estimate"
                    : "Trip Price Summary"}
                </span>
                <Badge
                  tone={
                    hasBlockingIssues || tripTotal.hasOnRequestItems
                      ? "mediterranean"
                      : "olive"
                  }
                >
                  {hasBlockingIssues
                    ? "Check Schedule First"
                    : tripTotal.hasOnRequestItems
                      ? "Operator Quote Required"
                      : "Illustrative Subtotal"}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate border-b border-sand/70 pb-2.5">
                <span>
                  <strong className="text-charcoal">Departure city:</strong>{" "}
                  {activeCityMeta?.name}
                </span>
                <span>·</span>
                <span>
                  <strong className="text-charcoal">Travellers:</strong>{" "}
                  {adults} adult{adults === 1 ? "" : "s"}
                  {children > 0
                    ? `, ${children} child${children === 1 ? "" : "ren"}`
                    : ""}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-slate">
                  Add excursions to see itemised prices and calculate an
                  illustrative subtotal where rates are published.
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
                              On request
                            </span>
                          ) : (
                            formatPrice(row.amount, row.currency)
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
                          {formatPrice(
                            tripTotal.pricedSubtotal,
                            tripTotal.currency,
                          )}{" "}
                          <span className="text-sm font-sans font-normal text-slate">
                            (priced items) + {tripTotal.onRequestCount}{" "}
                            {tripTotal.onRequestCount === 1 ? "item" : "items"}{" "}
                            on request
                          </span>
                        </p>
                        <p className="text-xs font-medium text-mediterranean leading-relaxed">
                          Partial estimate — final total requires operator
                          quote.
                        </p>
                      </>
                    ) : tripTotal.isCompleteTotal &&
                      tripTotal.pricedSubtotal !== null ? (
                      <p className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal break-words">
                        {formatPrice(
                          tripTotal.pricedSubtotal,
                          tripTotal.currency,
                        )}
                      </p>
                    ) : (
                      <p className="font-serif text-2xl font-semibold text-mediterranean">
                        Price on request
                      </p>
                    )}

                    <p className="text-xs text-slate leading-relaxed">
                      {hasBlockingIssues
                        ? "Resolve the schedule or availability notices above before relying on this summary."
                        : tripTotal.note ??
                          `Illustrative subtotal for ${adults} adult${adults > 1 ? "s" : ""}${
                            children > 0
                              ? ` & ${children} child${children > 1 ? "ren" : ""}`
                              : ""
                          } (${transportPreference}). Final schedule and pricing are confirmed by our local operator.`}
                    </p>
                  </div>
                </>
              )}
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
                    Demo Quote Request Saved
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-medium text-charcoal break-words">
                  Reference:{" "}
                  <span className="font-mono text-terracotta break-all">
                    {submittedQuote.reference}
                  </span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="mediterranean">
                    Pending Operator Confirmation
                  </Badge>
                  <Badge tone="linen">
                    {submittedQuote.selectedTourSlugs.length} Excursions
                  </Badge>
                </div>
                <p className="text-sm text-charcoal/85 leading-relaxed">
                  Thank you,{" "}
                  <strong>
                    {submittedQuote.leadTraveller.firstName}{" "}
                    {submittedQuote.leadTraveller.lastName}
                  </strong>
                  . Your custom trip specification from{" "}
                  <strong>
                    {getDepartureHubMeta(submittedQuote.departureCitySlug)?.name}
                  </strong>{" "}
                  starting{" "}
                  <span className="font-mono">
                    {submittedQuote.preferredStartDate}
                  </span>{" "}
                  has been saved locally in this browser as a demo preview.
                </p>
                <p className="rounded-[3px] border border-mediterranean/30 bg-linen/70 p-3 text-xs text-charcoal/85 leading-relaxed">
                  <strong>Local demo preview only:</strong> No email or message
                  has been sent, and no excursion has been reserved with our
                  local operator. {brandConfig.demoDisclaimer}
                </p>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSubmittedQuote(null)}
                    className="min-h-[44px] lg:min-h-0 w-full sm:w-auto"
                  >
                    Modify &amp; Submit Another
                  </Button>
                  <Link
                    href="/tours"
                    className={buttonVariants({
                      variant: "mediterranean",
                      size: "sm",
                      className: "min-h-[44px] lg:min-h-0 w-full sm:w-auto",
                    })}
                  >
                    Browse Individual Tours
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuote} className="space-y-4">
                <div className="border-b border-sand pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                    Step 04 · Concierge Quote
                  </span>
                  <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                    Request Operator Quote
                  </h2>
                  <p className="mt-1 text-xs text-slate">
                    Save your planned itinerary as a local demo quote preview in
                    this browser (no email is sent to the operator).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="tb-first-name"
                      className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate"
                    >
                      First Name *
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
                      Last Name *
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
                    Email Address *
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
                      Phone / Mobile *
                    </label>
                    <input
                      id="tb-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+44 7700 900112"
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
                      WhatsApp (Optional)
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
                  <span>Request Custom Trip Quote</span>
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
                  Your Saved Quote Requests ({savedQuotes.length})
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
                        From {getDepartureHubMeta(q.departureCitySlug)?.name} ·{" "}
                        {q.selectedTourSlugs.length} tours
                      </span>
                    </div>
                    <Badge tone="mediterranean">Pending</Badge>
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
                  ? "Custom Itinerary"
                  : `${items.length} Excursion${items.length === 1 ? "" : "s"} · ${
                      tripTotal.hasOnRequestItems ? "Partial est." : "Est."
                    }`}
              </span>
              <span className="block truncate font-serif text-lg font-semibold leading-tight text-charcoal">
                {items.length === 0
                  ? "Add excursions"
                  : tripTotal.pricedSubtotal !== null
                    ? `${formatPrice(tripTotal.pricedSubtotal, tripTotal.currency)}${
                        tripTotal.onRequestCount > 0
                          ? ` + ${tripTotal.onRequestCount} quote`
                          : ""
                      }`
                    : "Price on request"}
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
              <span>{submittedQuote ? "View quote" : "Save quote request"}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Replace Excursion Modal */}
      <Modal
        isOpen={replaceTargetId !== null}
        onClose={() => setReplaceTargetId(null)}
        title="Replace Excursion"
        description="Choose a replacement excursion for this day slot."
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
                      <Clock className="h-3 w-3 shrink-0" /> {tour.durationLabel}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" />{" "}
                      {compatible
                        ? `Departs ${activeCityMeta?.name}`
                        : "Other cities"}
                    </span>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={compatible ? "primary" : "outline"}
                  onClick={() =>
                    replaceTargetId && replaceTourItem(replaceTargetId, tour)
                  }
                  className="min-h-[44px] lg:min-h-0 w-full sm:w-auto shrink-0"
                >
                  Select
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
