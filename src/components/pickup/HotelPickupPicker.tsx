"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, Clock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import {
  DJERBA_REFERENCE_SEASON,
  getListedHotel,
  hasPickupTimes,
  pickupSessionsFor,
  resolvePickup,
  searchPickupHotels,
  type PickupSelection,
  type PickupSession,
} from "@/lib/hotelPickup";
import { cn } from "@/lib/utils";

interface HotelPickupPickerProps {
  /** Without a product the picker only chooses the hotel (Plan Your Own). */
  tourSlug?: string;
  /** Departure town: only its own hotel list is searched. */
  city: string;
  value: PickupSelection;
  onChange: (next: PickupSelection) => void;
  /** The guest left the field, or said the hotel is not listed, without choosing one. */
  onUnlisted?: (hotelText: string) => void;
  /** Without a product: what choosing a listed hotel does on this page. */
  listedNote?: string;
  /** Prefix for ids and test ids, so two pickers on one page never clash. */
  testId?: string;
  className?: string;
}

/**
 * Searchable hotel selector for the departure town's hotel list. Choosing a listed hotel
 * shows its planned pickup time at once. A hotel that is not listed never gets
 * a time: the guide confirms the pickup.
 */
export function HotelPickupPicker({
  tourSlug,
  city,
  value,
  onChange,
  onUnlisted,
  listedNote,
  testId = "pickup",
  className,
}: HotelPickupPickerProps) {
  const { locale } = useLocale();
  const uid = useId();
  const listId = `${uid}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // What the guest typed. While a hotel is chosen the field shows its name.
  const [query, setQuery] = useState(value.hotelText ?? "");

  const chosen = getListedHotel(value.hotelId, city);
  const sessions = useMemo(() => (tourSlug ? pickupSessionsFor(tourSlug, city) : []), [tourSlug, city]);
  const sessionChoice = sessions.filter((s) => s.session !== null);
  const needsSession = sessionChoice.length > 1;
  const matches = useMemo(() => searchPickupHotels(city, query, 8), [city, query]);
  const typed = query.trim();
  const showList = open && !chosen;
  // The "not listed" row is the last option.
  const optionCount = matches.length + (typed ? 1 : 0);
  const partialOnly = matches.length > 0 && matches.every((m) => m.kind === "partial");

  const resolution = resolvePickup({
    tourSlug: tourSlug ?? "",
    city,
    hotelId: value.hotelId,
    session: value.session,
  });

  const emit = (next: PickupSelection) => {
    const res = resolvePickup({ tourSlug: tourSlug ?? "", city, hotelId: next.hotelId, session: next.session });
    onChange({ ...next, time: res.kind === "scheduled" ? res.time : undefined });
  };

  const pickHotel = (hotelId: string) => {
    const hotel = getListedHotel(hotelId, city);
    if (!hotel) return;
    setQuery(hotel.display);
    setOpen(false);
    emit({ hotelId, hotelText: hotel.display, session: value.session });
  };

  const markNotListed = () => {
    setOpen(false);
    emit({ hotelId: undefined, hotelText: typed, session: value.session });
    onUnlisted?.(typed);
  };

  const onType = (text: string) => {
    setQuery(text);
    setOpen(true);
    setActive(0);
    // Typing again lets go of the chosen hotel: no time is kept for a hotel the
    // guest is no longer on.
    emit({ hotelId: undefined, hotelText: text, session: value.session });
  };

  const chooseSession = (session: PickupSession) => emit({ ...value, session });

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(optionCount - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && showList && optionCount > 0) {
      event.preventDefault();
      if (active < matches.length) pickHotel(matches[active].hotel.id);
      else markNotListed();
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const sessionLabel = (session: PickupSession) =>
    session === "morning"
      ? tx(locale, "Morning", "Rano")
      : tx(locale, "Afternoon", "Po południu");

  const notListed = !chosen && typed.length > 0 && !open;

  return (
    <div className={cn("space-y-3", className)} data-testid={`${testId}-picker`}>
      {needsSession && (
        <fieldset>
          <legend className="block text-[15px] text-slate">
            {tx(locale, "Departure", "Wyjazd")}
          </legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup">
            {sessionChoice.map((s) => {
              const session = s.session as PickupSession;
              const selected = value.session === session;
              return (
                <button
                  key={session}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`${testId}-session-${session}`}
                  onClick={() => chooseSession(session)}
                  className={cn(
                    "min-h-11 border px-3 text-[15px] font-semibold transition-colors",
                    selected
                      ? "border-accent bg-accent/10 text-ink"
                      : "border-ink/20 text-slate hover:border-ink/40",
                  )}
                >
                  {sessionLabel(session)}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="relative">
        <label htmlFor={`${uid}-input`} className="block text-[15px] text-slate">
          {tx(locale, "Your hotel", "Twój hotel")}
        </label>
        <input
          ref={inputRef}
          id={`${uid}-input`}
          data-testid={`${testId}-hotel-input`}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && optionCount > 0 ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          value={chosen ? chosen.display : query}
          onChange={(event) => onType(event.target.value)}
          onFocus={() => !chosen && setOpen(true)}
          onBlur={() => {
            setOpen(false);
            if (!chosen) onUnlisted?.(typed);
          }}
          onKeyDown={onKeyDown}
          placeholder={tx(locale, "Type your hotel name", "Wpisz nazwę hotelu")}
          className="field mt-1.5"
        />
        {showList && (
          <ul
            id={listId}
            role="listbox"
            data-testid={`${testId}-hotel-options`}
            className="absolute z-20 mt-1 max-h-72 w-full overflow-auto border border-ink/20 bg-paper shadow-lg"
          >
            {partialOnly && (
              <li role="presentation" className="px-3 pt-2 text-[13px] text-slate">
                {tx(locale, "Closest matches. Pick one only if it is yours.", "Najbliższe wyniki. Wybierz tylko, jeśli to Twój hotel.")}
              </li>
            )}
            {matches.map((m, i) => (
              <li
                key={m.hotel.id}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                data-testid={`${testId}-hotel-option`}
                data-hotel-id={m.hotel.id}
                // onMouseDown keeps focus in the field, so blur does not close the list first.
                onMouseDown={(event) => {
                  event.preventDefault();
                  pickHotel(m.hotel.id);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "min-h-11 cursor-pointer px-3 py-2.5 text-[15px]",
                  i === active && "bg-ink/5",
                )}
              >
                {m.hotel.display}
              </li>
            ))}
            {matches.length === 0 && typed && (
              <li role="presentation" className="px-3 py-2.5 text-[15px] text-slate">
                {tx(locale, "No listed hotel matches.", "Żaden hotel z listy nie pasuje.")}
              </li>
            )}
            {typed && (
              <li
                id={`${uid}-opt-${matches.length}`}
                role="option"
                aria-selected={active === matches.length}
                data-testid={`${testId}-hotel-not-listed`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  markNotListed();
                }}
                onMouseEnter={() => setActive(matches.length)}
                className={cn(
                  "min-h-11 cursor-pointer border-t border-ink/10 px-3 py-2.5 text-[15px] font-semibold",
                  active === matches.length && "bg-ink/5",
                )}
              >
                {tx(locale, "My hotel isn't listed", "Nie ma mojego hotelu na liście")}
              </li>
            )}
          </ul>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {showList
            ? tx(locale, "{0} hotels found", "Znaleziono hoteli: {0}", matches.length)
            : ""}
        </p>
      </div>

      <div aria-live="polite" data-testid={`${testId}-result`}>
        {!hasPickupTimes(city) ? (
          <p className="text-[14px] text-slate" data-testid={`${testId}-guide-confirms`}>
            {tx(
              locale,
              "The pickup timetable for the new season is not confirmed yet. Your guide confirms the time for your hotel before the trip.",
              "Rozkład odbiorów na nowy sezon nie jest jeszcze potwierdzony. Przewodnik potwierdzi godzinę dla Twojego hotelu przed wycieczką.",
            )}
          </p>
        ) : chosen && needsSession && !value.session ? (
          <p className="text-[14px] text-slate" data-testid={`${testId}-needs-session`}>
            {tx(locale, "Choose morning or afternoon to see your pickup time.", "Wybierz rano lub po południu, aby zobaczyć godzinę odbioru.")}
          </p>
        ) : !tourSlug && chosen ? (
          <p className="text-[14px] text-slate" data-testid={`${testId}-listed`}>
            {listedNote ??
              tx(locale, "Pickup times appear next to each excursion in your plan.", "Godziny odbioru zobaczysz przy każdej wycieczce w planie.")}
          </p>
        ) : resolution.kind === "scheduled" ? (
          <div
            className="border border-accent/40 bg-accent/5 p-3"
            data-testid={`${testId}-time-card`}
            data-pickup-time={resolution.time}
          >
            <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-slate">
              <Clock className="h-4 w-4 text-accent" aria-hidden />
              {tx(locale, "Planned pickup", "Planowany odbiór")}
            </p>
            <p className="mt-1 text-2xl font-bold text-ink" data-testid={`${testId}-time`}>
              {resolution.time}
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-[14px] text-ink">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              {resolution.hotel.display}
            </p>
            <p className="mt-2 text-[13px] text-slate" data-testid={`${testId}-time-note`}>
              {resolution.source === "djerba-2025"
                ? tx(
                    locale,
                    "Based on the operator's {0} timetable. Your guide reconfirms the time before your trip.",
                    "Na podstawie rozkładu operatora z {0} r. Przewodnik potwierdza godzinę przed wyjazdem.",
                    DJERBA_REFERENCE_SEASON,
                  )
                : tx(
                    locale,
                    "Local time in Tunisia, from the operator's pickup sheet for your hotel. Your guide reconfirms it the day before.",
                    "Czas lokalny w Tunezji, z listy odbiorów organizatora dla Twojego hotelu. Przewodnik potwierdza go dzień wcześniej.",
                  )}
            </p>
          </div>
        ) : chosen && tourSlug ? (
          <p
            className="border border-ink/15 p-3 text-[14px] text-slate"
            data-testid={`${testId}-guide-confirms`}
          >
            {tx(
              locale,
              "The operator's sheet gives no time for this hotel on this excursion. Your guide will confirm your pickup time.",
              "Lista organizatora nie podaje godziny dla tego hotelu na tej wycieczce. Przewodnik potwierdzi godzinę odbioru.",
            )}
          </p>
        ) : notListed ? (
          <p
            className="border border-ink/15 p-3 text-[14px] text-slate"
            data-testid={`${testId}-guide-confirms`}
          >
            {tx(
              locale,
              "Your hotel is not on the operator's list. Your guide will confirm your pickup time. No time is assumed.",
              "Twojego hotelu nie ma na liście operatora. Przewodnik potwierdzi godzinę odbioru. Nie zakładamy żadnej godziny.",
            )}
          </p>
        ) : (
          <p className="text-[14px] text-slate" data-testid={`${testId}-prompt`}>
            {tx(locale, "Choose your hotel to see your pickup time.", "Wybierz hotel, aby zobaczyć godzinę odbioru.")}
          </p>
        )}
      </div>
    </div>
  );
}
