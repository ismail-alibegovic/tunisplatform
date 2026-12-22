"use client";

import { SuggestInput } from "@/components/ui/SuggestInput";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import {
  TRANSFER_AIRPORTS,
  airportName,
  searchTransferHotels,
  townsForAirport,
  type TransferRoute,
  type TransferStop,
} from "@/lib/transfers";
import { cn } from "@/lib/utils";
import { DEPARTURE_HUB_SLUGS, TRANSFER_DIRECTIONS, type DepartureHubSlug } from "@/types/domain";

const LABEL = "block text-[13px] font-medium text-slate";

/**
 * Where a transfer starts and ends: the airport is one tap, the town another,
 * and the hotels of that town are offered before anything is typed.
 */
export function TransferRouteFields({
  route,
  onChange,
  missing,
  idPrefix = "transfer",
}: {
  route: TransferRoute;
  onChange: (route: TransferRoute) => void;
  /** Ends without a town, once the guest has tried to send the form. */
  missing: readonly ("from" | "to")[];
  idPrefix?: string;
}) {
  const { locale, messages } = useLocale();
  const { directions, directionLabel } = messages.tripBuilder.transferForm;
  const between = route.direction === "private-transfer";
  const townName = (town: DepartureHubSlug) => getDepartureHubMeta(town, locale)?.name ?? town;

  const labels = {
    "airport-to-hotel": directions.airportToHotel,
    "hotel-to-airport": directions.hotelToAirport,
    "private-transfer": directions.vipTransfer,
  };

  const airports = (
    <fieldset className="min-w-0">
      <legend className={LABEL}>
        {route.direction === "hotel-to-airport"
          ? tx(locale, "Which airport do you leave from?", "Z którego lotniska wylatujesz?")
          : tx(locale, "Which airport do you land at?", "Na którym lotnisku lądujesz?")}
      </legend>
      <div className="mt-1.5 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {TRANSFER_AIRPORTS.map(({ code, near }) => {
          const active = route.airport === code;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={active}
              data-testid={`${idPrefix}-airport-${code}`}
              onClick={() => onChange({ ...route, airport: code })}
              className={cn(
                "flex min-h-20 min-w-0 cursor-pointer flex-col rounded-2xl border-2 px-3.5 py-3 text-left transition-colors",
                active ? "border-petrol bg-petrol text-ivory" : "border-ink/15 hover:border-petrol",
              )}
            >
              <span className="text-[15px] font-bold leading-tight">{airportName(code, locale)}</span>
              <span className={cn("mt-1 text-[13px] leading-snug", active ? "text-ivory/80" : "text-slate")}>
                {near.map(townName).join(", ")}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  const stop = (end: "from" | "to") => {
    const value = route[end];
    const set = (next: TransferStop) => onChange({ ...route, [end]: next });
    const id = `${idPrefix}-${end}`;
    const towns = between ? DEPARTURE_HUB_SLUGS : townsForAirport(route.airport);
    return (
      <div key={end} className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-town`} className={LABEL}>
            {!between
              ? tx(locale, "Town of your hotel", "Miejscowość hotelu")
              : end === "from"
                ? tx(locale, "Leaving from", "Skąd")
                : tx(locale, "Going to", "Dokąd")}
          </label>
          <select
            id={`${id}-town`}
            data-testid={`${id}-town`}
            value={value.town}
            aria-invalid={missing.includes(end) || undefined}
            onChange={(event) => set({ town: event.target.value as DepartureHubSlug | "", hotel: "" })}
            className="field mt-1.5"
          >
            <option value="">{tx(locale, "Choose the town", "Wybierz miejscowość")}</option>
            {towns.map((town) => (
              <option key={town} value={town}>
                {townName(town)}
              </option>
            ))}
          </select>
          {missing.includes(end) && (
            <p role="alert" data-testid={`${id}-error`} className="mt-1 text-[13px] font-semibold text-accent">
              {tx(locale, "Choose the town.", "Wybierz miejscowość.")}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-hotel`} className={LABEL}>
            {between
              ? tx(locale, "Hotel or address", "Hotel lub adres")
              : tx(locale, "Your hotel", "Twój hotel")}
          </label>
          <SuggestInput
            // Another town starts with an empty field and its own hotels.
            key={value.town}
            id={`${id}-hotel`}
            testId={`${id}-hotel`}
            value={value.hotel}
            disabled={!value.town}
            onChange={(hotel) => set({ ...value, hotel })}
            search={(query) => (value.town ? searchTransferHotels(value.town, query) : [])}
            placeholder={
              value.town
                ? tx(locale, "Choose or type your hotel", "Wybierz lub wpisz hotel")
                : tx(locale, "Choose the town first", "Najpierw wybierz miejscowość")
            }
          />
        </div>
      </div>
    );
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <div
        role="radiogroup"
        aria-label={directionLabel}
        className="grid grid-cols-2 gap-1 rounded-[1.6rem] bg-linen p-1 sm:grid-cols-3"
      >
        {TRANSFER_DIRECTIONS.map((direction) => (
          <button
            key={direction}
            type="button"
            role="radio"
            aria-checked={route.direction === direction}
            data-testid={`${idPrefix}-type-${direction}`}
            onClick={() => onChange({ ...route, direction })}
            className={cn(
              "min-h-11 cursor-pointer rounded-full px-3 text-[15px] font-bold leading-tight transition-colors max-sm:last:col-span-2",
              route.direction === direction ? "bg-petrol text-ivory" : "hover:bg-linen-deep",
            )}
          >
            {labels[direction]}
          </button>
        ))}
      </div>
      {between
        ? [stop("from"), stop("to")]
        : route.direction === "hotel-to-airport"
          ? [stop("to"), <div key="airport">{airports}</div>]
          : [<div key="airport">{airports}</div>, stop("to")]}
    </div>
  );
}
