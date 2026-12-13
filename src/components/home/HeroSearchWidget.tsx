"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Compass,
  Globe,
  MapPin,
  Minus,
  Plus,
  Search,
  Sun,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_COUNTRY_SLUG,
  getAllCountries,
  getLocalizedCountryCopy,
} from "@/config/countries";
import {
  getLocalizedDepartureHubs,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getSeasonShortLabel } from "@/lib/availability";
import { pluralizePl } from "@/lib/i18n/formatting";
import { toIsoDateString } from "@/lib/utils";
import {
  SEASONS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
} from "@/types/domain";

const MIN_TRAVELLERS = 1;
const MAX_TRAVELLERS = 12;

export function HeroSearchWidget() {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const {
    preferredCountry,
    preferredDepartureCity,
    setPreferredDepartureCity,
    isHydrated,
  } = useTravelPreferences();

  const [country] = useState<string>(
    isHydrated ? preferredCountry : DEFAULT_COUNTRY_SLUG,
  );
  const [cityOverride, setCityOverride] = useState<DepartureHubSlug | null>(
    null,
  );
  const [date, setDate] = useState<string>("");
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [travellers, setTravellers] = useState<number>(2);

  const city: DepartureHubSlug =
    cityOverride ?? (isHydrated ? preferredDepartureCity : "monastir");
  const minDate = toIsoDateString(new Date());

  const countries = getAllCountries();
  const localizedHubs = getLocalizedDepartureHubs(locale);
  const localizedCategories = getLocalizedExperienceCategories(locale);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPreferredDepartureCity(city);

    const params = new URLSearchParams();
    params.set("country", country);
    params.set("city", city);
    if (date) {
      params.set("date", date);
    }
    if (season && season !== "all") {
      params.set("season", season);
    }
    if (category && category !== "all") {
      params.set("category", category);
    }
    if (travellers) {
      params.set("travellers", String(travellers));
    }

    router.push(`/${locale}/tours?${params.toString()}`);
  };

  const decrementTravellers = () => {
    setTravellers((prev) => Math.max(MIN_TRAVELLERS, prev - 1));
  };

  const incrementTravellers = () => {
    setTravellers((prev) => Math.min(MAX_TRAVELLERS, prev + 1));
  };

  const guestsLabel = locale === "pl" ? "Osoby" : "Guests";
  const guestWord =
    locale === "pl"
      ? pluralizePl(travellers, "osoba", "osoby", "osób")
      : travellers === 1
        ? "guest"
        : "guests";
  const primarySuffix =
    locale === "pl" ? ` (${messages.nav.primaryCity})` : " (Primary)";

  const fieldControlClass =
    "min-h-[44px] h-11 w-full rounded-[2px] border border-sand bg-linen/55 px-3 text-base sm:text-sm font-medium text-ink transition-colors hover:border-petrol/45 focus:border-petrol focus:bg-ivory focus:outline-none";

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="hero-search-form"
      aria-label={
        locale === "pl"
          ? "Wyszukaj wycieczki po Tunezji według kraju, miasta wyjazdu, daty, sezonu i kategorii"
          : "Search Tunisia excursions by country, departure city, date, season, and experience type"
      }
      className="rounded-[4px] border border-sand bg-ivory p-4 shadow-[0_24px_60px_-22px_rgba(4,42,48,0.45)] sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[0.85fr_1.15fr_1.05fr_0.95fr_1.1fr_0.65fr_auto] lg:items-end lg:gap-3">
        {/* Country (Extensible Multi-Country Hook: Tunisia Active) */}
        <div className="min-w-0">
          <label
            htmlFor="hero-country"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-petrol" strokeWidth={1.6} />
            <span>{messages.country.label}</span>
          </label>
          <select
            id="hero-country"
            data-testid="hero-country-select"
            value={country}
            onChange={() => {
              // Currently Tunisia is the sole active market; planned markets stay disabled
            }}
            className={fieldControlClass}
          >
            {countries.map((item) => {
              const copy = getLocalizedCountryCopy(item, locale);
              const isPlanned = item.status === "planned";
              return (
                <option
                  key={item.slug}
                  value={item.slug}
                  disabled={isPlanned}
                >
                  {copy.name}
                  {isPlanned ? ` (${messages.country.plannedBadge})` : ""}
                </option>
              );
            })}
          </select>
        </div>

        {/* Departure City */}
        <div className="min-w-0">
          <label
            htmlFor="hero-city"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-terracotta"
              strokeWidth={1.6}
            />
            <span>{messages.home.search.departureCityLabel}</span>
          </label>
          <select
            id="hero-city"
            data-testid="hero-city-select"
            value={city}
            onChange={(e) =>
              setCityOverride(e.target.value as DepartureHubSlug)
            }
            className={fieldControlClass}
          >
            {localizedHubs.map((cityMeta) => (
              <option key={cityMeta.slug} value={cityMeta.slug}>
                {cityMeta.name}
                {cityMeta.isPrimary ? primarySuffix : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Travel Date */}
        <div className="min-w-0">
          <label
            htmlFor="hero-date"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <Calendar
              className="h-3.5 w-3.5 shrink-0 text-petrol"
              strokeWidth={1.6}
            />
            <span>{messages.home.search.dateLabel}</span>
          </label>
          <input
            id="hero-date"
            type="date"
            min={minDate}
            data-testid="hero-date-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`${fieldControlClass} min-w-0`}
          />
        </div>

        {/* Season */}
        <div className="min-w-0">
          <label
            htmlFor="hero-season"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <Sun
              className="h-3.5 w-3.5 shrink-0 text-terracotta"
              strokeWidth={1.6}
            />
            <span>{messages.home.search.seasonLabel}</span>
          </label>
          <select
            id="hero-season"
            data-testid="hero-season-select"
            value={season}
            onChange={(e) => setSeason(e.target.value as SeasonFilter)}
            className={fieldControlClass}
          >
            <option value="all">{getSeasonShortLabel("all", locale)}</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {getSeasonShortLabel(s, locale)}
              </option>
            ))}
          </select>
        </div>

        {/* Experience Type */}
        <div className="min-w-0">
          <label
            htmlFor="hero-category"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <Compass
              className="h-3.5 w-3.5 shrink-0 text-olive"
              strokeWidth={1.6}
            />
            <span>{messages.home.search.categoryLabel}</span>
          </label>
          <select
            id="hero-category"
            data-testid="hero-category-select"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ExperienceCategorySlug | "all")
            }
            className={fieldControlClass}
          >
            <option value="all">{messages.home.search.anyCategory}</option>
            {localizedCategories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Travellers */}
        <div className="min-w-0">
          <label
            htmlFor="hero-travellers"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol"
          >
            <Users
              className="h-3.5 w-3.5 shrink-0 text-ink/70"
              strokeWidth={1.6}
            />
            <span>{guestsLabel}</span>
          </label>

          {/* Touch-friendly stepper (< lg) */}
          <div className="flex min-h-[44px] h-11 items-center justify-between rounded-[2px] border border-sand bg-linen/55 lg:hidden">
            <button
              type="button"
              data-testid="hero-travellers-decrement"
              aria-label={
                locale === "pl" ? "Zmniejsz liczbę osób" : "Decrease guests"
              }
              onClick={decrementTravellers}
              disabled={travellers <= MIN_TRAVELLERS}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <span
              data-testid="hero-travellers-count"
              aria-live="polite"
              className="px-2 text-base sm:text-sm font-semibold text-ink tabular-nums"
            >
              {travellers} {guestWord}
            </span>
            <button
              type="button"
              data-testid="hero-travellers-increment"
              aria-label={
                locale === "pl" ? "Zwiększ liczbę osób" : "Increase guests"
              }
              onClick={incrementTravellers}
              disabled={travellers >= MAX_TRAVELLERS}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-linen disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          {/* Compact desktop select (lg+) */}
          <select
            id="hero-travellers"
            data-testid="hero-travellers-select"
            value={String(travellers)}
            onChange={(e) => setTravellers(Number(e.target.value))}
            className="hidden lg:block h-11 w-full rounded-[2px] border border-sand bg-linen/55 px-2.5 text-sm font-medium text-ink transition-colors hover:border-petrol/45 focus:border-petrol focus:bg-ivory focus:outline-none"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((count) => (
              <option key={count} value={String(count)}>
                {count}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        <div className="sm:col-span-2 lg:col-span-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            data-testid="hero-search-submit"
            className="min-h-[44px] h-12 sm:h-11 w-full lg:px-6 text-base sm:text-sm"
          >
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{locale === "pl" ? "Szukaj" : "Search"}</span>
          </Button>
        </div>
      </div>
    </form>
  );
}
