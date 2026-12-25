"use client";

import { quoteUnitLabel } from "@/lib/quotePrice";

import { useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronDown, Info } from "lucide-react";
import {
  ContactFields,
  useContact,
} from "@/components/journeys/ContactFields";
import { Counter } from "@/components/journeys/Counter";
import { BookingDateButton } from "@/components/tour-detail/BookingCalendar";
import { DepartureCalendar } from "@/components/journeys/DepartureCalendar";
import { RequestReceipt } from "@/components/journeys/RequestReceipt";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, buttonVariants } from "@/components/ui/Button";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getNextAvailableDates } from "@/lib/availability";
import {
  formatDateLocalized,
  formatDaysCount,
  formatPartySummary,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import {
  countBeds,
  defaultEndpoint,
  defaultRooms,
  type CircuitPlanView,
  type Rooms,
} from "@/lib/circuitPlan";
import { fill } from "@/lib/i18n/pages";
import { inclusionLabel, inclusionRows, inclusionsFor } from "@/lib/inclusions";
import { calculateBookingPrice } from "@/lib/pricing";
import { quoteService } from "@/lib/services/quoteService";
import { useHistorySheet } from "@/lib/useHistorySheet";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { useToday } from "@/lib/useToday";
import { priceStatusLabel } from "@/lib/i18n/packages";
import { cn } from "@/lib/utils";
import type {
  CircuitEndpoint,
  CustomTripRequest,
  DepartureHubSlug,
  GuideLanguage,
  Tour,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";
import { circuitSeasonLabel, guideMealsText, guidePickupText } from "@/lib/i18n/formatting";

/** Circuits: pickup, daily timings and lunch stops are agreed with the guide, not fixed online. */
export function GuideLogisticsNote({ className }: { className?: string }) {
  const { locale } = useLocale();
  return (
    <div
      data-testid="guide-logistics-note"
      className={cn("flex items-start gap-3 rounded-2xl bg-linen px-4 py-3 text-[14px] leading-snug", className)}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-petrol" aria-hidden />
      <div className="space-y-1">
        <p>{guidePickupText(locale)}</p>
        <p>{guideMealsText(locale)}</p>
      </div>
    </div>
  );
}

const noSubscription = () => () => {};

export type StayWish = "standard" | "upgrade" | "traditional";
type Tier = "standard" | "vip";
const DATE_OPEN = "open";

/** Choices for one circuit: shared by the side panel and the request step. */
export function useCircuitBooking(tour: Tour, plan: CircuitPlanView) {
  const { locale } = useLocale();
  const { preferredDepartureCity } = useTravelPreferences();
  const today = useToday();
  const [citySlug, setCitySlug] = useState<DepartureHubSlug | null>(null);
  const [wantedTier, setTier] = useState<Tier>("standard");
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [ownArrival, setArrival] = useState<CircuitEndpoint | null>(null);
  const [ownDeparture, setDeparture] = useState<CircuitEndpoint | null>(null);
  const [ownRooms, setRooms] = useState<Rooms | null>(null);
  const [language, setLanguage] = useState<GuideLanguage>(
    plan.guideLanguages.includes(locale) ? locale : plan.guideLanguages[0],
  );
  const [stayWish, setStayWish] = useState<StayWish>("standard");
  const [pickupLocation, setPickupLocation] = useState("");
  const [beachNights, setBeachNights] = useState(0);
  // Rooms follow the party until the guest changes them.
  const rooms = ownRooms ?? defaultRooms(adults, children);

  // Town, date, format and party can arrive in the URL (a link, or the same
  // page in another language); choices made here go with a language change.
  const search = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => "",
  );
  const [seenSearch, setSeenSearch] = useState("");
  if (search !== seenSearch) {
    setSeenSearch(search);
    const params = new URLSearchParams(search);
    const city = params.get("city");
    const known = tour.departureOptions.find(
      (o) => o.isAvailable && o.citySlug === city,
    );
    if (known) setCitySlug(known.citySlug);
    const urlTier = params.get("tier");
    if (urlTier === "vip" || urlTier === "standard") setTier(urlTier);
    const wantedDate = params.get("date");
    if (wantedDate && /^\d{4}-\d{2}-\d{2}$/.test(wantedDate)) setDate(wantedDate);
    const count = (key: string, min: number) => {
      const raw = params.get(key);
      return raw && /^\d{1,2}$/.test(raw) ? Math.max(min, Math.min(16, Number(raw))) : null;
    };
    const wantedAdults = count("adults", 1);
    if (wantedAdults !== null) setAdults(wantedAdults);
    const wantedChildren = count("children", 0);
    if (wantedChildren !== null) setChildren(wantedChildren);
  }

  const open = tour.departureOptions.filter((option) => option.isAvailable);
  const option =
    open.find(({ citySlug: slug }) => slug === citySlug) ??
    open.find(({ citySlug: slug }) => slug === preferredDepartureCity) ??
    open[0];
  // The journey starts and ends at the airport by the town, until the guest says otherwise.
  const arrival = ownArrival ?? defaultEndpoint(plan.arrival, option.citySlug);
  const departure = ownDeparture ?? defaultEndpoint(plan.departure, option.citySlug);
  const variantFor = (wanted: Tier) =>
    option.variants.find(
      ({ tourType }) => tourType === (wanted === "vip" ? "private" : "group"),
    );
  const variant = variantFor(wantedTier) ?? option.variants[0];
  // What is really on sale decides: a VIP-only circuit is never booked as Standard.
  const tier: Tier = variant.tourType === "private" ? "vip" : "standard";
  const vipOnly = open.every(({ variants }) =>
    variants.every(({ tourType }) => tourType === "private"),
  );
  useLocaleSwitchCarry({
    city: citySlug || null,
    tier: tier === "vip" && !vipOnly ? "vip" : null,
    date: date && date !== DATE_OPEN ? date : null,
    adults: adults !== 2 ? String(adults) : null,
    children: children > 0 ? String(children) : null,
  });
  // The page may have been built days ago, so dates wait for today's date.
  // Every bookable start in the next year: the calendar shows them by month.
  const dates = today ? getNextAvailableDates(tour, option.citySlug, 400) : [];
  const chosenDate =
    date === DATE_OPEN || dates.includes(date) ? date : (dates[0] ?? DATE_OPEN);

  const price = calculateBookingPrice({
    priceRule: variant.priceRule,
    adults,
    children,
    tourDurationHours: tour.durationHours,
    tourDurationDays: tour.durationDays,
    locale,
  });
  const total = price.capacityExceeded ? null : price.total;

  return {
    tour,
    plan,
    arrival,
    departure,
    rooms,
    roomsShort: countBeds(rooms) < adults + children,
    language,
    stayWish,
    pickupLocation,
    beachNights,
    setArrival,
    setDeparture,
    setRooms,
    setLanguage,
    setStayWish,
    setPickupLocation,
    setBeachNights,
    option,
    options: open,
    tier,
    vipOnly,
    variant,
    variantFor,
    dates,
    date: chosenDate,
    adults,
    children,
    total,
    maxTravellers: price.capacityExceeded ? price.maxParticipants : null,
    setCitySlug,
    setTier,
    setDate,
    setAdults,
    setChildren,
  };
}

type Booking = ReturnType<typeof useCircuitBooking>;

/** Booking when there is a price and a date; otherwise a quote. */
function useActionLabel(booking: Booking) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).booking;
  return booking.total !== null && booking.date !== DATE_OPEN
    ? copy.book
    : copy.quote;
}

