"use client";

import { useEffect, useRef } from "react";
import { CalendarDays } from "lucide-react";
import { MonthCalendar } from "@/components/ui/MonthCalendar";
import type { ActiveLocale } from "@/config/locales";
import { tripEndDate } from "@/lib/circuitSeason";
import { tx } from "@/lib/i18n/catalog";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { cn, parseIsoDate } from "@/lib/utils";

const PANEL_ID = "booking-calendar";

/** The chosen date as a field; pressing it opens the calendar. */
export function BookingDateButton({
  locale,
  label,
  value,
  invalid = false,
  open,
  onToggle,
  id = "booking",
  empty = "\u00a0",
}: {
  locale: ActiveLocale;
  label: string;
  /** ISO date, or "" until the browser's today is known. */
  value: string;
  invalid?: boolean;
  open: boolean;
  onToggle: () => void;
  /** Names the field and the calendar it opens. */
  id?: string;
  /** Shown while no day is chosen. */
  empty?: string;
}) {
  const known = parseIsoDate(value) !== null;
  return (
    <button
      type="button"
      data-testid={`${id}-date-button`}
      data-date={value || undefined}
      aria-expanded={open}
      aria-controls={open ? `${id}-calendar` : undefined}
      aria-label={`${label}: ${known ? formatDateLocalized(value, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : empty}`}
      onClick={onToggle}
      className={cn(
        "field mt-1 flex cursor-pointer items-center justify-between gap-2 text-left",
        open && "border-petrol",
        invalid && "border-terracotta",
      )}
    >
      <span className="truncate font-semibold">
        {known ? formatDateLocalized(value, locale, { weekday: "short", day: "numeric", month: "short" }) : empty}
      </span>
      <CalendarDays className="h-[18px] w-[18px] shrink-0 text-accent" aria-hidden />
    </button>
  );
}

/**
 * The days this excursion leaves on. Beside the page it lies over the card, so
 * nothing below moves; in the phone's sheet it opens in the flow and is brought
 * into view.
 */
export function BookingCalendar({
  locale,
  dates,
  value,
  durationDays,
  inSheet,
  onSelect,
  onClose,
}: {
  locale: ActiveLocale;
  dates: readonly string[];
  value: string;
  durationDays: number;
  inSheet: boolean;
  onSelect: (iso: string) => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const node = panel.current;
    node?.querySelector<HTMLButtonElement>("[data-iso][tabindex='0']")?.focus({ preventScroll: true });
    if (inSheet) node?.scrollIntoView({ block: "nearest" });
    // A press anywhere else puts it away; the field itself closes it by its own click.
    const outside = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!node?.contains(target) && !target.closest("[data-testid='booking-date-button']")) close.current();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [inSheet]);

  const selected = dates.includes(value) ? value : null;
  const end = selected ? tripEndDate(selected, durationDays) : null;
  return (
    <div
      ref={panel}
      id={PANEL_ID}
      role="group"
      aria-label={tx(locale, "Choose the day", "Wybierz dzień")}
      data-testid={PANEL_ID}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Only the calendar closes, not the sheet it stands in.
        event.stopPropagation();
        event.nativeEvent.stopImmediatePropagation();
        onClose();
      }}
      className={cn(
        "rounded-[1.25rem] bg-paper p-3 ring-1 ring-sand",
        inSheet
          ? "mt-2 scroll-mb-4"
          : "absolute inset-x-0 top-full z-30 mt-2 shadow-[0_24px_50px_-20px_rgba(4,42,48,0.55)]",
      )}
    >
      {dates.length === 0 ? (
        <p className="p-2 text-[15px] text-slate">
          {tx(
            locale,
            "No departure can be booked online at the moment. Ask us for a date.",
            "Obecnie nie można zarezerwować online żadnego terminu. Zapytaj nas o datę.",
          )}
        </p>
      ) : (
        <>
          <MonthCalendar
            id={PANEL_ID}
            locale={locale}
            dates={dates}
            value={value}
            durationDays={durationDays}
            onSelect={onSelect}
          />
          <p className="mt-2 flex items-center gap-2 border-t border-ink/10 px-1 pt-2.5 text-[13px] text-slate">
            <span className="h-3 w-3 shrink-0 rounded-full bg-petrol/20" aria-hidden />
            {selected && end && durationDays > 1
              ? tx(
                  locale,
                  "Starts {0}, ends {1}",
                  "Początek {0}, koniec {1}",
                  formatDateLocalized(selected, locale),
                  formatDateLocalized(end, locale),
                )
              : tx(locale, "Marked days have a departure.", "Zaznaczone dni to dni wyjazdów.")}
          </p>
        </>
      )}
    </div>
  );
}
