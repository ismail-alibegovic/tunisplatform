"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ArrowRight } from "lucide-react";
import { ContactFields, useContact } from "@/components/journeys/ContactFields";
import { Counter } from "@/components/journeys/Counter";
import { RequestReceipt } from "@/components/journeys/RequestReceipt";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { DEPARTURE_MINIMUM, getDepartureRuleCopy } from "@/lib/departureRule";
import type { PickupSelection } from "@/lib/djerbaPickup";
import { getListedHotel } from "@/lib/hotelPickup";
import {
  formatDateLocalized,
  formatDaysCount,
  formatPartySummary,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { fitPackage, type PackageFitTour } from "@/lib/packageFit";
import { packagePartyTotal, type ExcursionPackage, type PackageQuote } from "@/lib/packages";
import { quoteService } from "@/lib/services/quoteService";
import { daysBetween } from "@/lib/tripPlan";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";
import type { CustomTripRequest, DepartureHubSlug } from "@/types/domain";

/** Requests hold at most this many days; a longer stay is told in the notes. */
const MAX_REQUEST_DAYS = 14;
const MAX_PARTY = 16;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const LABEL = "block text-[13px] font-medium text-slate";
const noSubscription = () => () => {};

type PackageOnPage = Pick<ExcursionPackage, "slug" | "tours" | "status"> & { title: string };

interface PackageBookingData {
  pkg: PackageOnPage;
  /** One per town the whole package leaves from; the first is shown until the guest chooses. */
  quotes: PackageQuote[];
  tours: (PackageFitTour & { title: string })[];
  /** Days the package fills, one excursion per day. */
  days: number;
  season: string | null;
}

function usePackageBooking({ pkg, quotes, tours, days, season }: PackageBookingData) {
  const [city, setCity] = useState<DepartureHubSlug | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  // Town, stay and party can arrive in the link, or from this page in another language.
  const search = useSyncExternalStore(noSubscription, () => window.location.search, () => "");
  const [seenSearch, setSeenSearch] = useState("");
  if (search !== seenSearch) {
    setSeenSearch(search);
    const params = new URLSearchParams(search);
    const wanted = quotes.find((q) => q.city === params.get("city"));
    if (wanted) setCity(wanted.city);
    if (ISO_DATE.test(params.get("from") ?? "")) setFrom(params.get("from")!);
    if (ISO_DATE.test(params.get("to") ?? "")) setTo(params.get("to")!);
    const count = (key: string, min: number, set: (n: number) => void) => {
      const raw = params.get(key) ?? "";
      if (/^\d{1,2}$/.test(raw)) set(Math.min(MAX_PARTY, Math.max(min, Number(raw))));
    };
    count("adults", 1, setAdults);
    count("children", 0, setChildren);
  }

  const quote = quotes.find((q) => q.city === city) ?? quotes[0];
  useLocaleSwitchCarry({
    city,
    from: from || null,
    to: to || null,
    adults: adults === 2 ? null : String(adults),
    children: children === 0 ? null : String(children),
  });

  const today = useToday();
  const stay = ISO_DATE.test(from) && ISO_DATE.test(to) && to >= from ? daysBetween(from, to) + 1 : null;
  const fit =
    stay === null
      ? null
      : fitPackage(pkg, new Map(tours.map((tour) => [tour.slug, tour])), quote.city, from, to);

  return {
    pkg, quotes, tours, days, season, quote, from, to, adults, children, today, stay, fit,
    price: packagePartyTotal(quote, adults, children),
    setCity, setFrom, setTo, setAdults, setChildren,
  };
}

type Booking = ReturnType<typeof usePackageBooking>;
const BookingContext = createContext<Booking | null>(null);

function useBooking(): Booking {
  const booking = useContext(BookingContext);
  if (!booking) throw new Error("Package booking parts need PackageBookingProvider");
  return booking;
}

/** Keeps every price on the package page on the same town. */
export function PackageBookingProvider({ children, ...data }: PackageBookingData & { children: ReactNode }) {
  return <BookingContext value={usePackageBooking(data)}>{children}</BookingContext>;
}

const useTown = () => {
  const { locale } = useLocale();
  return (slug: DepartureHubSlug) => getDepartureHubMeta(slug, locale)?.name ?? slug;
};

/** The price per person from the chosen town, beside what the same excursions cost one by one. */
export function PackagePrice() {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  const town = useTown();
  const { quote, tours } = useBooking();
  return (
    <div
      data-testid="package-summary-price"
      className="on-dark flex h-full flex-col justify-end rounded-[1.5rem] bg-petrol-deep p-5 text-ivory lg:rounded-b-none"
    >
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[2.4rem] font-extrabold leading-none tabular-nums tracking-[-0.05em]">
          {formatPriceEur(quote.price, locale)}
        </span>
        <s className="font-semibold tabular-nums text-ivory/80 decoration-terracotta decoration-2">
          <span className="sr-only">{copy.wasPrice} </span>
          {formatPriceEur(quote.combined, locale)}
        </s>
        <span className="font-semibold">{copy.perPerson}</span>
        <span className="ml-auto rounded-full bg-terracotta px-2.5 py-0.5 text-[14px] font-bold tabular-nums text-petrol-deep">
          −{quote.savingPercent}%
        </span>
      </p>
      <p data-testid="package-all-included" className="mt-2 font-bold">
        {copy.allIncluded(tours.length)}
      </p>
      <p className="text-[14px] leading-snug tabular-nums text-ivory/80">
        {copy.separatelyLine(formatPriceEur(quote.combined, locale), formatPriceEur(quote.saving, locale))}
        {" · "}
        {copy.departing(town(quote.city))}
      </p>
    </div>
  );
}

/** What one of the package's excursions costs on its own, from the chosen town. */
export function PackageItemPrice({ slug }: { slug: string }) {
  const { locale } = useLocale();
  const { quote } = useBooking();
  return formatPriceEur(quote.items.find((item) => item.slug === slug)!.price, locale);
}

function StayMessage({ asked }: { asked: boolean }) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale).booking;
  const { stay, fit, days, season, tours } = useBooking();
  let text: string | null = null;
  if (fit === null) text = asked || stay !== null ? copy.datesNeeded : null;
  else if (fit.ok) text = copy.fits(tours.length);
  else if (fit.reason === "short") text = copy.short(formatDaysCount(days, locale));
  else if (fit.reason === "season" && season) text = copy.season(season);
  else text = copy.noFit;
  return (
    <p
      id="package-stay-message"
      data-testid="package-stay-message"
      aria-live="polite"
      className={cn(text && "mt-2", "text-[13px] leading-snug", fit?.ok ? "text-olive" : "font-semibold text-accent")}
    >
      {text}
    </p>
  );
}

