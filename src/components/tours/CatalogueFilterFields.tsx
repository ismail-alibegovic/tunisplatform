"use client";

import { useMemo, type ReactNode } from "react";
import type { CatalogueFilters } from "@/components/tours/catalogueEngine";
import type {
  CatalogueSeasonFilter,
  DifficultyFilter,
  DurationFilter,
} from "@/components/tours/catalogueFilters";
import {
  DURATION_FILTERS,
  MAX_HOLIDAY_DAYS,
  validHolidayEnd,
} from "@/components/tours/catalogueFilters";
import { getAllCountries, getLocalizedCountryCopy } from "@/config/countries";
import type { ActiveLocale } from "@/config/locales";
import {
  getLocalizedDepartureHubs,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { RETURN_BY_VALUES, type ReturnBy } from "@/lib/dayline";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getSeasonShortLabel } from "@/lib/availability";
import type { Messages } from "@/lib/i18n/messages.en";
import { getPageCopy } from "@/lib/i18n/pages";
import { addDaysToIsoDate, toIsoDateString } from "@/lib/utils";
import type {
  DepartureHubSlug,
  ExperienceCategorySlug,
  Tour,
  TourType,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";
import { languageName } from "@/lib/i18n/languageNames";

const GUIDE_LANGUAGE_LABELS_PL: Record<string, string> = {
  English: "angielski",
  French: "francuski",
  German: "niemiecki",
  Polish: "polski",
  Italian: "włoski",
  Spanish: "hiszpański",
  Bosnian: "bośniacki",
  Serbian: "serbski",
};

export function guideLanguageLabel(
  language: string,
  locale: ActiveLocale,
): string {
  if (locale === "en") return language;
  if (locale === "pl") return GUIDE_LANGUAGE_LABELS_PL[language] ?? language;
  return languageName(language, locale) ?? language;
}

export function durationLabel(
  value: DurationFilter,
  messages: Messages,
): string {
  const options = messages.catalogue.durationOptions;
  switch (value) {
    case "all":
      return messages.catalogue.allDurations;
    case "half-day":
      return options.halfDay;
    case "full-day":
      return options.fullDay;
    case "two-day":
      return options.twoDay;
  }
}

export function catalogueSeasonLabel(
  value: CatalogueSeasonFilter,
  messages: Messages,
  locale: ActiveLocale,
): string {
  if (value === "all") return messages.catalogue.allSeasons;
  if (value === "off-season") return tx(locale, "Outside summer", "Poza latem");
  if (value === "year-round") return tx(locale, "All year", "Cały rok");
  return getSeasonShortLabel(value, locale);
}

export const SEASON_CHOICES: CatalogueSeasonFilter[] = [
  "all",
  "spring",
  "summer",
  "peak-summer",
  "autumn",
  "winter",
  "year-round",
  "off-season",
];

const PRICES = ["50", "100", "180", "300"];
const LEVELS: Exclude<DifficultyFilter, "all">[] = [
  "easy",
  "moderate",
  "active",
];

const fieldClass = "field";

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block truncate text-[13px] font-medium leading-tight text-slate">
        {label}
      </label>
      {children}
    </div>
  );
}

interface FieldsProps {
  tours: Tour[];
  filters: CatalogueFilters;
  onChange: (patch: Partial<CatalogueFilters>) => void;
  /** Two copies can be on the page (bar and sheet), so ids are prefixed. */
  prefix?: "" | "mobile-";
}

