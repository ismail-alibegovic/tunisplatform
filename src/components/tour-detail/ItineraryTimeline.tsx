"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { MapPin, Plus } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { DAY_COLOURS, dayColour, getItineraryDays } from "@/lib/itinerary";
import { getPageCopy } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import type { RoadRoute, TourCheckpoint } from "@/types/domain";

export interface CheckpointThumbnail {
  src: string;
  alt: string;
  caption?: string;
}

export type ItineraryDay = number | "all";

export interface ItineraryTimelineProps {
  checkpoints: TourCheckpoint[];
  /** Road legs between these stops, when the route follows real roads. */
  road?: RoadRoute;
  durationDays: number;
  activeCheckpointId: string | null;
  selectionSource: "map" | "timeline" | null;
  activeDay: ItineraryDay;
  onChangeActiveDay: (day: ItineraryDay) => void;
  expandedIds: string[];
  onToggleExpanded: (checkpointId: string) => void;
  onSelectCheckpoint: (checkpointId: string) => void;
  onFocusOnMap: (checkpointId: string) => void;
  checkpointImagesById: Record<string, CheckpointThumbnail>;
}

export function ItineraryTimeline({
  checkpoints,
  road,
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
  const copy = getPageCopy(locale).detail;
  const multiDay = durationDays > 1;
  const legs =
    road?.legs.length === checkpoints.length - 1 ? road.legs : undefined;
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (!activeCheckpointId || selectionSource !== "map") return;
    const timer = window.setTimeout(() => {
      itemRefs.current[activeCheckpointId]?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "nearest",
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeCheckpointId, selectionSource]);

  const visible =
    !multiDay || activeDay === "all"
      ? checkpoints
      : checkpoints.filter((cp) => cp.day === activeDay);

  return (
    <section
      aria-label={messages.tourDetail.itineraryTitle}
      data-testid="itinerary-timeline"
    >
      {multiDay && (
        <div
          role="tablist"
          aria-label={messages.tourDetail.itineraryTitle}
          className="mb-4 flex flex-wrap gap-x-6 gap-y-1"
        >
          {(
            [
              ...getItineraryDays(durationDays).map(
                (day) => [day, `${copy.day} ${day}`] as const,
              ),
              ["all", durationDays === 2 ? copy.bothDays : copy.allDays],
            ] as const
          ).map(([day, label]) => (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={activeDay === day}
              data-testid={`timeline-day-tab-${day}`}
              onClick={() => onChangeActiveDay(day)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 text-xl tracking-[-0.03em]",
                activeDay === day
                  ? "font-extrabold underline decoration-terracotta decoration-[3px] underline-offset-[7px]"
                  : "font-semibold text-slate hover:text-ink",
              )}
            >
              {day !== "all" && (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full"
                  style={{ background: dayColour(day) }}
                />
              )}
              {label}
            </button>
          ))}
        </div>
      )}

      <ol>
        {visible.map((cp, i) => {
          const active = activeCheckpointId === cp.id;
          const open = expandedIds.includes(cp.id);
          const photo = cp.imageId
            ? checkpointImagesById[cp.imageId]
            : undefined;
          const atHotel = cp.type === "departure" || cp.type === "return";
          const leg = legs?.[checkpoints.indexOf(cp) - 1];
          const newDay =
            multiDay &&
            activeDay === "all" &&
            (i === 0 || visible[i - 1].day !== cp.day);

          return (
            <li
              key={cp.id}
              ref={(el) => {
                itemRefs.current[cp.id] = el;
              }}
              data-testid={`checkpoint-${cp.id}`}
              aria-current={active ? "step" : undefined}
            >
              {newDay && (
                <p className="pb-3 pt-6 text-xl font-extrabold first:pt-0">
                  {copy.day} {cp.day}
                </p>
              )}
              <div className="grid grid-cols-[4.25rem_1fr] gap-x-4 sm:grid-cols-[5.5rem_1fr] sm:gap-x-6">
                {/* Time and rail */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onSelectCheckpoint(cp.id)}
                    aria-label={`${copy.selectStop} ${cp.order}: ${cp.title}`}
                    className={cn(
                      "min-h-11 cursor-pointer text-left text-xl font-extrabold tabular-nums tracking-[-0.04em] sm:text-2xl",
                      active ? "text-accent" : "text-ink hover:text-accent",
                    )}
                  >
                    {cp.illustrativeTime.replace(/^0/, "")}
                  </button>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-1 top-14 w-[5px] rounded-full bg-ink/12"
                    style={
                      atHotel || cp.type === "transit"
                        ? undefined
                        : { background: multiDay ? dayColour(cp.day) : DAY_COLOURS[0] }
                    }
                  />
                </div>

                <div
                  className={cn(
                    "min-w-0 border-b border-sand pb-7 pt-1.5",
                    i === visible.length - 1 && "border-b-0",
                  )}
                >
                  <div
                    className={cn(
                      !atHotel &&
                        photo &&
                        "sm:grid sm:grid-cols-[1fr_11rem] sm:gap-6",
                    )}
                  >
                    <div>
                      <h3 className="text-xl leading-[1.15] sm:text-[1.4rem]">
                        {cp.title}
                      </h3>
                      <p className="mt-1 text-[15px] text-slate">
                        {cp.locationName}
                        {!atHotel &&
                          cp.durationMinutes > 0 &&
                          ` · ${cp.type === "overnight" ? copy.overnight : formatMinutesLocalized(cp.durationMinutes, locale)}`}
                      </p>
                      {leg && leg.km >= 1 && (
                        <p
                          data-testid={`checkpoint-leg-${cp.id}`}
                          className="mt-1 text-[15px] font-semibold tabular-nums text-slate"
                        >
                          {copy.legDrive
                            .replace("{km}", String(Math.round(leg.km)))
                            .replace(
                              "{time}",
                              formatMinutesLocalized(
                                Math.max(5, Math.round(leg.minutes / 5) * 5),
                                locale,
                              ),
                            )}
                        </p>
                      )}
                      <p className="mt-2 leading-relaxed">{cp.summary}</p>
                    </div>
                    {!atHotel && photo && (
                      <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-xl bg-linen sm:mt-1 sm:aspect-square">
                        <Image
                          src={photo.src}
                          alt={photo.alt}
                          fill
                          sizes="(max-width: 639px) 80vw, 176px"
                          className="object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {open && cp.expandableNotes && (
                    <p
                      data-testid={`checkpoint-notes-${cp.id}`}
                      className="mt-3 border-l-4 border-terracotta pl-4 leading-relaxed"
                    >
                      {cp.expandableNotes}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-6">
                    {cp.expandableNotes && (
                      <button
                        type="button"
                        onClick={() => onToggleExpanded(cp.id)}
                        aria-expanded={open}
                        data-testid={`checkpoint-notes-toggle-${cp.id}`}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[15px] font-bold hover:text-accent"
                      >
                        <Plus
                          className={cn(
                            "h-4 w-4 text-accent transition-transform",
                            open && "rotate-45",
                          )}
                          strokeWidth={2.5}
                        />
                        {open ? copy.lessStop : copy.moreStop}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onFocusOnMap(cp.id)}
                      data-testid={`focus-map-${cp.id}`}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[15px] font-bold hover:text-accent"
                    >
                      <MapPin className="h-4 w-4 text-accent" />
                      {copy.onMap}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
