"use client";

import { useMemo, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { evaluateCatalogue, type CatalogueFilters } from "@/components/tours/catalogueEngine";
import { ChoicePills, ChoiceRows, FilterGroup } from "@/components/ui/SideFilters";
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
import { addDaysToIsoDate, cn, toIsoDateString } from "@/lib/utils";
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
const sideField = "field mt-1 !h-11 text-[15px]";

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

/**
 * The same choices for the column beside the list: what a guest decides first
 * is one click away, the finer ones wait behind "More filters".
 */
export function SideFields({
  tours,
  filters,
  onChange,
  moreOpen,
  onToggleMore,
}: Omit<FieldsProps, "prefix"> & { moreOpen: boolean; onToggleMore: () => void }) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).catalogue;
  const returnBy = getDiscoverCopy(locale).returnBy;
  const categories = useMemo(() => {
    const count = (category: CatalogueFilters["category"]) =>
      evaluateCatalogue(tours, { ...filters, category }, "recommended", locale)
        .availableTours.length;
    return getLocalizedExperienceCategories(locale)
      .map((category) => ({
        value: category.slug as ExperienceCategorySlug | "all",
        label: category.name,
        count: count(category.slug),
        testId: `filter-category-${category.slug}`,
      }))
      .filter((choice) => choice.count > 0 || choice.value === filters.category);
  }, [tours, filters, locale]);
  const languages = useMemo(
    () => [...new Set(tours.flatMap((tour) => tour.languages))].sort(),
    [tours],
  );

  return (
    <>
      <div className="grid gap-3 py-3.5 pt-1.5">
        <Field id="filter-city" label={copy.from}>
          <select
            id="filter-city"
            data-testid="filter-city"
            value={filters.city}
            onChange={(e) => onChange({ city: e.target.value as DepartureHubSlug | "all" })}
            className={sideField}
          >
            <option value="all">{copy.anyCity}</option>
            {getLocalizedDepartureHubs(locale).map((hub) => (
              <option key={hub.slug} value={hub.slug}>
                {hub.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="filter-date" label={messages.catalogue.dateLabel}>
          <input
            id="filter-date"
            data-testid="filter-date"
            type="date"
            min={toIsoDateString(new Date())}
            value={filters.date}
            onChange={(e) => onChange({ date: e.target.value })}
            suppressHydrationWarning
            className={sideField}
          />
        </Field>
        {filters.date && (
          <Field id="filter-until" label={copy.until}>
            <input
              id="filter-until"
              data-testid="filter-until"
              type="date"
              min={addDaysToIsoDate(filters.date, 1) ?? undefined}
              max={addDaysToIsoDate(filters.date, MAX_HOLIDAY_DAYS - 1) ?? undefined}
              value={validHolidayEnd(filters.date, filters.until)}
              onChange={(e) => onChange({ until: e.target.value })}
              className={sideField}
            />
          </Field>
        )}
      </div>
      <FilterGroup label={messages.catalogue.durationLabel}>
        <ChoicePills
          value={filters.duration}
          none="all"
          onChange={(value) => onChange({ duration: value ?? "all" })}
          choices={DURATION_FILTERS.filter((value) => value !== "all").map((value) => ({
            value: value as DurationFilter,
            label: copy.durationShort[value as keyof typeof copy.durationShort],
            testId: `filter-duration-${value}`,
          }))}
        />
      </FilterGroup>
      <FilterGroup label={messages.catalogue.categoryLabel}>
        <ChoiceRows
          value={filters.category}
          none="all"
          onChange={(category) => onChange({ category })}
          choices={categories}
        />
      </FilterGroup>
      <FilterGroup label={messages.catalogue.seasonLabel}>
        <ChoicePills
          value={filters.season}
          none="all"
          onChange={(value) => onChange({ season: value ?? "all" })}
          choices={SEASON_CHOICES.filter((value) => value !== "all").map((value) => ({
            value,
            label: catalogueSeasonLabel(value, messages, locale),
            testId: `season-filter-${value}`,
          }))}
        />
      </FilterGroup>
      <FilterGroup label={returnBy.title}>
        <ChoicePills
          value={filters.returnBy}
          none="any"
          onChange={(value) => onChange({ returnBy: value ?? "any" })}
          choices={RETURN_BY_VALUES.filter((value) => value !== "any").map((value) => ({
            value,
            label: returnBy.options[value],
            testId: `return-by-${value}`,
          }))}
        />
        {filters.returnBy !== "any" && (
          <p data-testid="return-by-note" className="mt-2 text-[13px] leading-snug text-slate">
            {returnBy.note} {returnBy.sahara}
          </p>
        )}
      </FilterGroup>
      <FilterGroup label={messages.catalogue.maxPriceLabel}>
        <ChoicePills
          value={filters.maxPrice}
          none=""
          onChange={(value) =>
            onChange({
              maxPrice: value ?? "",
              includeOnRequest: value ? filters.includeOnRequest : false,
            })
          }
          choices={PRICES.map((value) => ({
            value,
            label: tx(locale, "Up to €{0}", "Do {0} €", value),
            testId: `filter-max-price-${value}`,
          }))}
        />
      </FilterGroup>
      <div className="py-2">
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-filters"
          onClick={onToggleMore}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 font-bold text-accent"
        >
          {moreOpen ? copy.fewer : copy.more}
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", moreOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
        <div id="more-filters" hidden={!moreOpen} className="grid gap-3 pb-2 [&[hidden]]:hidden">
          <Field id="filter-tour-type" label={copy.option}>
            <select
              id="filter-tour-type"
              data-testid="filter-tour-type"
              value={filters.tourType}
              onChange={(e) => onChange({ tourType: e.target.value as TourType | "all" })}
              className={sideField}
            >
              <option value="all">{copy.anyOption}</option>
              <option value="group">{messages.catalogue.standardOption}</option>
              <option value="private">{messages.catalogue.vipOption}</option>
            </select>
          </Field>
          <Field id="filter-difficulty" label={messages.tourDetail.difficulty}>
            <select
              id="filter-difficulty"
              data-testid="filter-difficulty"
              value={filters.difficulty}
              onChange={(e) => onChange({ difficulty: e.target.value as DifficultyFilter })}
              className={sideField}
            >
              <option value="all">{copy.anyLevel}</option>
              {LEVELS.map((value) => (
                <option key={value} value={value}>
                  {copy.levels[value]}
                </option>
              ))}
            </select>
          </Field>
          <Field id="filter-language" label={messages.tourDetail.languages}>
            <select
              id="filter-language"
              data-testid="filter-language"
              value={filters.language}
              onChange={(e) => onChange({ language: e.target.value })}
              className={sideField}
            >
              <option value="all">{copy.anyLanguage}</option>
              {languages.map((language) => (
                <option key={language} value={language}>
                  {guideLanguageLabel(language, locale)}
                </option>
              ))}
            </select>
          </Field>
          {[
            { on: true, id: "filter-family-friendly", key: "family" as const, label: messages.catalogue.familyFriendlyOnly },
            { on: Boolean(filters.maxPrice), id: "filter-include-on-request", key: "includeOnRequest" as const, label: messages.terminology.priceOnRequest },
          ]
            .filter((box) => box.on)
            .map((box) => (
              <label key={box.id} className="flex min-h-9 cursor-pointer items-center gap-3 text-[15px] font-semibold">
                <input
                  type="checkbox"
                  data-testid={box.id}
                  checked={filters[box.key]}
                  onChange={(e) => onChange({ [box.key]: e.target.checked })}
                  className="h-5 w-5 accent-petrol"
                />
                {box.label}
              </label>
            ))}
        </div>
      </div>
    </>
  );
}