/** The total, kept beside the button that sends it. */
function TripTotal({ booking, idPrefix, compact = false }: { booking: Booking; idPrefix: string; compact?: boolean }) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  if (compact) {
    return (
      <p data-testid={`${idPrefix}-total`} aria-live="polite" className="min-w-0 leading-tight">
        <span className={cn("block font-extrabold tracking-[-0.04em] tabular-nums", booking.total === null ? "text-lg" : "text-2xl")}>
          {booking.total === null ? copy.booking.onRequest : formatPriceEur(booking.total, locale)}
        </span>
        <span className="block text-[13px] text-slate">
          {formatPartySummary(booking.adults, booking.children, 0, locale)}
        </span>
      </p>
    );
  }
  return (
    <>
      <div
        data-testid={`${idPrefix}-total`}
        className="flex items-baseline justify-between gap-3 border-t border-ink/15 pt-4"
      >
        <span className="text-sm text-slate">{copy.booking.total}</span>
        <span className="text-right text-[1.9rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
          {booking.total === null ? (
            <span className="text-xl tracking-[-0.03em]">
              {copy.booking.onRequest}
            </span>
          ) : (
            formatPriceEur(booking.total, locale)
          )}
        </span>
      </div>
      {booking.children > 0 && booking.total !== null && (
        <p data-testid={`${idPrefix}-child-note`} className="text-[13px] leading-snug text-slate">
          {tx(locale, "Children up to 12 pay half the adult price.", "Dzieci do 12 lat płacą połowę ceny osoby dorosłej.")}
        </p>
      )}
    </>
  );
}