/** From, when, how long, what kind, how much. */
export function MainFields({ filters, onChange, prefix = "" }: FieldsProps) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).catalogue;
  const id = (name: string) => `${prefix}filter-${name}`;

  return (
    <>
      <Field id={id("city")} label={copy.from}>
        <select
          id={id("city")}
          data-testid={id("city")}
          value={filters.city}
          onChange={(e) =>
            onChange({ city: e.target.value as DepartureHubSlug | "all" })
          }
          className={fieldClass}
        >
          <option value="all">{copy.anyCity}</option>
          {getLocalizedDepartureHubs(locale).map((hub) => (
            <option key={hub.slug} value={hub.slug}>
              {hub.name}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("date")} label={messages.catalogue.dateLabel}>
        <input
          id={id("date")}
          data-testid={id("date")}
          type="date"
          min={toIsoDateString(new Date())}
          value={filters.date}
          onChange={(e) => onChange({ date: e.target.value })}
          suppressHydrationWarning
          className={fieldClass}
        />
      </Field>
      {filters.date && (
        <Field id={id("until")} label={copy.until}>
          <input
            id={id("until")}
            data-testid={id("until")}
            type="date"
            min={addDaysToIsoDate(filters.date, 1) ?? undefined}
            max={addDaysToIsoDate(filters.date, MAX_HOLIDAY_DAYS - 1) ?? undefined}
            value={validHolidayEnd(filters.date, filters.until)}
            onChange={(e) => onChange({ until: e.target.value })}
            className={fieldClass}
          />
        </Field>
      )}
      <Field id={id("duration")} label={messages.catalogue.durationLabel}>
        <select
          id={id("duration")}
          data-testid={id("duration")}
          value={filters.duration}
          onChange={(e) =>
            onChange({ duration: e.target.value as DurationFilter })
          }
          className={fieldClass}
        >
          {DURATION_FILTERS.map((value) => (
            <option key={value} value={value}>
              {durationLabel(value, messages)}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("category")} label={messages.catalogue.categoryLabel}>
        <select
          id={id("category")}
          data-testid={id("category")}
          value={filters.category}
          onChange={(e) =>
            onChange({
              category: e.target.value as ExperienceCategorySlug | "all",
            })
          }
          className={fieldClass}
        >
          <option value="all">{messages.catalogue.allCategories}</option>
          {getLocalizedExperienceCategories(locale).map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("max-price")} label={messages.catalogue.maxPriceLabel}>
        <select
          id={id("max-price")}
          data-testid={id("max-price")}
          value={filters.maxPrice}
          onChange={(e) =>
            onChange({
              maxPrice: e.target.value,
              includeOnRequest: e.target.value
                ? filters.includeOnRequest
                : false,
            })
          }
          className={fieldClass}
        >
          <option value="">{messages.catalogue.anyPrice}</option>
          {PRICES.map((value) => (
            <option key={value} value={value}>
              {tx(locale, "Up to €{0}", "Do {0} €", value)}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

/** The rest: search, option, season, pace, language, family, country. */
export function MoreFields({
  tours,
  filters,
  onChange,
  prefix = "",
}: FieldsProps) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).catalogue;
  const id = (name: string) => `${prefix}filter-${name}`;
  const languages = useMemo(
    () => [...new Set(tours.flatMap((tour) => tour.languages))].sort(),
    [tours],
  );
  const options: { value: TourType | "all"; label: string }[] = [
    { value: "all", label: copy.anyOption },
    { value: "group", label: messages.catalogue.standardOption },
    { value: "private", label: messages.catalogue.vipOption },
  ];

  return (
    <>
      <Field
        id={`${prefix}catalogue-q`}
        label={messages.catalogue.searchLabel}
      >
        <input
          id={`${prefix}catalogue-q`}
          data-testid={`${prefix}catalogue-search-input`}
          type="search"
          placeholder={messages.catalogue.searchPlaceholder}
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
          className={fieldClass}
        />
      </Field>
      <Field id={id("tour-type")} label={copy.option}>
        <select
          id={id("tour-type")}
          data-testid={id("tour-type")}
          value={filters.tourType}
          onChange={(e) =>
            onChange({ tourType: e.target.value as TourType | "all" })
          }
          className={fieldClass}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      {prefix && (
        <Field
          id={id("return-by")}
          label={getDiscoverCopy(locale).returnBy.title}
        >
          <select
            id={id("return-by")}
            data-testid={id("return-by")}
            value={filters.returnBy}
            onChange={(e) =>
              onChange({ returnBy: e.target.value as ReturnBy })
            }
            className={fieldClass}
          >
            {RETURN_BY_VALUES.map((value) => (
              <option key={value} value={value}>
                {getDiscoverCopy(locale).returnBy.options[value]}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field id={id("season")} label={messages.catalogue.seasonLabel}>
        <select
          id={id("season")}
          data-testid={id("season")}
          value={filters.season}
          onChange={(e) =>
            onChange({ season: e.target.value as CatalogueSeasonFilter })
          }
          className={fieldClass}
        >
          {SEASON_CHOICES.map((value) => (
            <option key={value} value={value}>
              {catalogueSeasonLabel(value, messages, locale)}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("difficulty")} label={messages.tourDetail.difficulty}>
        <select
          id={id("difficulty")}
          data-testid={id("difficulty")}
          value={filters.difficulty}
          onChange={(e) =>
            onChange({ difficulty: e.target.value as DifficultyFilter })
          }
          className={fieldClass}
        >
          <option value="all">{copy.anyLevel}</option>
          {LEVELS.map((value) => (
            <option key={value} value={value}>
              {copy.levels[value]}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("language")} label={messages.tourDetail.languages}>
        <select
          id={id("language")}
          data-testid={id("language")}
          value={filters.language}
          onChange={(e) => onChange({ language: e.target.value })}
          className={fieldClass}
        >
          <option value="all">{copy.anyLanguage}</option>
          {languages.map((language) => (
            <option key={language} value={language}>
              {guideLanguageLabel(language, locale)}
            </option>
          ))}
        </select>
      </Field>
      <Field id={id("country")} label={messages.country.label}>
        <select
          id={id("country")}
          data-testid={id("country")}
          value={filters.country}
          onChange={(e) => onChange({ country: e.target.value })}
          className={fieldClass}
        >
          {getAllCountries().map((country) => {
            const planned = country.status === "planned";
            return (
              <option
                key={country.slug}
                value={country.slug}
                disabled={planned}
              >
                {getLocalizedCountryCopy(country, locale).name}
                {planned ? ` (${messages.country.plannedBadge})` : ""}
              </option>
            );
          })}
        </select>
      </Field>
      <div className="flex flex-col justify-end">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            data-testid={id("family-friendly")}
            checked={filters.family}
            onChange={(e) => onChange({ family: e.target.checked })}
            className="h-5 w-5 accent-petrol"
          />
          {messages.catalogue.familyFriendlyOnly}
        </label>
        {filters.maxPrice && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              data-testid={id("include-on-request")}
              checked={filters.includeOnRequest}
              onChange={(e) =>
                onChange({ includeOnRequest: e.target.checked })
              }
              className="h-5 w-5 accent-petrol"
            />
            {messages.terminology.priceOnRequest}
          </label>
        )}
      </div>
    </>
  );
}
