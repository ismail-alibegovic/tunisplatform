import {
  Accessibility,
  BedDouble,
  Car,
  Clock,
  Compass,
  Globe,
  MapPin,
  Sunrise,
  Sunset,
  Users,
  Utensils,
} from "lucide-react";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { formatDuration } from "@/lib/utils";
import type {
  PickupLocation,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";

export interface QuickFactsProps {
  tour: Tour;
  activeOption: TourDepartureOption;
  activeVariant: TourVariant;
  pickupLocations: PickupLocation[];
}

function inferMealsLabel(tour: Tour): string {
  const includedText = tour.included.join(" ").toLowerCase();
  const hasBreakfast = includedText.includes("breakfast");
  const hasLunch = includedText.includes("lunch") || includedText.includes("bbq");
  const hasDinner = includedText.includes("dinner");

  if (hasBreakfast && hasLunch && hasDinner) {
    return "Breakfast, lunch & dinner included";
  }
  if (hasLunch && hasDinner) {
    return "Lunch & camp dinner included";
  }
  if (hasLunch) {
    return "Lunch included (see Inclusions)";
  }
  if (
    includedText.includes("tea") ||
    includedText.includes("refreshment") ||
    includedText.includes("water")
  ) {
    return "Light refreshments / mint tea included";
  }
  return "Meals not included (free time stops)";
}

function inferTourTypeLabel(tour: Tour): string {
  const hasGroup = tour.tourTypes.includes("group");
  const hasPrivate = tour.tourTypes.includes("private");
  if (hasGroup && hasPrivate) {
    return "Shared Group or Private Option";
  }
  if (hasPrivate) {
    return "Private Excursion";
  }
  return "Shared Small-Group Excursion";
}

function inferAccessibilityLabel(tour: Tour): string {
  const difficultyLabels: Record<Tour["difficulty"], string> = {
    easy: "Easy pace",
    moderate: "Moderate walking",
    active: "Active outdoor",
  };
  const base = difficultyLabels[tour.difficulty];
  const notesText = tour.goodToKnow.join(" ").toLowerCase();
  if (notesText.includes("uneven") || notesText.includes("stair")) {
    return `${base} · Uneven historic stone/stairs`;
  }
  if (notesText.includes("swim") || notesText.includes("ladder")) {
    return `${base} · Boarding steps / sea swim`;
  }
  return `${base} · Check notes for mobility access`;
}

export function QuickFacts({
  tour,
  activeOption,
  activeVariant,
  pickupLocations,
}: QuickFactsProps) {
  const languagesList = Array.from(
    new Set([...activeVariant.languages, ...tour.languages]),
  ).join(", ");

  const pickupSummary =
    pickupLocations.length > 0
      ? `Hotel / zone pickup in ${activeOption.cityName} (${pickupLocations.length} zone${pickupLocations.length > 1 ? "s" : ""})`
      : `Central meeting & hotel pickup in ${activeOption.cityName}`;

  const transportLabel =
    activeVariant.vehicleLabel ??
    (tour.category === "mediterranean-coastal"
      ? "Marine vessel + hotel transfer"
      : "Air-conditioned tour vehicle");

  const mealsLabel = inferMealsLabel(tour);
  const tourTypeLabel = inferTourTypeLabel(tour);
  const accessibilityLabel = inferAccessibilityLabel(tour);
  const suitableLabel = tour.familyFriendly
    ? "Families, couples & cultural travellers"
    : "Adults & active outdoor travellers";

  const isTwoDay =
    tour.durationDays >= 2 || activeOption.schedule.overnightIncluded;

  const facts = [
    {
      label: "Duration",
      value:
        tour.durationLabel ||
        formatDuration(
          activeOption.schedule.durationHours,
          activeOption.schedule.durationDays,
        ),
      Icon: Clock,
      mono: true,
    },
    {
      label: "Departure Time",
      value: activeOption.schedule.pickupWindowStart
        ? `${activeOption.schedule.departureTime} (Pickup ${activeOption.schedule.pickupWindowStart}–${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime})`
        : activeOption.schedule.departureTime,
      Icon: Sunrise,
      mono: true,
    },
    {
      label: "Estimated Return",
      value: activeOption.schedule.returnTime,
      Icon: Sunset,
      mono: true,
    },
    {
      label: "Pickup Method",
      value: pickupSummary,
      Icon: MapPin,
      mono: false,
    },
    {
      label: "Tour Type",
      value: tourTypeLabel,
      Icon: Compass,
      mono: false,
    },
    {
      label: "Transport",
      value: transportLabel,
      Icon: Car,
      mono: false,
    },
    {
      label: "Guide Languages",
      value: languagesList,
      Icon: Globe,
      mono: false,
    },
    {
      label: "Meals",
      value: mealsLabel,
      Icon: Utensils,
      mono: false,
    },
    ...(isTwoDay
      ? [
          {
            label: "Overnight Accommodation",
            value: "1 night Sahara desert camp / oasis lodge (2-day route)",
            Icon: BedDouble,
            mono: false,
          },
        ]
      : []),
    {
      label: "Accessibility & Pace",
      value: accessibilityLabel,
      Icon: Accessibility,
      mono: false,
    },
    {
      label: "Suitable Travellers",
      value: suitableLabel,
      Icon: Users,
      mono: false,
    },
  ];

  return (
    <section
      aria-label="Quick facts"
      data-testid="quick-facts"
      className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-sand pb-3.5 sm:pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
            Operational Summary · From {activeOption.cityName}
          </p>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal">
            Key Excursion Facts
          </h2>
        </div>
        <VerificationBadge status={tour.verificationStatus} />
      </div>

      {/* Clean 2-column grid on mobile and up */}
      <dl className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-4 sm:gap-x-6 sm:gap-y-4">
        {facts.map((fact) => {
          const Icon = fact.Icon;
          return (
            <div
              key={fact.label}
              className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3 min-w-0"
            >
              {/* Desktop icon box */}
              <div className="hidden sm:flex mt-0.5 h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-mediterranean">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>

              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                  <Icon
                    className="h-3.5 w-3.5 shrink-0 text-mediterranean sm:hidden"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{fact.label}</span>
                </dt>
                <dd
                  className={
                    fact.mono
                      ? "mt-0.5 font-mono text-[13px] font-medium text-charcoal leading-snug break-words"
                      : "mt-0.5 text-[13px] sm:text-sm font-medium text-charcoal leading-snug break-words"
                  }
                >
                  {fact.value}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
