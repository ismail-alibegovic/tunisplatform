"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import {
  ChevronDown,
  Clock,
  Flag,
  LocateFixed,
  MapPin,
  Moon,
  Navigation,
} from "lucide-react";
import type { ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { CheckpointType, TourCheckpoint } from "@/types/domain";

export interface CheckpointThumbnail {
  src: string;
  alt: string;
  caption?: string;
}

export interface ItineraryTimelineProps {
  checkpoints: TourCheckpoint[];
  durationDays: number;
  activeCheckpointId: string | null;
  selectionSource: "map" | "timeline" | null;
  activeDay: 1 | 2 | "all";
  onChangeActiveDay: (day: 1 | 2 | "all") => void;
  expandedIds: string[];
  onToggleExpanded: (checkpointId: string) => void;
  onSelectCheckpoint: (checkpointId: string) => void;
  onFocusOnMap: (checkpointId: string) => void;
  checkpointImagesById: Record<string, CheckpointThumbnail>;
}

const CHECKPOINT_TYPE_META: Record<
  CheckpointType,
  {
    labels: Record<ActiveLocale, string>;
    badgeClass: string;
    nodeClass: string;
    Icon: typeof MapPin;
  }
> = {
  departure: {
    labels: { en: "Departure", pl: "Wyjazd" },
    badgeClass:
      "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
    nodeClass: "border-mediterranean bg-mediterranean text-ivory",
    Icon: Navigation,
  },
  transit: {
    labels: { en: "Scenic Transit", pl: "Przejazd trasą" },
    badgeClass: "border-sand bg-linen text-slate",
    nodeClass: "border-sand bg-linen text-charcoal",
    Icon: Navigation,
  },
  attraction: {
    labels: { en: "Attraction Stop", pl: "Przystanek" },
    badgeClass: "border-terracotta/30 bg-terracotta/12 text-terracotta-hover",
    nodeClass: "border-terracotta bg-terracotta text-ivory",
    Icon: MapPin,
  },
  overnight: {
    labels: { en: "Overnight Camp", pl: "Nocleg na pustyni" },
    badgeClass: "border-charcoal bg-charcoal text-ivory",
    nodeClass: "border-charcoal bg-charcoal text-ivory",
    Icon: Moon,
  },
  return: {
    labels: { en: "Return", pl: "Powrót" },
    badgeClass:
      "border-mediterranean/30 bg-mediterranean/10 text-mediterranean",
    nodeClass: "border-mediterranean bg-ivory text-mediterranean",
    Icon: Flag,
  },
};

function formatCoordinates(coords: [number, number]): string {
  const [lat, lng] = coords;
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function ItineraryTimeline({
  checkpoints,
  durationDays,
  activeCheckpointId,
  selectionSource,
  activeDay,
  onChangeActiveDay,
  expandedIds,
  onToggleExpanded,
  onSelectCheckpoint,
  onFocusOnMap,
  checkpointImagesById,
}: ItineraryTimelineProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;

  const sortedCheckpoints = [...checkpoints].sort((a, b) => a.order - b.order);
  const isMultiDay =
    durationDays >= 2 || sortedCheckpoints.some((cp) => cp.day >= 2);

  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  // Scroll selected checkpoint gently into view when triggered from the map
  useEffect(() => {
    if (!activeCheckpointId || selectionSource !== "map") return;
    const timer = window.setTimeout(() => {
      itemRefs.current[activeCheckpointId]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeCheckpointId, selectionSource]);

  const visibleCheckpoints =
    !isMultiDay || activeDay === "all"
      ? sortedCheckpoints
      : sortedCheckpoints.filter((cp) => cp.day === activeDay);

  return (
    <section
      aria-label={
        isPl ? "Interaktywny harmonogram trasy" : "Interactive itinerary timeline"
      }
      data-testid="itinerary-timeline"
      className="space-y-4 sm:space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-sand pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
            {isPl ? "Przystanki na trasie" : "Route Checkpoints"}
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-medium text-charcoal">
            {td.itineraryTitle}
          </h2>
          <p className="mt-1 text-xs text-slate leading-relaxed">
            {isPl
              ? "Podane godziny są orientacyjne i mogą nieznacznie ulec zmianie w zależności od kolejności odbioru z hoteli oraz natężenia ruchu."
              : "Times shown are illustrative estimates and may shift slightly with hotel pickup sequence and seasonal traffic."}
          </p>
        </div>

        {!isMultiDay && (
          <span className="inline-flex items-center rounded-[2px] border border-sand bg-linen px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-charcoal self-start sm:self-auto">
            {isPl
              ? "Dzień 1 · Wycieczka jednodniowa"
              : "Day 1 · Single-Day Route"}
          </span>
        )}
      </div>

      {/* Sticky Day 1 / Day 2 / All Days tabs for 2-day tours */}
      {isMultiDay && (
        <div className="sticky top-[60px] z-20 -mx-4 px-4 py-2 bg-ivory/95 backdrop-blur-xs border-b border-sand/70 sm:static sm:mx-0 sm:p-0 sm:bg-transparent sm:border-b-0">
          <div
            role="tablist"
            aria-label={isPl ? "Dni wycieczki" : "Itinerary days"}
            className="grid grid-cols-3 sm:inline-flex rounded-[3px] border border-sand bg-linen p-1"
          >
            {[
              { key: 1 as const, label: isPl ? "Dzień 1" : "Day 1" },
              { key: 2 as const, label: isPl ? "Dzień 2" : "Day 2" },
              { key: "all" as const, label: isPl ? "Wszystkie dni" : "All Days" },
            ].map((tab) => {
              const selected = activeDay === tab.key;
              return (
                <button
                  key={String(tab.key)}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`timeline-day-tab-${tab.key}`}
                  onClick={() => onChangeActiveDay(tab.key)}
                  className={cn(
                    "inline-flex min-h-[44px] sm:min-h-0 items-center justify-center rounded-[2px] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer",
                    selected
                      ? "bg-charcoal text-ivory"
                      : "text-charcoal/80 hover:text-charcoal hover:bg-ivory/60",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ol className="relative space-y-4 before:absolute before:left-[15px] sm:before:left-[17px] before:top-4 before:bottom-4 before:w-px before:bg-sand">
        {visibleCheckpoints.map((cp) => {
          const meta = CHECKPOINT_TYPE_META[cp.type];
          const typeLabel = meta.labels[locale];
          const TypeIcon = meta.Icon;
          const isActive = activeCheckpointId === cp.id;
          const isExpanded = expandedIds.includes(cp.id);
          const thumb = cp.imageId ? checkpointImagesById[cp.imageId] : undefined;
          const isTransitLeg =
            cp.type === "departure" ||
            cp.type === "transit" ||
            cp.type === "return";

          const additionalNotes =
            cp.expandableNotes ??
            (cp.type === "attraction"
              ? isPl
                ? `Zaplanowany przystanek: ${cp.locationName}. Orientacyjna godzina (${cp.illustrativeTime}), czas trwania ok. ${formatMinutesLocalized(cp.durationMinutes, "pl")}.`
                : `Coordinated stop at ${cp.locationName}. Illustrative timing (${cp.illustrativeTime}) for approximately ${formatMinutesLocalized(cp.durationMinutes, "en")}.`
              : isPl
                ? `Odcinek trasy (${typeLabel.toLowerCase()}) w rejonie: ${cp.locationName}.`
                : `Scheduled ${typeLabel.toLowerCase()} segment along the ${cp.locationName} route.`);

          return (
            <li
              key={cp.id}
              ref={(el) => {
                itemRefs.current[cp.id] = el;
              }}
              data-testid={`checkpoint-${cp.id}`}
              aria-current={isActive ? "step" : undefined}
              className="relative pl-10 sm:pl-12"
            >
              {/* Numbered timeline node: 44x44 touch target wrapping visual 32px/36px badge */}
              <button
                type="button"
                onClick={() => onSelectCheckpoint(cp.id)}
                aria-label={
                  isPl
                    ? `Wybierz przystanek ${cp.order}: ${cp.title}`
                    : `Select checkpoint ${cp.order}: ${cp.title}`
                }
                className="absolute -left-1.5 sm:-left-1 top-2.5 sm:top-3 z-10 flex h-11 w-11 items-center justify-center cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border font-mono text-xs font-semibold transition-transform",
                    meta.nodeClass,
                    isActive &&
                      "ring-2 ring-terracotta ring-offset-2 ring-offset-ivory scale-105",
                  )}
                >
                  {String(cp.order).padStart(2, "0")}
                </span>
              </button>

              <div
                className={cn(
                  "rounded-[4px] border transition-colors min-w-0",
                  isActive
                    ? "border-terracotta bg-linen/95"
                    : isTransitLeg
                      ? "border-sand/85 bg-linen/45 hover:border-charcoal/30"
                      : "border-sand bg-ivory hover:border-charcoal/35",
                )}
              >
                <div className="p-3.5 sm:p-5">
                  <div className="flex flex-col gap-3.5 sm:gap-4 sm:flex-row">
                    {/* Representative thumbnail */}
                    {thumb && (
                      <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full sm:w-36 sm:shrink-0 overflow-hidden rounded-[3px] border border-sand bg-linen">
                        <Image
                          src={thumb.src}
                          alt={thumb.alt}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) calc(100vw - 88px), 144px"
                          className="object-cover"
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      {/* Top badges & illustrative timing */}
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                            meta.badgeClass,
                          )}
                        >
                          <TypeIcon className="h-3 w-3" strokeWidth={1.75} />
                          <span>{typeLabel}</span>
                        </span>

                        {isMultiDay && (
                          <span className="rounded-[2px] border border-sand bg-ivory px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-slate">
                            {isPl ? `Dzień ${cp.day}` : `Day ${cp.day}`}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-charcoal/85">
                          <Clock
                            className="h-3 w-3 text-terracotta shrink-0"
                            strokeWidth={1.75}
                          />
                          <span>
                            {cp.illustrativeTime} ·{" "}
                            {formatMinutesLocalized(cp.durationMinutes, locale)}
                          </span>
                        </span>
                      </div>

                      <h3 className="mt-2 font-serif text-lg sm:text-xl font-medium text-charcoal leading-snug">
                        {cp.title}
                      </h3>

                      <p className="mt-0.5 text-xs font-medium text-mediterranean">
                        {cp.locationName}
                      </p>

                      <p className="mt-2 text-[15px] sm:text-sm text-charcoal/85 leading-[1.6]">
                        {cp.summary}
                      </p>

                      {/* Bottom meta + 44px touch controls */}
                      <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between border-t border-sand/70 pt-3">
                        <span className="font-mono text-[11px] text-slate">
                          {formatCoordinates(cp.coordinates)}
                        </span>

                        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                          <button
                            type="button"
                            onClick={() => onToggleExpanded(cp.id)}
                            aria-expanded={isExpanded}
                            data-testid={`checkpoint-notes-toggle-${cp.id}`}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1 rounded-[3px] border border-sand bg-ivory px-2.5 py-2 sm:py-1 text-xs font-medium text-charcoal transition-colors hover:bg-linen cursor-pointer text-center"
                          >
                            <span>
                              {isExpanded
                                ? isPl
                                  ? "Ukryj szczegóły"
                                  : "Hide notes"
                                : isPl
                                  ? "Szczegóły przystanku"
                                  : "Visit notes"}
                            </span>
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 shrink-0 transition-transform",
                                isExpanded && "rotate-180",
                              )}
                              strokeWidth={1.75}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => onFocusOnMap(cp.id)}
                            data-testid={`focus-map-${cp.id}`}
                            className={cn(
                              "inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1 rounded-[3px] border px-2.5 py-2 sm:py-1 text-xs font-semibold transition-colors cursor-pointer text-center",
                              isActive
                                ? "border-terracotta bg-terracotta text-ivory"
                                : "border-mediterranean/35 bg-mediterranean/10 text-mediterranean hover:bg-mediterranean hover:text-ivory",
                            )}
                          >
                            <LocateFixed
                              className="h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.75}
                            />
                            <span>
                              {isPl ? "Pokaż na mapie" : "Focus on map"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expandable additional notes */}
                  {isExpanded && (
                    <div
                      data-testid={`checkpoint-notes-${cp.id}`}
                      className="mt-3.5 rounded-[3px] border border-sand bg-ivory/85 px-3.5 py-2.5 text-[14px] sm:text-sm text-charcoal/85 leading-[1.6]"
                    >
                      {additionalNotes}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