function TripOptions({
  booking,
  idPrefix,
}: {
  booking: Booking;
  idPrefix: string;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  const planCopy = getCircuitPlanCopy(locale);
  // On a phone the calendar opens from its field, so the whole choice fits one screen.
  const inSheet = idPrefix === "sheet";
  const [calendarOpen, setCalendarOpen] = useState(false);
  const closeCalendar = () => {
    setCalendarOpen(false);
    document.querySelector<HTMLButtonElement>(`[data-testid='${idPrefix}-date-button']`)?.focus({ preventScroll: true });
  };
  const label = "block text-[13px] font-medium text-slate";
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="sr-only">{copy.booking.tier}</legend>
        <div
          className={cn(
            "grid gap-1.5 rounded-[1.25rem] bg-linen p-1.5",
            booking.variantFor("standard") && booking.variantFor("vip") && "grid-cols-2",
          )}
        >
          {(["standard", "vip"] as const).map((tier) => {
            const variant = booking.variantFor(tier);
            if (!variant) return null;
            const active = booking.tier === tier;
            const { quotePrice, adultPrice } = variant.priceRule;
            const amount = adultPrice ?? quotePrice?.amount;
            return (
              <button
                key={tier}
                type="button"
                aria-pressed={active}
                data-testid={`${idPrefix}-tier-${tier}`}
                onClick={() => booking.setTier(tier)}
                className={cn(
                  "min-h-14 cursor-pointer rounded-2xl px-3.5 py-2 text-left transition-colors",
                  active ? "bg-petrol text-ivory" : "hover:bg-paper",
                )}
              >
                <span className="block text-sm font-semibold">
                  {copy.tailor.tiers[tier][0]}
                </span>
                <span className={cn("block font-extrabold leading-tight tracking-[-0.03em] tabular-nums", amount ? "text-xl" : "text-[15px]")}>
                  {amount
                    ? formatPriceEur(amount, locale)
                    : copy.booking.onRequest}
                </span>
                {quotePrice && <span className="text-xs">{quoteUnitLabel(quotePrice, locale)}</span>}
                <InclusionList
                  slug={booking.tour.slug}
                  tier={tier}
                  locale={locale}
                  line
                  icons={false}
                  dark={active}
                  className="mt-1"
                />
              </button>
            );
          })}
        </div>
        {priceStatusLabel(booking.variantFor(booking.tier)?.priceRule.priceStatus, locale) && (
          <p data-testid={`${idPrefix}-price-status`} className="mt-1.5 text-[13px] text-slate">
            {priceStatusLabel(booking.variantFor(booking.tier)?.priceRule.priceStatus, locale)}
          </p>
        )}
      </fieldset>
      {/* The town, then the first and the last airport: a circuit is the whole journey. */}
      <div className="space-y-2" data-testid={`${idPrefix}-endpoints`}>
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2">
          <label htmlFor={`${idPrefix}-city`} className={label}>
            {copy.booking.city}
          </label>
          <select
            id={`${idPrefix}-city`}
            value={booking.option.citySlug}
            onChange={(event) => booking.setCitySlug(event.target.value as DepartureHubSlug)}
            className="field"
          >
            {booking.options.map((option) => (
              <option key={option.citySlug} value={option.citySlug}>
                {option.cityName}
              </option>
            ))}
          </select>
        </div>
        {(
          [
            ["arrival", planCopy.booking.arrival, booking.arrival, booking.plan.arrival, booking.setArrival],
            ["departure", planCopy.booking.departure, booking.departure, booking.plan.departure, booking.setDeparture],
          ] as const
        ).map(([key, name, value, points, set]) => (
          <div key={key} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2">
            <label htmlFor={`${idPrefix}-${key}`} className={label}>
              {name}
            </label>
            <select
              id={`${idPrefix}-${key}`}
              value={value}
              onChange={(event) => set(event.target.value as CircuitEndpoint)}
              className="field"
            >
              {points.map((point) => (
                <option key={point} value={point}>
                  {planCopy.endpointsShort[point]}
                </option>
              ))}
            </select>
          </div>
        ))}
        <p data-testid={`${idPrefix}-transfer`} className="text-[13px] leading-snug text-slate">
          {tx(locale, "Transfers at the start and end are included.", "Transfery na początku i na końcu są w cenie.")}
        </p>
      </div>
      <div>
        <p id={`${idPrefix}-date-label`} className={label}>
          {copy.booking.date}
        </p>
        {inSheet && (
          <BookingDateButton
            id={idPrefix}
            locale={locale}
            label={copy.booking.date}
            value={booking.date === DATE_OPEN ? "" : booking.date}
            empty={copy.booking.dateOther}
            open={calendarOpen}
            onToggle={() => setCalendarOpen((open) => !open)}
          />
        )}
        <div id={`${idPrefix}-calendar`} role="group" aria-labelledby={`${idPrefix}-date-label`} hidden={inSheet && !calendarOpen}>
          <DepartureCalendar
            id={`${idPrefix}-date`}
            locale={locale}
            dates={booking.dates}
            value={booking.date}
            durationDays={booking.tour.durationDays ?? 1}
            openSelected={booking.date === DATE_OPEN}
            onSelect={(iso) => {
              booking.setDate(iso);
              if (inSheet) closeCalendar();
            }}
            onSuggestOther={() => {
              booking.setDate(DATE_OPEN);
              if (inSheet) closeCalendar();
            }}
          />
        </div>
        <p data-testid={`${idPrefix}-season`} className="mt-2 text-[13px] leading-snug text-slate">
          <span className="font-semibold text-ink">{circuitSeasonLabel(locale, booking.tour.campNight)}</span>
          {". "}
          {booking.tour.campNight
            ? tx(
                locale,
                "Desert nights are available only then, so the circuit must end by 31 March.",
                "Noclegi na pustyni są dostępne tylko wtedy, więc objazd musi zakończyć się do 31 marca.",
              )
            : tx(
                locale,
                "The whole circuit must end by 30 April.",
                "Cały objazd musi zakończyć się do 30 kwietnia.",
              )}
        </p>
      </div>
      <div>
        <Counter
          id={`${idPrefix}-adults`}
          label={copy.booking.adults}
          value={booking.adults}
          min={1}
          onChange={booking.setAdults}
        />
        <Counter
          id={`${idPrefix}-children`}
          label={copy.booking.children}
          value={booking.children}
          min={0}
          onChange={booking.setChildren}
        />
      </div>
      {booking.maxTravellers !== null && (
        <p className="text-sm leading-snug text-slate">
          {fill(copy.booking.tooMany, { count: booking.maxTravellers })}
        </p>
      )}
    </div>
  );
}

