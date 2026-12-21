"use client";

import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import { formatPickupRanges } from "@/lib/pickupDisplay";
import { getListedHotel, hasHotelList, pickupTimesForHotel, plannedPickupText } from "@/lib/hotelPickup";
import { getPackagesCopy } from "@/lib/i18n/packages";
import type { PackageMinimum } from "@/lib/packages";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Copy, MessageCircle, Printer } from "lucide-react";
import { guideLanguageLabel } from "@/components/tours/CatalogueFilterFields";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { tx } from "@/lib/i18n/catalog";
import {
  circuitSeasonLabel,
  formatDateLocalized,
  formatDurationLocalized,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import {
  datesBetween,
  departureDates,
  proposalKey,
  weekdayOf,
  WEEK_ORDER,
  type CityEntry,
  type PriceListRow,
  type PriceTier,
  type ProposedPrice,
  type TierPrices,
} from "@/lib/priceList";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { useToday } from "@/lib/useToday";
import { addDaysToIsoDate, cn, parseIsoDate } from "@/lib/utils";
import type { DepartureHubSlug } from "@/types/domain";

export interface PackageRow {
  slug: string;
  title: string;
  excursions: number;
  titles: string[];
  minGuests: PackageMinimum;
  cities: Partial<Record<DepartureHubSlug, { price: number; combined: number; percent: number }>>;
  proposed: Partial<Record<DepartureHubSlug, number>>;
}

interface Props {
  locale: ActiveLocale;
  hubs: { slug: DepartureHubSlug; name: string }[];
  rows: PriceListRow[];
  packages: PackageRow[];
  proposals: ProposedPrice[];
  whatsappNumber: string | null;
}

type TierFilter = "all" | PriceTier;
const MAX_RANGE_DAYS = 31;
const URL_EVENT = "adaymore:price-list-url";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_EVENT, onChange);
  };
}

/** The page state lives in the address, so the link can be shared as it is. */
function useUrlState() {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const update = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
    window.dispatchEvent(new Event(URL_EVENT));
  }, []);
  return { params, update };
}

const isIso = (value: string | null): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !!parseIsoDate(value);

function weekdayNames(locale: ActiveLocale, style: "short" | "long") {
  const format = new Intl.DateTimeFormat(LOCALE_REGISTRY[locale].intlLocale, { weekday: style });
  // 2024-01-07 was a Sunday: index = day of the week (0 = Sunday).
  return Array.from({ length: 7 }, (_, day) => format.format(new Date(2024, 0, 7 + day)));
}

