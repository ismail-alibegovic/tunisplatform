"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Car, MapPin, Plus } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { DAY_COLOURS, dayColour, getItineraryDays } from "@/lib/itinerary";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import type { Attraction, RoadRoute, TourCheckpoint } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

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
  /** Guide entries for the places on this route. */
  attractions: Attraction[];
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
  attractions,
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
          className="rail-bleed mb-4 flex gap-2 overflow-x-auto sm:flex-wrap"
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
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-[15px] font-bold transition-colors",
                activeDay === day
                  ? "border-petrol bg-petrol text-ivory"
                  : "border-ink/15 hover:border-ink/40",
              )}
            >
              {day !== "all" && (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full ring-2 ring-ivory"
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
          const place = attractions.find(({ id }) => id === cp.attractionId);
          const photo =
            checkpointImagesById[cp.imageId ?? ""] ??
            checkpointImagesById[place?.coverImageId ?? ""];
          const notes = (place?.requirements ?? []).flatMap(
            (key) =>
              (copy.requirements as Record<string, string>)[key] ?? [],
          );
          const hasMore = Boolean(cp.expandableNotes || place);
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
              <div
                className={cn(
                  "-mx-3 grid grid-cols-[3.75rem_1fr] gap-x-3 rounded-[1.25rem] px-3 pt-2 transition-colors sm:grid-cols-[5rem_1fr] sm:gap-x-5",
                  active && "bg-paper ring-1 ring-sand",
                )}
              >
                {/* Time and rail */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onSelectCheckpoint(cp.id)}
                    aria-label={`${copy.selectStop} ${cp.order}: ${cp.title}`}
                    className={cn(
                      "min-h-11 cursor-pointer text-left text-lg font-extrabold tabular-nums tracking-[-0.04em] sm:text-2xl",
                      active ? "text-accent" : "text-ink hover:text-accent",
                    )}
                  >
                    {cp.illustrativeTime?.replace(/^0/, "")}
                  </button>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-1 top-13 w-[3px] rounded-full bg-ink/12"
                    style={
                      atHotel || cp.type === "transit"
                        ? undefined
                        : { background: multiDay ? dayColour(cp.day) : DAY_COLOURS[0] }
                    }
                  />
                </div>

                <div className="min-w-0 pb-2.5 pt-1.5 sm:pb-5">
                  <div
                    className={cn(
                      !atHotel &&
                        photo &&
                        "sm:grid sm:grid-cols-[1fr_13rem] sm:gap-5 lg:grid-cols-1 lg:gap-0 xl:grid-cols-[1fr_13rem] xl:gap-5",
                    )}
                  >
                    {/* First in the source, so the text of a phone flows around it. */}
                    {!atHotel && photo && (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        onClick={() => onFocusOnMap(cp.id)}
                        className="relative block cursor-pointer overflow-hidden rounded-2xl bg-linen max-sm:float-right max-sm:mb-1 max-sm:ml-3 max-sm:h-20 max-sm:w-24 sm:order-last sm:mt-1 sm:w-full sm:aspect-[5/4] lg:order-first lg:mb-4 lg:aspect-[2/1] xl:order-none xl:mb-0 xl:aspect-[5/4]"
                      >
                        <Image
                          src={photo.src}
                          alt=""
                          fill
                          sizes="(max-width: 639px) 96px, (min-width: 1024px) and (max-width: 1279px) 34vw, 208px"
                          className="object-cover"
                        />
                      </button>
                    )}
                    <div className="sm:min-w-0">
                      <h3 className="text-lg leading-[1.15] sm:text-[1.4rem]">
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
                          className="mt-1 flex items-center gap-1.5 text-sm tabular-nums text-slate"
                        >
                          <Car className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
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
                      <p className="mt-1.5 text-[15px] leading-snug sm:mt-2 sm:text-base sm:leading-relaxed">{cp.summary}</p>
                    </div>
                  </div>

                  {open && hasMore && (
                    <div
                      data-testid={`checkpoint-notes-${cp.id}`}
                      className="mt-3 space-y-2 border-l-2 border-terracotta pl-4 text-[15px] leading-relaxed"
                    >
                      {cp.expandableNotes && !(place && pickLocalized(place, locale).description.trim() === cp.expandableNotes.trim()) && <p>{cp.expandableNotes}</p>}
                      {place && <p>{pickLocalized(place, locale).description}</p>}
                      {notes.length > 0 && (
                        <p className="font-semibold">
                          {notes.map((n) => n.replace(/\.?$/, ".")).join(" ")}
                        </p>
                      )}
                      {place && (
                        <LocaleLink
                          href={`/guide/${place.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
                        >
                          {fill(copy.guideLink, { place: pickLocalized(place, locale).name })}
                        </LocaleLink>
                      )}
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap gap-x-6">
                    {hasMore && (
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