/** Asked only when the journey starts or ends at a hotel instead of an airport. */
function CircuitHotel({ booking }: { booking: Booking }) {
  const { locale } = useLocale();
  if (booking.arrival !== "hotel" && booking.departure !== "hotel") return null;
  return (
    <div className="mt-4 min-w-0">
      <label htmlFor="sheet-pickup" className="block text-[15px] text-slate">
        {tx(locale, "Your hotel (name or address)", "Twój hotel (nazwa lub adres)")}
      </label>
      <input
        id="sheet-pickup"
        data-testid="sheet-pickup"
        type="text"
        autoComplete="off"
        maxLength={200}
        value={booking.pickupLocation}
        onChange={(event) => booking.setPickupLocation(event.target.value)}
        className="field mt-1"
      />
      <p className="mt-1.5 text-[13px] leading-snug text-slate">
        {tx(
          locale,
          "No pickup time is needed: your guide arranges it with you.",
          "Godzina odbioru nie jest potrzebna: przewodnik ustali ją z Tobą.",
        )}
      </p>
    </div>
  );
}

/** What a whole journey needs beyond the date and party: rooms, language, options. */
function JourneyOptions({ booking }: { booking: Booking }) {
  const idPrefix = "sheet";
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  const { plan } = booking;
  const label = "block text-[13px] font-medium text-slate";
  const people = booking.adults + booking.children;
  const roomsLine =
    (["double", "twin", "single", "triple"] as const)
      .filter((room) => booking.rooms[room] > 0)
      .map((room) => `${booking.rooms[room]} × ${copy.booking[room]}`)
      .join(", ") || copy.booking.none;
  return (
    <details
      data-testid="journey-options-toggle"
      className="group mt-4 border-t border-ink/15 pt-4"
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-lg [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-base font-bold">{copy.booking.extrasTitle}</span>
          {booking.roomsShort && (
            <span className="mt-0.5 block text-[13px] font-medium leading-snug text-accent">
              {copy.booking.roomsShort}
            </span>
          )}
          <span className="mt-0.5 block text-[13px] leading-snug text-slate">
            {tx(locale, "Optional, already filled in: {0}", "Opcjonalnie, już uzupełnione: {0}", `${roomsLine} · ${copy.languages[booking.language]}`)}
          </span>
        </span>
        <ChevronDown
          className="mt-1 h-4 w-4 shrink-0 text-slate transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
    <fieldset data-testid="journey-options" className="mt-4 space-y-4">
      <legend className="sr-only">{copy.booking.extrasTitle}</legend>
      <div>
        <p className={label}>{copy.booking.rooms}</p>
        <div className="mt-1">
          {(["double", "twin", "single", "triple"] as const).map((room) => (
            <Counter
              key={room}
              id={`${idPrefix}-room-${room}`}
              label={copy.booking[room]}
              value={booking.rooms[room]}
              min={0}
              onChange={(value) => booking.setRooms({ ...booking.rooms, [room]: value })}
            />
          ))}
        </div>
        <p
          data-testid="sheet-rooms-hint"
          className={cn("text-[13px]", booking.roomsShort ? "text-accent" : "text-slate")}
        >
          {booking.roomsShort
            ? copy.booking.roomsShort
            : fill(copy.booking.roomsHint, { beds: countBeds(booking.rooms), people })}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${idPrefix}-language`} className={label}>
            {copy.booking.language}
          </label>
          <select
            id={`${idPrefix}-language`}
            value={booking.language}
            onChange={(event) => booking.setLanguage(event.target.value as GuideLanguage)}
            className="field mt-1.5"
          >
            {plan.guideLanguages.map((code) => (
              <option key={code} value={code}>
                {copy.languages[code]}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${idPrefix}-stay`} className={label}>
            {copy.booking.stay}
          </label>
          <select
            id={`${idPrefix}-stay`}
            value={booking.stayWish}
            onChange={(event) => booking.setStayWish(event.target.value as StayWish)}
            className="field mt-1.5"
          >
            <option value="standard">{copy.booking.stayStandard}</option>
            <option value="upgrade">{copy.booking.stayUpgrade}</option>
            <option value="traditional">{copy.booking.stayTraditional}</option>
          </select>
        </div>
      </div>
      <GuideLogisticsNote />
      {plan.beachNights && (
        <Counter
          id={`${idPrefix}-beach`}
          label={copy.booking.beachNights}
          value={booking.beachNights}
          min={0}
          max={plan.beachNights.max}
          onChange={booking.setBeachNights}
        />
      )}
    </fieldset>
    </details>
  );
}