export function PriceListClient({ locale, hubs, rows, packages, proposals, whatsappNumber }: Props) {
  const { params, update } = useUrlState();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } = useTravelPreferences();
  const today = useToday();
  const [copied, setCopied] = useState(false);

  const hubSlugs = hubs.map((hub) => hub.slug);
  const requestedRegion = params.get("region") as DepartureHubSlug | null;
  const region: DepartureHubSlug =
    requestedRegion && hubSlugs.includes(requestedRegion)
      ? requestedRegion
      : isHydrated && hubSlugs.includes(preferredDepartureCity)
        ? preferredDepartureCity
        : hubSlugs[0];
  const regionName = hubs.find((hub) => hub.slug === region)?.name ?? region;

  const tierParam = params.get("tier");
  const tier: TierFilter = tierParam === "standard" || tierParam === "vip" ? tierParam : "all";
  const view = params.get("view") === "week" ? "week" : "list";
  const showProposed = params.get("proposed") === "1";

  // Dates: from tomorrow for two weeks unless the link says otherwise.
  const firstBookable = today ? addDaysToIsoDate(today, 1)! : null;
  const fromParam = params.get("from");
  const from = firstBookable ? (isIso(fromParam) && fromParam >= firstBookable ? fromParam : firstBookable) : null;
  const toParam = params.get("to");
  const latest = from ? addDaysToIsoDate(from, MAX_RANGE_DAYS - 1)! : null;
  const defaultTo = from ? addDaysToIsoDate(from, 13)! : null;
  const requestedTo = from && isIso(toParam) && toParam >= from ? toParam : defaultTo;
  const clamped = !!(requestedTo && latest && requestedTo > latest);
  const to = clamped ? latest : requestedTo;

  const dates = useMemo(() => (from && to ? datesBetween(from, to, MAX_RANGE_DAYS) : null), [from, to]);
  const shortDays = useMemo(() => weekdayNames(locale, "short"), [locale]);
  const longDays = useMemo(() => weekdayNames(locale, "long"), [locale]);

  const proposalMap = useMemo(
    () => new Map(proposals.map((p) => [proposalKey(p.slug, p.city, p.tier, p.option), p])),
    [proposals],
  );

  type Listed = { row: PriceListRow; entry: CityEntry; running: string[] | null; weekdays: number[] };
  const { excursions, circuits, notRunning } = useMemo(() => {
    const reference = today ? new Date() : null;
    const collator = new Intl.Collator(LOCALE_REGISTRY[locale].intlLocale);
    const listed: Listed[] = [];
    const idle: Listed[] = [];
    for (const row of rows) {
      const entry = row.cities[region];
      if (!entry) continue;
      if (tier !== "all" && !entry[tier]) continue;
      const running = dates && reference ? departureDates(row, entry, dates, reference) : null;
      const weekdays = running
        ? [...new Set(running.map(weekdayOf))]
        : [...entry.availability.availableDaysOfWeek];
      const item = { row, entry, running, weekdays };
      if (running && running.length === 0) idle.push(item);
      else listed.push(item);
    }
    const order = (a: Listed, b: Listed) =>
      a.row.durationDays - b.row.durationDays ||
      a.row.durationHours - b.row.durationHours ||
      collator.compare(a.row.title, b.row.title);
    listed.sort(order);
    idle.sort(order);
    return {
      excursions: listed.filter((item) => !item.row.circuit),
      circuits: listed.filter((item) => item.row.circuit),
      notRunning: idle,
    };
  }, [rows, region, tier, dates, today, locale]);

  // The hotel gives the exact pickup. A listed one is kept in the address (its
  // town's list only); a typed name stays on the page and goes with links from it.
  const hotel = getListedHotel(params.get("hotel"), region);
  const [typedHotel, setTypedHotel] = useState<string | null>(null);
  const [unlisted, setUnlisted] = useState<string | null>(null);
  const linkedHotelName = params.get("hotelName")?.slice(0, 120) ?? "";
  const unlistedHotel = hotel ? "" : (unlisted ?? linkedHotelName);
  const hotelChosen = !!hotel || unlistedHotel !== "";
  useLocaleSwitchCarry({ hotelName: unlistedHotel });

  const packagesCopy = getPackagesCopy(locale);
  const regionPackages = packages.filter((pkg) => pkg.cities[region]);

  const dateLabel = (iso: string) => formatDateLocalized(iso, locale, { day: "numeric", month: "short" });
  const rangeLabel = from && to ? `${dateLabel(from)} – ${dateLabel(to)}` : "";

  const setRegion = (slug: DepartureHubSlug) => {
    setTypedHotel("");
    setUnlisted("");
    update({ region: slug, hotel: null, hotelName: null });
    setPreferredDepartureCity(slug);
  };

  const copyLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("region", region);
    if (from) url.searchParams.set("from", from);
    if (to) url.searchParams.set("to", to);
    // A shared link should not say where someone is staying.
    url.searchParams.delete("hotel");
    url.searchParams.delete("hotelName");
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(tx(locale, "Copy this link:", "Skopiuj ten link:"), url.toString());
    }
  };

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        tx(
          locale,
          "Hello, I would like to ask about excursions from {0}, {1}.",
          "Dzień dobry, chcę zapytać o wycieczki z miasta {0}, {1}.",
          regionName,
          rangeLabel,
        ),
      )}`
    : null;

  const tierHeading = (key: PriceTier) =>
    key === "standard" ? tx(locale, "Standard", "Standard") : tx(locale, "VIP", "VIP");

  const bookHref = (item: Listed) => {
    const query = new URLSearchParams({ city: region });
    if (tier !== "all") query.set("tier", tier);
    if (!item.row.circuit && item.running?.[0]) query.set("date", item.running[0]);
    if (!item.row.circuit && hotel) query.set("hotel", hotel.id);
    else if (!item.row.circuit && unlistedHotel) query.set("hotelName", unlistedHotel);
    return `${item.row.path}?${query.toString()}`;
  };

  /** Clock times for excursions; circuits are timed with the guide instead. */
  const timesText = (item: { row: PriceListRow; entry: CityEntry }) => {
    if (item.row.circuit) {
      return `${circuitSeasonLabel(locale)} · ${tx(locale, "Timings arranged with your guide", "Godziny ustalasz z przewodnikiem")}`;
    }
    if (item.entry.hotelPickup) return hotelChosen ? pickupText(item.row.slug) : hotelPickupText(item.entry);
    if (!item.entry.departure) return tx(locale, "Pickup time confirmed by your guide", "Godzinę odbioru potwierdzi przewodnik");
    const leaves = tx(locale, "Leaves {0} · back {1}", "Wyjazd {0} · powrót {1}", item.entry.departure, item.entry.back);
    return hotelChosen ? `${leaves} · ${pickupText(item.row.slug)}` : leaves;
  };

  /** The chosen hotel's own time, or that the guide confirms it: never another hotel's. */
  const pickupText = (slug: string) => plannedPickupText(locale, slug, region, hotel?.id);

  /** The short form for the weekly table. */
  const weekTime = (item: Listed) => {
    if (!hotelChosen) {
      return item.entry.hotelPickup
        ? formatPickupRanges(locale, item.entry.hotelPickup, { labels: false })
        : item.entry.departure || tx(locale, "Pickup time confirmed by your guide", "Godzinę odbioru potwierdzi przewodnik");
    }
    return pickupTimesForHotel(item.row.slug, region, hotel?.id).length > 0
      ? pickupText(item.row.slug)
      : `${item.entry.hotelPickup || !item.entry.departure ? "" : `${item.entry.departure} · `}${tx(locale, "Pickup time confirmed by your guide", "Godzinę odbioru potwierdzi przewodnik")}`;
  };

  /** Djerba: the pickup depends on the hotel, so the list gives the range and says so. */
  const hotelPickupText = (entry: CityEntry) => {
    return tx(locale, "Hotel pickup {0} · exact time for your hotel", "Odbiór z hotelu {0} · dokładna godzina dla Twojego hotelu", formatPickupRanges(locale, entry.hotelPickup ?? []));
  };

  const daysText = (weekdays: number[]) =>
    weekdays.length === 7
      ? tx(locale, "Daily", "Codziennie")
      : WEEK_ORDER.filter((day) => weekdays.includes(day))
          .map((day) => shortDays[day])
          .join(", ");

  const languagesText = (entry: CityEntry) => {
    const names = [...new Set([...(entry.standard?.languages ?? []), ...(entry.vip?.languages ?? [])])];
    return names.map((name) => guideLanguageLabel(name, locale)).join(", ");
  };

  const priceCell = (row: PriceListRow, entry: CityEntry, tierKey: PriceTier) => {
    const prices: TierPrices | null = entry[tierKey];
    if (!prices) {
      return (
        <span className="text-slate">
          <span aria-hidden="true">—</span>
          <span className="sr-only">{tx(locale, "Not offered", "Niedostępne")}</span>
        </span>
      );
    }
    if (prices.from === null) {
      return <span className="font-semibold">{tx(locale, "On request", "Na zapytanie")}</span>;
    }
    const proposed = showProposed ? proposalMap.get(proposalKey(row.slug, region, tierKey, null)) : undefined;
    return (
      <div className="space-y-1">
        <p className="font-semibold tabular-nums" data-testid={`price-${tierKey}`}>
          {prices.options.length > 1 ? tx(locale, "from {0}", "od {0}", formatPriceEur(prices.from, locale)) : formatPriceEur(prices.from, locale)}
          {prices.status === "proposed" && (
            <>
              <sup aria-hidden="true" className="ml-0.5 font-normal text-slate">†</sup>
              <span className="sr-only"> ({tx(locale, "indicative", "orientacyjna")})</span>
            </>
          )}
        </p>
        {prices.options.length > 0 && (
          <ul className="space-y-0.5 text-[13px] leading-snug text-slate">
            {prices.options.map((option) => {
              const optionProposal = showProposed
                ? proposalMap.get(proposalKey(row.slug, region, tierKey, option.option))
                : undefined;
              return (
                <li key={option.option}>
                  {option.title}: <span className="tabular-nums text-ink">{formatPriceEur(option.price, locale)}</span>
                  {optionProposal && (
                    <span className="ml-1 font-semibold text-accent" data-testid="proposed-price">
                      → {formatPriceEur(optionProposal.proposed, locale)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {proposed && (
          <p className="text-[13px] font-semibold text-accent" data-testid="proposed-price">
            {tx(locale, "Proposed: {0}", "Propozycja: {0}", formatPriceEur(proposed.proposed, locale))}
          </p>
        )}
      </div>
    );
  };

  const tiersShown: PriceTier[] = tier === "all" ? ["standard", "vip"] : [tier];

  const productTable = (items: Listed[], caption: string, testId: string) => {
    if (items.length === 0) return null;
    return (
      <section className="mt-10 break-inside-avoid-page" data-testid={testId}>
        <h2 className="text-2xl">{caption}</h2>
        {/* Wide screens and print: a compact table. */}
        <div className="mt-4 hidden overflow-x-auto md:block print:block">
          <table className="w-full border-collapse text-left text-[15px]">
            <caption className="sr-only">
              {caption} · {regionName} {rangeLabel && `· ${rangeLabel}`}
            </caption>
            <thead>
              <tr className="border-b border-ink/20 text-[13px] uppercase tracking-[0.08em] text-slate">
                <th scope="col" className="py-2 pr-4 font-bold">{tx(locale, "Excursion", "Wycieczka")}</th>
                <th scope="col" className="py-2 pr-4 font-bold">{tx(locale, "Duration", "Czas trwania")}</th>
                <th scope="col" className="py-2 pr-4 font-bold">{tx(locale, "Departure days", "Dni wyjazdów")}</th>
                {tiersShown.map((key) => (
                  <th key={key} scope="col" className="py-2 pr-4 font-bold">
                    {tierHeading(key)}
                  </th>
                ))}
                <th scope="col" className="py-2 pr-4 font-bold">{tx(locale, "Guide languages*", "Języki przewodnika*")}</th>
                <th scope="col" className="py-2 font-bold print:hidden">
                  <span className="sr-only">{tx(locale, "Booking", "Rezerwacja")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.row.slug} className="border-b border-ink/10 align-top" data-testid="price-row" data-slug={item.row.slug}>
                  <th scope="row" className="py-3 pr-4 font-semibold">
                    <LocaleLink href={bookHref(item)} className="hover:text-accent">
                      {item.row.title}
                    </LocaleLink>
                    <p data-testid="row-times" className="mt-1 text-[13px] font-normal text-slate tabular-nums">
                      {timesText(item)}
                    </p>
                  </th>
                  <td className="py-3 pr-4">{formatDurationLocalized(item.row.durationHours, item.row.durationDays, locale)}</td>
                  <td className="py-3 pr-4">{daysText(item.weekdays)}</td>
                  {tiersShown.map((key) => (
                    <td key={key} className="py-3 pr-4">
                      {priceCell(item.row, item.entry, key)}
                    </td>
                  ))}
                  <td className="py-3 pr-4 text-[14px] text-slate">{languagesText(item.entry)}</td>
                  <td className="py-3 print:hidden">
                    <LocaleLink href={bookHref(item)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      {item.row.circuit ? tx(locale, "View circuit", "Zobacz objazd") : tx(locale, "View and book", "Zobacz i zarezerwuj")}
                    </LocaleLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Phones: one card per product. */}
        <ul className="mt-4 grid gap-3 md:hidden print:hidden">
          {items.map((item) => (
            <li key={item.row.slug} className="rounded-2xl border border-sand bg-paper p-4" data-testid="price-card" data-slug={item.row.slug}>
              <h3 className="text-lg leading-snug">
                <LocaleLink href={bookHref(item)} className="hover:text-accent">
                  {item.row.title}
                </LocaleLink>
              </h3>
              <p data-testid="row-times" className="mt-1 text-[14px] text-slate">
                {formatDurationLocalized(item.row.durationHours, item.row.durationDays, locale)} ·{" "}
                {timesText(item)}
              </p>
              <p className="mt-1 text-[14px]">
                <span className="text-slate">{tx(locale, "Departure days", "Dni wyjazdów")}: </span>
                {daysText(item.weekdays)}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {tiersShown.map((key) => (
                  <div key={key}>
                    <dt className="text-[12px] font-bold uppercase tracking-[0.08em] text-slate">{tierHeading(key)}</dt>
                    <dd className="mt-1">
                      {priceCell(item.row, item.entry, key)}
                    </dd>
                  </div>
                ))}
              </dl>
              {languagesText(item.entry) && (
                <p className="mt-3 text-[13px] text-slate">
                  {tx(locale, "Guide languages*", "Języki przewodnika*")}: {languagesText(item.entry)}
                </p>
              )}
              <LocaleLink href={bookHref(item)} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3 w-full justify-center")}>
                {item.row.circuit ? tx(locale, "View circuit", "Zobacz objazd") : tx(locale, "View and book", "Zobacz i zarezerwuj")}
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  const weekItems = [...excursions, ...circuits];

  return (
    <div className="page-shell pb-16 sm:pb-24">
      {/* Printed heading: what this sheet covers and where it came from. */}
      <div className="hidden print:block">
        <p className="text-sm font-bold uppercase tracking-[0.12em]">adaymore</p>
        <p className="mt-1 text-xl font-semibold">
          {tx(locale, "Price list · {0}", "Cennik · {0}", regionName)} {rangeLabel && `· ${rangeLabel}`}
        </p>
        {hotelChosen && (
          <p className="mt-1">
            {tx(locale, "Your hotel", "Twój hotel")}: {hotel?.display ?? unlistedHotel}
          </p>
        )}
      </div>

      <form
        className="no-print mt-8 grid gap-4 rounded-[1.5rem] border border-sand bg-paper p-4 sm:p-5 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr]"
        onSubmit={(event) => event.preventDefault()}
        aria-label={tx(locale, "Price list filters", "Filtry cennika")}
      >
        <label className="grid gap-1.5 text-sm font-semibold">
          {tx(locale, "Town you stay in", "Miasto pobytu")}
          <select
            data-testid="price-list-region"
            className="min-h-11 rounded-xl border border-sand bg-ivory px-3 text-[15px] font-normal"
            value={region}
            onChange={(event) => setRegion(event.target.value as DepartureHubSlug)}
          >
            {hubs.map((hub) => (
              <option key={hub.slug} value={hub.slug}>
                {hub.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          {tx(locale, "From", "Od")}
          <input
            type="date"
            data-testid="price-list-from"
            className="min-h-11 rounded-xl border border-sand bg-ivory px-3 text-[15px] font-normal"
            value={from ?? ""}
            min={firstBookable ?? undefined}
            onChange={(event) => update({ from: event.target.value || null })}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          {tx(locale, "To", "Do")}
          <input
            type="date"
            data-testid="price-list-to"
            className="min-h-11 rounded-xl border border-sand bg-ivory px-3 text-[15px] font-normal"
            value={to ?? ""}
            min={from ?? undefined}
            max={latest ?? undefined}
            onChange={(event) => update({ to: event.target.value || null })}
          />
        </label>
        <fieldset className="grid gap-1.5">
          <legend className="text-sm font-semibold">{tx(locale, "Experience", "Wariant")}</legend>
          <div className="flex flex-wrap gap-2 pt-1.5">
            {(["all", "standard", "vip"] as const).map((key) => (
              <label
                key={key}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold md:min-h-9",
                  tier === key ? "border-petrol bg-petrol text-ivory" : "border-sand bg-ivory",
                )}
              >
                <input
                  type="radio"
                  name="price-list-tier"
                  className="sr-only"
                  value={key}
                  checked={tier === key}
                  onChange={() => update({ tier: key === "all" ? null : key })}
                />
                {key === "all" ? tx(locale, "Both", "Oba") : tierHeading(key)}
              </label>
            ))}
          </div>
        </fieldset>
        {hasHotelList(region) && (
          <div className="lg:col-span-4 lg:max-w-xl">
            {/* Mounted again for each town, and once the address can be read. */}
            <HotelPickupPicker
              key={`${region}-${today ? "ready" : "server"}`}
              city={region}
              testId="price-list"
              className="[&_label]:text-sm [&_label]:font-semibold [&_label]:text-ink"
              value={{ hotelId: hotel?.id, hotelText: hotel?.display ?? typedHotel ?? linkedHotelName }}
              listedNote={tx(
                locale,
                "Your pickup time is shown with each excursion below. Tunisian time; your guide reconfirms it.",
                "Godzinę odbioru zobaczysz przy każdej wycieczce poniżej. Czas tunezyjski; przewodnik ją potwierdza.",
              )}
              onChange={(next) => {
                setTypedHotel(next.hotelText ?? "");
                setUnlisted("");
                if (next.hotelId || params.has("hotel") || params.has("hotelName")) {
                  update({ hotel: next.hotelId ?? null, hotelName: null });
                }
              }}
              onUnlisted={setUnlisted}
            />
          </div>
        )}
      </form>

      {clamped && (
        <p className="no-print mt-3 text-sm text-slate">
          {tx(locale, "The list covers up to {0} days at a time.", "Cennik obejmuje maksymalnie {0} dni naraz.", MAX_RANGE_DAYS)}
        </p>
      )}

      <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={tx(locale, "View", "Widok")} className="inline-flex rounded-full border border-sand bg-paper p-1">
          {(["list", "week"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              data-testid={`price-list-view-${key}`}
              className={cn(
                "min-h-10 rounded-full px-4 text-sm font-semibold",
                view === key ? "bg-ink text-ivory" : "text-ink hover:bg-linen",
              )}
              onClick={() => update({ view: key === "list" ? null : key })}
            >
              {key === "list" ? tx(locale, "Prices", "Ceny") : tx(locale, "Weekly schedule", "Plan tygodnia")}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={copyLink} data-testid="price-list-share">
            <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
            {tx(locale, "Copy link", "Kopiuj link")}
          </button>
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => window.print()} data-testid="price-list-print">
            <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
            {tx(locale, "Print or save as PDF", "Drukuj lub zapisz jako PDF")}
          </button>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
              data-testid="price-list-whatsapp"
            >
              <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
              {tx(locale, "Ask on WhatsApp", "Zapytaj na WhatsAppie")}
            </a>
          )}
          <span role="status" aria-live="polite" className="text-sm text-slate">
            {copied ? tx(locale, "Link copied", "Link skopiowany") : ""}
          </span>
        </div>
      </div>

      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed" data-testid="price-list-summary">
        {today
          ? tx(
              locale,
              "{0, plural, one {# trip leaves} other {# trips leave}} from {1} between {2}.",
              "Wyjazdy z miasta {1} w terminie {2}: {0}.",
              excursions.length + circuits.length,
              regionName,
              rangeLabel,
            )
          : tx(locale, "Trips that leave from {0}.", "Wycieczki z wyjazdem z miasta {0}.", regionName)}{" "}
        <span className="text-slate">
          {tx(
            locale,
            "Departure days follow the usual weekly schedule; they are not live availability. The operator confirms every booking.",
            "Dni wyjazdów pokazują zwykły plan tygodnia, a nie bieżącą dostępność. Każdą rezerwację potwierdza organizator.",
          )}
        </span>
      </p>

      <label className="no-print mt-4 inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[var(--color-petrol,#0b4f58)]"
          checked={showProposed}
          onChange={(event) => update({ proposed: event.target.checked ? "1" : null })}
          data-testid="price-list-proposed"
        />
        <span>
          <span className="font-semibold">{tx(locale, "Show proposed competitive prices", "Pokaż proponowane ceny konkurencyjne")}</span>{" "}
          <span className="text-slate">
            {tx(locale, "(preview for the operator; not bookable)", "(podgląd dla organizatora; bez rezerwacji)")}
          </span>
        </span>
      </label>

      {view === "list" ? (
        <>
          {productTable(excursions, tx(locale, "Excursions", "Wycieczki"), "price-list-excursions")}
          {productTable(circuits, tx(locale, "Multi-day circuits", "Objazdy wielodniowe"), "price-list-circuits")}

          {regionPackages.length > 0 && (
            <section className="mt-10 break-inside-avoid-page" data-testid="price-list-packages">
              <h2 className="text-2xl">{tx(locale, "Packages", "Pakiety")}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {regionPackages.map((pkg) => {
                  const quote = pkg.cities[region]!;
                  const proposed = showProposed ? pkg.proposed[region] : undefined;
                  return (
                    <li key={pkg.slug} className="rounded-2xl border border-sand bg-paper p-4">
                      <h3 className="text-lg leading-snug">
                        <LocaleLink href={`/packages/${pkg.slug}`} className="hover:text-accent">
                          {pkg.title}
                        </LocaleLink>
                      </h3>
                      <p className="mt-1 text-[14px] text-slate">
                        {pkg.titles.join(" · ")}
                      </p>
                      <p className="mt-2 tabular-nums">
                        <span className="text-xl font-semibold">{formatPriceEur(quote.price, locale)}</span>{" "}
                        <span className="text-[14px]">{tx(locale, "Standard, per person", "Standard, za osobę")}</span>
                      </p>
                      <p className="text-[14px] font-semibold text-petrol">{packagesCopy.allIncluded(pkg.excursions)}</p>
                      <p className="text-[13px] text-slate">
                        {tx(
                          locale,
                          "Separately {0} · you save {1}%",
                          "Osobno {0} · oszczędzasz {1}%",
                          formatPriceEur(quote.combined, locale),
                          quote.percent,
                        )}
                      </p>
                      <p className="text-[13px] text-slate">
                        {pkg.minGuests ? packagesCopy.minimum(pkg.minGuests.value) : packagesCopy.minimumUnset}
                        {pkg.minGuests?.status === "proposed" && ` · ${packagesCopy.minimumProposed}`}
                      </p>
                      {proposed !== undefined && proposed !== quote.price && (
                        <p className="mt-1 text-[13px] font-semibold text-accent" data-testid="proposed-price">
                          {tx(locale, "Proposed: {0}", "Propozycja: {0}", formatPriceEur(proposed, locale))}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      ) : (
        <section className="mt-10" data-testid="price-list-week">
          <h2 className="text-2xl">{tx(locale, "Weekly schedule from {0}", "Plan tygodnia z miasta {0}", regionName)}</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-7 print:grid-cols-7">
            {WEEK_ORDER.map((day) => {
              const leaving = weekItems.filter((item) => item.weekdays.includes(day));
              const onDates = dates?.filter((date) => weekdayOf(date) === day) ?? [];
              return (
                <li key={day} className="rounded-2xl border border-sand bg-paper p-3" data-testid={`week-day-${day}`}>
                  <h3 className="text-base font-semibold">{longDays[day]}</h3>
                  {onDates.length > 0 && (
                    <p className="text-[12px] text-slate">{onDates.map(dateLabel).join(", ")}</p>
                  )}
                  {leaving.length === 0 ? (
                    <p className="mt-2 text-[13px] text-slate">{tx(locale, "No departures", "Brak wyjazdów")}</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {leaving.map((item) => {
                        const prices = tiersShown
                          .map((key) => item.entry[key]?.from)
                          .filter((p): p is number => typeof p === "number");
                        return (
                          <li key={item.row.slug} className="text-[13px] leading-snug">
                            {!item.row.circuit && (
                              <>
                                <span
                                  data-testid="week-time"
                                  data-slug={item.row.slug}
                                  className={cn("tabular-nums text-slate", hotelChosen && "block")}
                                >
                                  {weekTime(item)}
                                </span>{" "}
                              </>
                            )}
                            <LocaleLink href={bookHref(item)} className="font-semibold hover:text-accent">
                              {item.row.title}
                            </LocaleLink>
                            {prices.length > 0 && (
                              <span className="block tabular-nums text-slate">
                                {tx(locale, "from {0}", "od {0}", formatPriceEur(Math.min(...prices), locale))}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {notRunning.length > 0 && (
        <details className="no-print mt-8 rounded-2xl border border-sand bg-paper p-4">
          <summary className="cursor-pointer text-[15px] font-semibold">
            {tx(
              locale,
              "{0, plural, one {# more trip from {1} does not run on these dates} other {# more trips from {1} do not run on these dates}}",
              "Pozostałe wycieczki z miasta {1}, które nie kursują w tym terminie: {0}",
              notRunning.length,
              regionName,
            )}
          </summary>
          <ul className="mt-3 grid gap-1 text-[14px] sm:grid-cols-2">
            {notRunning.map((item) => (
              <li key={item.row.slug}>
                <LocaleLink href={item.row.path} className="hover:text-accent">
                  {item.row.title}
                </LocaleLink>{" "}
                <span className="text-slate">· {daysText([...item.entry.availability.availableDaysOfWeek])}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-10 max-w-3xl space-y-2 text-[13px] leading-snug text-slate">
        <p>
          {tx(
            locale,
            "Prices are per adult in euros. Child rates are not set yet; the operator confirms them with your booking.",
            "Ceny za osobę dorosłą w euro. Ceny dla dzieci nie są jeszcze ustalone; organizator potwierdza je przy rezerwacji.",
          )}
        </p>
        <p>
          {tx(
            locale,
            "† Indicative: a price that is waiting for the operator's approval.",
            "† Orientacyjna: cena, która czeka na akceptację organizatora.",
          )}
        </p>
        <p>
          {tx(
            locale,
            "*Guide languages are those listed in the draft programme. The operator confirms the guide's language with each booking, so not every language is available on every date.",
            "*Języki przewodnika pochodzą z roboczego programu. Organizator potwierdza język przewodnika przy każdej rezerwacji, więc nie każdy język jest dostępny w każdym terminie.",
          )}
        </p>
        {showProposed && (
          <p>
            {tx(
              locale,
              "Proposed prices come from a comparison with a competitor's published 2026 prices. They are shown for the operator's decision only and are never charged.",
              "Ceny proponowane wynikają z porównania z opublikowanymi cenami konkurencji na 2026 rok. Pokazujemy je wyłącznie do decyzji organizatora i nigdy nie są pobierane.",
            )}
          </p>
        )}
        {!whatsappNumber && (
          <p>
            {tx(
              locale,
              "WhatsApp will be added here once the operator confirms its number. Until then, please use the enquiry form.",
              "WhatsApp pojawi się tutaj, gdy organizator potwierdzi numer. Do tego czasu prosimy o formularz zapytania.",
            )}{" "}
            <LocaleLink href="/contact" className="font-semibold text-ink underline underline-offset-2">
              {tx(locale, "Enquiry form", "Formularz zapytania")}
            </LocaleLink>
          </p>
        )}
      </div>
    </div>
  );
}