function PartyTotal({ testId }: { testId: string }) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  const { adults, children, price } = useBooking();
  const parts = [`${adults} × ${formatPriceEur(price.perAdult, locale)}`];
  if (children > 0) parts.push(`${children} × ${formatPriceEur(price.perChild, locale)}`);
  return (
    <div data-testid={testId} className="border-t border-ink/15 pt-3">
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-slate">{copy.party(formatPartySummary(adults, children, 0, locale))}</span>
        <span className="text-[1.9rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
          {formatPriceEur(price.total, locale)}
        </span>
      </p>
      <p className="mt-1 text-right text-[13px] tabular-nums text-slate">{parts.join(" + ")}</p>
      {children > 0 && <p className="mt-1 text-right text-[13px] text-slate">{copy.booking.childRule}</p>}
    </div>
  );
}

/** Two steps on one card: town, stay and party, then the guest's details. Going back keeps both. */
export function PackageBookingForm() {
  const { locale, messages } = useLocale();
  const copy = getPackagesCopy(locale);
  const journeys = getJourneysCopy(locale);
  const rule = getDepartureRuleCopy(locale);
  const town = useTown();
  const booking = useBooking();
  const { pkg, quote, quotes, tours, from, to, adults, children, today, stay, fit, price } = booking;
  const contact = useContact("package");
  const [step, setStep] = useState<1 | 2>(1);
  const [asked, setAsked] = useState(false);
  const [pickup, setPickup] = useState<PickupSelection>({});
  const [hotelLater, setHotelLater] = useState(false);
  const [receipt, setReceipt] = useState<CustomTripRequest | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The contact step is a step in the browser's history, so Back returns to the choice.
  useEffect(() => {
    const onPop = () => setStep(window.history.state?.packageContact ? 2 : 1);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const toContact = () => {
    setAsked(true);
    if (!fit?.ok) {
      document.getElementById(from ? "package-to" : "package-from")?.focus();
      return;
    }
    moved.current = true;
    window.history.pushState({ ...window.history.state, packageContact: true }, "");
    setStep(2);
  };
  const toChoice = () => {
    moved.current = true;
    if (window.history.state?.packageContact) window.history.back();
    else setStep(1);
  };

  const changeCity = (next: DepartureHubSlug) => {
    // Each town has its own hotel list; a hotel chosen before stays as text.
    if (pickup.hotelId) {
      setPickup({ hotelText: getListedHotel(pickup.hotelId, quote.city)?.display ?? pickup.hotelText });
    }
    booking.setCity(next);
  };

  const hotel = hotelLater ? "" : (pickup.hotelText?.trim() ?? "");
  const dates = stay ? `${formatDateLocalized(from, locale)} – ${formatDateLocalized(to, locale)}` : "";
  const people = formatPartySummary(adults, children, 0, locale);

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!fit?.ok || stay === null) return toChoice();
    if (!contact.validate()) return;
    const title = (slug: string) => tours.find((tour) => tour.slug === slug)?.title ?? slug;
    setReceipt(
      quoteService.submitCustomTripRequest({
        departureCitySlug: quote.city,
        preferredStartDate: from,
        durationDays: Math.min(MAX_REQUEST_DAYS, stay),
        adults,
        children,
        preferredStyle: children > 0 ? "family" : "small-group",
        interests: [],
        selectedTourSlugs: [...pkg.tours],
        budgetBand: "comfort",
        packageOffer: {
          slug: pkg.slug,
          eligible: true,
          subtotalPerAdult: quote.combined,
          supplementsPerAdult: 0,
          discountPerAdult: quote.saving,
          totalPerAdult: price.perAdult,
          perChild: price.perChild,
          total: price.total,
          status: pkg.status,
        },
        pickupHotel: hotel || undefined,
        leadTraveller: contact.lead,
        notes: [
          contact.values.notes.trim(),
          `${copy.booking.stay}: ${dates}`,
          `${copy.booking.possibleDays}: ${fit.days.map((d) => `${title(d.slug)} ${formatDateLocalized(d.date, locale)}`).join("; ")}`,
        ]
          .filter(Boolean)
          .join("\n")
          .slice(0, 2000),
        locale,
      }),
    );
  };

  if (receipt) {
    return (
      <div data-testid="package-receipt">
        <RequestReceipt
          reference={receipt.reference ?? ""}
          onEdit={() => setReceipt(null)}
          notice={copy.booking.receiptNotice}
          rows={[
            [copy.planTitle, pkg.title],
            [copy.booking.city, town(quote.city)],
            [copy.booking.stay, dates],
            [messages.tripBuilder.travellersLabel, people],
            [copy.booking.total, formatPriceEur(price.total, locale)],
            [copy.booking.hotel, hotel || copy.booking.toConfirm],
          ]}
        >
          <LocaleLink href="/packages" className={buttonVariants({ variant: "ghost" })}>
            {copy.back}
          </LocaleLink>
        </RequestReceipt>
      </div>
    );
  }

  return (
    <div className="rounded-[1.5rem] bg-paper p-5 lg:rounded-t-none">
      <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-28 text-xl focus:outline-none">
        {step === 1 ? copy.booking.title : journeys.contact.title}
      </h2>

      <div hidden={step !== 1} className="mt-3 space-y-3">
        <div>
          <label htmlFor="package-city" className={LABEL}>{copy.booking.city}</label>
          <select
            id="package-city"
            data-testid="package-city"
            value={quote.city}
            onChange={(event) => changeCity(event.target.value as DepartureHubSlug)}
            className="field mt-1.5"
          >
            {quotes.map((q) => (
              <option key={q.city} value={q.city}>
                {town(q.city)} · {formatPriceEur(q.price, locale)}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className={LABEL}>{copy.booking.stay}</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            {(
              [
                ["package-from", copy.booking.from, from, booking.setFrom, today ?? undefined],
                ["package-to", copy.booking.to, to, booking.setTo, from || (today ?? undefined)],
              ] as const
            ).map(([id, label, value, set, min]) => (
              <div key={id} className="min-w-0">
                <label htmlFor={id} className="text-[13px] font-medium">{label}</label>
                <input
                  id={id}
                  data-testid={id}
                  type="date"
                  min={min}
                  value={value}
                  onChange={(event) => set(event.target.value)}
                  aria-describedby="package-stay-message"
                  aria-invalid={asked && !fit?.ok ? "true" : undefined}
                  className="field mt-1 w-full min-w-0 tabular-nums"
                />
              </div>
            ))}
          </div>
          <StayMessage asked={asked} />
        </fieldset>
        <div>
          <Counter id="package-adults" label={journeys.booking.adults} value={adults} min={1} max={MAX_PARTY} onChange={booking.setAdults} />
          <Counter id="package-children" label={journeys.booking.children} value={children} min={0} max={MAX_PARTY} onChange={booking.setChildren} />
        </div>
        <PartyTotal testId="package-total" />
        <p data-testid="package-rule" className="text-[13px] leading-snug text-slate">{rule.line}</p>
        <Button size="lg" data-testid="package-continue" onClick={toContact} className="w-full">
          {copy.book} <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
        <p className="text-center text-[13px] text-slate">{journeys.booking.free}</p>
      </div>

      <form noValidate hidden={step !== 2} onSubmit={send} className="mt-3 space-y-3">
        <div data-testid="package-review" className="rounded-2xl bg-linen px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <p className="font-bold leading-snug">{pkg.title}</p>
            <button
              type="button"
              data-testid="package-change"
              onClick={toChoice}
              className="-my-2 min-h-11 shrink-0 cursor-pointer px-1 text-sm font-semibold text-accent underline underline-offset-4"
            >
              {copy.booking.change}
            </button>
          </div>
          <p className="mt-1 text-[14px] leading-snug text-slate">
            {copy.departing(town(quote.city))}
            <br />
            {dates}
          </p>
          <div className="mt-2">
            <PartyTotal testId="package-review-total" />
          </div>
          <p className="mt-2 text-[13px] leading-snug text-slate">{rule.line}</p>
          {adults + children < DEPARTURE_MINIMUM && (
            <p data-testid="package-below-four" className="mt-1 text-[13px] leading-snug text-slate">{rule.below}</p>
          )}
        </div>

        <ContactFields contact={contact} />

        <div>
          <p className="text-[15px] text-slate">{copy.booking.hotel}</p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              data-testid="package-hotel-later"
              checked={hotelLater}
              onChange={(event) => setHotelLater(event.target.checked)}
              className="h-5 w-5 shrink-0 accent-petrol"
            />
            {copy.booking.hotelLater}
          </label>
          <div hidden={hotelLater}>
            <HotelPickupPicker
              key={quote.city}
              city={quote.city}
              value={pickup}
              onChange={setPickup}
              listedNote={copy.booking.pickupNote}
              promptNote={copy.booking.pickupNote}
              testId="package-pickup"
            />
          </div>
        </div>

        <Button type="submit" size="lg" data-testid="package-send" className="w-full">
          {journeys.booking.send}
        </Button>
        <p className="text-center text-[13px] leading-snug text-slate">{journeys.contact.demo}</p>
      </form>
    </div>
  );
}

/** On phones: the price and the way to the form, until the form is on screen. */
export function PackageMobileBar({ targetId }: { targetId: string }) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  const town = useTown();
  const { quote } = useBooking();
  const [formInView, setFormInView] = useState(false);
  useEffect(() => {
    const node = document.getElementById(targetId);
    if (!node) return;
    // Once reached, the form carries its own button; below it there is nothing left to book.
    const observer = new IntersectionObserver(([entry]) =>
      setFormInView(entry.isIntersecting || entry.boundingClientRect.top < 0),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [targetId]);
  if (formInView) return null;
  return (
    <div
      data-action-bar
      data-testid="package-mobile-bar"
      className="no-print fixed inset-x-3 bottom-[calc(var(--bar-bottom)+max(0.5rem,var(--bar-safe)))] z-30 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-[1.25rem] bg-paper px-3.5 py-2.5 shadow-[0_12px_34px_-12px_rgba(4,42,48,0.45)] ring-1 ring-sand lg:hidden"
    >
      <p className="min-w-0 leading-tight">
        <span className="block truncate text-[13px] text-slate">{copy.departing(town(quote.city))}</span>
        <span className="text-xl font-extrabold tabular-nums tracking-[-0.04em]">{formatPriceEur(quote.price, locale)}</span>{" "}
        <span className="text-[13px]">{copy.perPerson}</span>
      </p>
      <a href={`#${targetId}`} className={buttonVariants({ className: "shrink-0" })}>{copy.book}</a>
    </div>
  );
}