/**
 * On wide screens the choice was just made in the panel beside the page, so
 * the request form repeats it as a short list with a way back to change it.
 */
function ChoiceSummary({
  booking,
  onChange,
}: {
  booking: Booking;
  onChange: () => void;
}) {
  const { locale, messages } = useLocale();
  const copy = getJourneysCopy(locale);
  const planCopy = getCircuitPlanCopy(locale);
  const { tour, option, tier, adults, children, date } = booking;
  const rows: [string, string][] = [
    [copy.booking.tier, copy.tailor.tiers[tier][0]],
    [
      tx(locale, "Lunch and entrance tickets", "Obiad i bilety wstępu"),
      inclusionRows(inclusionsFor(tour.slug, tier))
        .map((what) => inclusionLabel(what, inclusionsFor(tour.slug, tier)[what], locale))
        .join(" · "),
    ],
    [copy.booking.city, option.cityName],
    [planCopy.booking.arrival, planCopy.endpointsShort[booking.arrival]],
    [planCopy.booking.departure, planCopy.endpointsShort[booking.departure]],
    [
      copy.booking.date,
      date && date !== DATE_OPEN
        ? formatDateLocalized(date, locale)
        : copy.booking.dateOther,
    ],
    [
      messages.tripBuilder.travellersLabel,
      formatPartySummary(adults, children, 0, locale),
    ],
  ];
  return (
    <div data-testid="sheet-choice">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-bold">
          {tx(locale, "Your choice", "Twój wybór")}
        </h3>
        <button
          type="button"
          data-testid="sheet-change"
          onClick={onChange}
          className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          {tx(locale, "Change", "Zmień")}
        </button>
      </div>
      <dl className="mt-2 divide-y divide-ink/10 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-slate">{name}</dt>
            <dd className="text-right font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div
        data-testid="sheet-choice-total"
        className="mt-1 flex items-baseline justify-between gap-3 border-t border-ink/15 pt-4"
      >
        <span className="text-sm text-slate">{copy.booking.total}</span>
        <span className="text-right text-[1.9rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
          {booking.total === null ? (
            <span className="text-xl tracking-[-0.03em]">
              {copy.booking.onRequest}
            </span>
          ) : (
            formatPriceEur(booking.total, locale)
          )}
        </span>
      </div>
    </div>
  );
}

/** Price, choices and the request button, always next to each other. */
export function CircuitPanel({
  booking,
  onRequest,
}: {
  booking: Booking;
  onRequest: () => void;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  const label = useActionLabel(booking);
  return (
    <div
      data-testid="circuit-panel"
      className="flex max-h-[calc(100dvh-7.5rem)] flex-col overflow-hidden rounded-[1.75rem] bg-paper shadow-[0_28px_60px_-34px_rgba(4,42,48,0.6)]"
    >
      <div className="min-h-0 overflow-y-auto overscroll-contain p-6">
        <h2 className="mb-4 text-xl">{copy.booking.title}</h2>
        <TripOptions booking={booking} idPrefix="panel" />
      </div>
      <div className="space-y-3 rounded-b-[1.75rem] bg-paper px-6 pb-5">
        <TripTotal booking={booking} idPrefix="panel" />
        <Button
          size="lg"
          data-testid="circuit-request"
          onClick={onRequest}
          className="w-full"
        >
          {label}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <p className="text-center text-[13px] text-slate">
          {copy.booking.free}
        </p>
      </div>
    </div>
  );
}

export function CircuitMobileBar({
  booking,
  onRequest,
}: {
  booking: Booking;
  onRequest: () => void;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  const label = useActionLabel(booking);
  const { adultPrice, quotePrice } = booking.variant.priceRule;
  const amount = adultPrice ?? quotePrice?.amount;
  return (
    <div
      data-action-bar
      data-testid="circuit-mobile-bar"
      className="no-print fixed inset-x-3 bottom-[calc(var(--bar-bottom)+max(0.5rem,var(--bar-safe)))] z-30 mx-auto max-w-xl rounded-[1.25rem] bg-paper px-3.5 py-2.5 shadow-[0_12px_34px_-12px_rgba(4,42,48,0.45)] ring-1 ring-sand lg:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 leading-tight">
          <span className="block text-[13px] text-slate">
            {[
              formatDaysCount(booking.tour.durationDays, locale),
              quotePrice ? quoteUnitLabel(quotePrice, locale) : adultPrice ? copy.circuits.perPerson : "",
            ].filter(Boolean).join(" · ")}
          </span>
          <span className="block text-xl font-extrabold tracking-[-0.04em] tabular-nums">
            {amount ? formatPriceEur(amount, locale) : copy.booking.onRequest}
          </span>
        </p>
        <Button
          size="md"
          data-testid="circuit-request-mobile"
          onClick={onRequest}
          className="shrink-0"
        >
          {label}
        </Button>
      </div>
    </div>
  );
}

export function CircuitRequestSheet({
  booking,
  isOpen,
  onClose,
  vip = false,
}: {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  vip?: boolean;
}) {
  const { locale, messages } = useLocale();
  const copy = getJourneysCopy(locale);
  const planCopy = getCircuitPlanCopy(locale);
  const contact = useContact("circuit");
  // On a phone the request has two short steps; Back returns to the first.
  const details = useHistorySheet("circuitDetails");
  const chosen = [
    copy.tailor.tiers[booking.tier][0],
    booking.option.cityName,
    `${planCopy.endpointsShort[booking.arrival]} → ${planCopy.endpointsShort[booking.departure]}`,
    booking.date === DATE_OPEN ? copy.booking.dateOther : formatDateLocalized(booking.date, locale),
    formatPartySummary(booking.adults, booking.children, 0, locale),
  ].join(" · ");
  const [receipt, setReceipt] = useState<CustomTripRequest | null>(null);
  const label = useActionLabel(booking);
  const { tour, option, tier, adults, children, date } = booking;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!contact.validate()) return;
    const dateOpen = date === DATE_OPEN;
    setReceipt(
      quoteService.submitCustomTripRequest({
        departureCitySlug: option.citySlug,
        preferredStartDate: dateOpen
          ? (booking.dates[0] ?? new Date().toISOString().slice(0, 10))
          : date,
        durationDays: tour.durationDays,
        adults,
        children,
        preferredStyle: tier === "vip" ? "private-standard" : "small-group",
        interests: [tour.category],
        selectedTourSlugs: [tour.slug],
        budgetBand: tier === "vip" ? "signature" : "comfort",
        journey: {
          kind: "circuit",
          tier,
          regions: [],
          dateOpen,
          arrival: booking.arrival === "hotel" ? "hotel" : booking.arrival,
          departure: booking.departure === "hotel" ? "hotel" : booking.departure,
          rooms: booking.rooms,
          guideLanguage: booking.language,
          beachNights: booking.beachNights,
          stay:
            booking.stayWish === "upgrade"
              ? "finest"
              : booking.stayWish === "traditional"
                ? "simple"
                : undefined,
        },
        pickupHotel:
          booking.arrival === "hotel" || booking.departure === "hotel"
            ? booking.pickupLocation.trim() || undefined
            : undefined,
        leadTraveller: contact.lead,
        notes: contact.values.notes.trim() || undefined,
        locale,
      }),
    );
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={receipt ? copy.receipt.title : label}
      description={
        receipt ? undefined : tour.title
      }
      closeLabel={messages.common.close}
      size="xl"
      dataTestId="circuit-request-sheet"
      footer={
        receipt ? undefined : (
          <div className="flex items-center justify-between gap-3">
            <TripTotal booking={booking} idPrefix="sheet" compact />
            {/* On a phone the first step only goes on; the second one sends. */}
            <Button
              type="submit"
              form="circuit-form"
              size="lg"
              data-testid="circuit-send"
              className={cn("shrink-0 px-5", !details.isOpen && "max-lg:hidden")}
            >
              {copy.booking.send}
            </Button>
            <Button
              size="lg"
              data-testid="circuit-next"
              onClick={details.open}
              className={cn("shrink-0 px-6 lg:hidden", details.isOpen && "hidden")}
            >
              {tx(locale, "Continue", "Dalej")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )
      }
    >
      {receipt ? (
        <RequestReceipt
          reference={receipt.reference ?? ""}
          onEdit={() => setReceipt(null)}
          rows={[
            [copy.detail.route, tour.title],
            [
              copy.booking.date,
              date === DATE_OPEN
                ? copy.booking.dateOther
                : formatDateLocalized(date, locale),
            ],
            [copy.booking.city, option.cityName],
            [copy.booking.tier, copy.tailor.tiers[tier][0]],
            [
              tx(locale, "Lunch and entrance tickets", "Obiad i bilety wstępu"),
              inclusionRows(inclusionsFor(tour.slug, tier))
                .map((what) => inclusionLabel(what, inclusionsFor(tour.slug, tier)[what], locale))
                .join(" · "),
            ],
            [
              `${planCopy.booking.arrival} / ${planCopy.booking.departure}`,
              `${planCopy.endpointsShort[booking.arrival]} / ${planCopy.endpointsShort[booking.departure]}`,
            ],
            [
              planCopy.booking.rooms,
              (["double", "twin", "single", "triple"] as const)
                .filter((room) => booking.rooms[room] > 0)
                .map((room) => `${booking.rooms[room]} × ${planCopy.booking[room]}`)
                .join(", ") || planCopy.booking.none,
            ],
            [planCopy.booking.language, planCopy.languages[booking.language]],
            [
              planCopy.booking.stay,
              {
                standard: planCopy.booking.stayStandard,
                upgrade: planCopy.booking.stayUpgrade,
                traditional: planCopy.booking.stayTraditional,
              }[booking.stayWish],
            ],
            ...(booking.arrival === "hotel" || booking.departure === "hotel"
              ? [[
                  tx(locale, "Pickup location", "Miejsce odbioru"),
                  booking.pickupLocation.trim() || planCopy.booking.none,
                ] as [string, string]]
              : []),
            ...(booking.plan.beachNights
              ? [[planCopy.booking.beachNights, String(booking.beachNights)] as [string, string]]
              : []),
            [
              messages.tripBuilder.travellersLabel,
              formatPartySummary(adults, children, 0, locale),
            ],
            [
              copy.booking.total,
              booking.total === null
                ? copy.booking.onRequest
                : formatPriceEur(booking.total, locale),
            ],
          ]}
        >
          <LocaleLink
            href={vip ? "/vip" : "/circuits"}
            className={buttonVariants({ variant: "petrol" })}
          >
            {vip ? tx(locale, "All VIP packages", "Wszystkie pakiety VIP") : copy.receipt.circuits}
          </LocaleLink>
        </RequestReceipt>
      ) : (
        <form
          id="circuit-form"
          noValidate
          onSubmit={submit}
          className="grid grid-cols-1 gap-x-8 pb-2 lg:grid-cols-[1fr_1.35fr]"
        >
          <div className={cn("self-start lg:rounded-[1.5rem] lg:bg-paper lg:p-5", details.isOpen && "max-lg:hidden")}>
            <div className="hidden lg:block">
              <ChoiceSummary booking={booking} onChange={onClose} />
            </div>
            {/* Phones have no side panel, so the choice is made here. */}
            <div className="space-y-3 lg:hidden">
              <TripOptions booking={booking} idPrefix="sheet" />
            </div>
          </div>
          <div className={cn(!details.isOpen && "max-lg:hidden")}>
            <div data-testid="sheet-chosen" className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-linen px-4 py-3 lg:hidden">
              <p className="text-[15px] leading-snug">{chosen}</p>
              <button
                type="button"
                data-testid="sheet-back"
                onClick={details.close}
                className="-my-2 min-h-11 shrink-0 cursor-pointer text-[15px] font-semibold text-accent underline underline-offset-4"
              >
                {tx(locale, "Change", "Zmień")}
              </button>
            </div>
            <h3 className="mb-3 text-xl max-lg:sr-only">{copy.contact.title}</h3>
            <ContactFields contact={contact} />
            <CircuitHotel booking={booking} />
            <JourneyOptions booking={booking} />
            <p className="mt-3 flex gap-2 text-[13px] leading-snug text-slate">
              <Info className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
              {copy.contact.demo}
            </p>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
