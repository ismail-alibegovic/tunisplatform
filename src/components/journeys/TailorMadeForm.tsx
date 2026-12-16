"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  ContactFields,
  useContact,
} from "@/components/journeys/ContactFields";
import { Counter } from "@/components/journeys/Counter";
import { RequestReceipt } from "@/components/journeys/RequestReceipt";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  formatDateLocalized,
  formatDaysCount,
  formatPartySummary,
} from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import { fill } from "@/lib/i18n/pages";
import {
  checkJourneyFit,
  getJourneyDates,
  type FitNotice,
} from "@/lib/journeyFit";
import type { Photo } from "@/lib/photos";
import { quoteService } from "@/lib/services/quoteService";
import { useToday } from "@/lib/useToday";
import { addDaysToIsoDate, cn } from "@/lib/utils";
import {
  JourneyBudgetSchema,
  JourneyPaceSchema,
  JourneyPointSchema,
  JourneyRegionSchema,
  JourneyStaySchema,
  type CustomTripRequest,
  type JourneyBudget,
  type JourneyPace,
  type JourneyPoint,
  type JourneyRegion,
  type JourneyStay,
} from "@/types/domain";

const MIN_DAYS = 3;
const MAX_DAYS = 14;
const WISHES = [
  "cultural-historical",
  "sahara-desert",
  "mediterranean-coastal",
  "adventure-outdoor",
  "family",
] as const;
type Wish = (typeof WISHES)[number];

const BUDGET_BAND: Record<JourneyBudget, CustomTripRequest["budgetBand"]> = {
  "to-500": "essential",
  "500-900": "comfort",
  "900-1500": "signature",
  "from-1500": "bespoke",
  open: "comfort",
};

/** A ready circuit someone wants to change. */
export interface CircuitStart {
  slug: string;
  title: string;
  days: number;
  /** Its main sights in route order, offered to keep or skip. */
  stops: string[];
  regions: JourneyRegion[];
  /** Optional experiences of the circuit, offered as add-ons. */
  experiences: { id: string; title: string }[];
  /** Most beach nights that still fit the 14-day maximum. */
  beachMax: number;
}

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export function TailorMadeForm({
  circuits,
  regionPhotos,
}: {
  circuits: CircuitStart[];
  regionPhotos: Record<JourneyRegion, Photo>;
}) {
  const { locale, messages } = useLocale();
  const journeys = getJourneysCopy(locale);
  const copy = journeys.tailor;
  const params = useSearchParams();
  const today = useToday();
  const { preferredDepartureCity, stay, tripDraft } = useTravelPreferences();
  // Choices made on the circuit page arrive in the link.
  const count = (key: string, min: number, fallback: number) => {
    const value = Number(params.get(key) ?? NaN);
    return Number.isInteger(value) && value >= min && value <= 20
      ? value
      : fallback;
  };
  const linkedDate = params.get("date") ?? "";

  const [circuitSlug, setCircuitSlug] = useState(params.get("circuit"));
  const circuit = circuits.find(({ slug }) => slug === circuitSlug);
  const wantedDays = Number(params.get("days"));

  const [step, setStep] = useState(0);
  const [date, setDate] = useState(
    /^\d{4}-\d{2}-\d{2}$/.test(linkedDate) ? linkedDate : "",
  );
  const [dateError, setDateError] = useState(false);
  const [days, setDays] = useState(
    circuit?.days ??
      (wantedDays >= MIN_DAYS && wantedDays <= MAX_DAYS ? wantedDays : 7),
  );
  const [adults, setAdults] = useState(count("adults", 1, 2));
  const [children, setChildren] = useState(count("children", 0, 0));
  const [skip, setSkip] = useState<string[]>([]);
  const [leisureDays, setLeisureDays] = useState(0);
  const [beachNights, setBeachNights] = useState(0);
  const [addPlaces, setAddPlaces] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const planCopy = getCircuitPlanCopy(locale).tailor;
  const [arrival, setArrival] = useState<JourneyPoint>("open");
  const [departure, setDeparture] = useState<JourneyPoint>("open");
  const [regions, setRegions] = useState<JourneyRegion[]>(
    circuit?.regions ?? [],
  );
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [tier, setTier] = useState<"standard" | "vip">(
    params.get("format") === "vip" ? "vip" : "standard",
  );
  const [sleep, setSleep] = useState<JourneyStay>("comfortable");
  const [pace, setPace] = useState<JourneyPace>("balanced");
  const [budget, setBudget] = useState<JourneyBudget>("open");
  const contact = useContact("journey");
  const [receipt, setReceipt] = useState<CustomTripRequest | null>(null);

  // A month ahead leaves the team time to answer; the visitor can change it.
  const arrivalDate = date || (today ? (addDaysToIsoDate(today, 30) ?? "") : "");

  const topRef = useRef<HTMLFieldSetElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    topRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const dateValid = today !== null && arrivalDate >= today;
  const notices = checkJourneyFit({
    days,
    regions,
    pace,
    routeDays: circuit?.days,
    arrival: arrivalDate || undefined,
    plan: tripDraft,
  });
  const { end: lastDate } = getJourneyDates(arrivalDate, days);
  const kept = circuit ? circuit.stops.filter((stop) => !skip.includes(stop)) : [];
  const goTo = (next: number) => {
    if (next > step && step === 0 && !dateValid) {
      setDateError(true);
      document.getElementById("journey-date")?.focus();
      return;
    }
    moved.current = true;
    setStep(next);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (step < copy.steps.length - 1) {
      goTo(step + 1);
      return;
    }
    if (!contact.validate()) return;
    setReceipt(
      quoteService.submitCustomTripRequest({
        departureCitySlug: preferredDepartureCity,
        preferredStartDate: arrivalDate,
        durationDays: days,
        adults,
        children,
        preferredStyle:
          tier === "vip"
            ? "private-standard"
            : children > 0
              ? "family"
              : "small-group",
        interests: wishes,
        selectedTourSlugs: circuit ? [circuit.slug] : [],
        budgetBand: BUDGET_BAND[budget],
        pickupHotel: arrival === "hotel" ? stay.hotel || undefined : undefined,
        journey: {
          kind: "tailor-made",
          tier,
          arrival,
          departure,
          regions,
          stay: sleep,
          pace,
          budget,
          dateOpen: false,
          basedOn: circuit?.slug,
          skip: circuit ? skip : [],
          ...(circuit
            ? {
                leisureDays,
                beachNights,
                experiences: extras,
                addPlaces: addPlaces.trim() || undefined,
              }
            : {}),
        },
        leadTraveller: contact.lead,
        notes: contact.values.notes.trim() || undefined,
        locale,
      }),
    );
  };

  const summary = [
    ...(circuit
      ? [[fill(copy.basedOn, { title: "" }).replace(/[:\s]+$/, ""), circuit.title] as const]
      : []),
    [
      copy.dates,
      arrivalDate
        ? fill(copy.datesValue, {
            start: formatDateLocalized(arrivalDate, locale),
            end: formatDateLocalized(lastDate, locale),
          })
        : "–",
    ],
    [copy.length, formatDaysCount(days, locale)],
    ...(circuit && (days !== circuit.days || skip.length > 0)
      ? [
          [
            copy.changes,
            [
              days !== circuit.days &&
                fill(copy.changeDays, { from: circuit.days, to: days }),
              skip.length === 1
                ? copy.changeOneSkipped
                : skip.length > 1 &&
                  fill(copy.changeSkipped, { count: skip.length }),
            ]
              .filter(Boolean)
              .join(", "),
          ] as const,
        ]
      : []),
    ...(circuit && skip.length > 0
      ? [[copy.skipped, skip.join(", ")] as const]
      : []),
    ...(circuit &&
    (leisureDays > 0 || beachNights > 0 || addPlaces.trim() || extras.length > 0)
      ? [
          [
            planCopy.changesTitle,
            [
              leisureDays > 0 && fill(planCopy.summaryLeisure, { count: leisureDays }),
              beachNights > 0 && fill(planCopy.summaryBeach, { count: beachNights }),
              addPlaces.trim() && fill(planCopy.summaryAdd, { places: addPlaces.trim() }),
              extras.length > 0 &&
                fill(planCopy.summaryExperiences, {
                  list: circuit.experiences
                    .filter(({ id }) => extras.includes(id))
                    .map(({ title }) => title)
                    .join(", "),
                }),
            ]
              .filter(Boolean)
              .join("; "),
          ] as const,
        ]
      : []),
    [
      messages.tripBuilder.travellersLabel,
      formatPartySummary(adults, children, 0, locale),
    ],
    [copy.arrival, copy.points[arrival]],
    [copy.departure, copy.points[departure]],
    [
      copy.regionsTitle,
      regions.map((region) => copy.regions[region]).join(", ") ||
        copy.summaryEmpty,
    ],
    [
      copy.wishesTitle,
      wishes.map((wish) => copy.wishes[wish]).join(", ") || copy.summaryEmpty,
    ],
    [copy.tierTitle, copy.tiers[tier][0]],
    [copy.stayTitle, copy.stays[sleep]],
    [copy.paceTitle, copy.paces[pace]],
    [copy.budgetTitle, copy.budgets[budget]],
  ] satisfies (readonly [string, string])[];

  if (receipt) {
    return (
      <RequestReceipt
        reference={receipt.reference ?? ""}
        rows={summary}
        onEdit={() => {
          setReceipt(null);
          setStep(0);
        }}
      >
        <LocaleLink
          href="/circuits"
          className={buttonVariants({ variant: "petrol" })}
        >
          {journeys.receipt.circuits}
        </LocaleLink>
      </RequestReceipt>
    );
  }

  const label = "block text-[13px] font-medium text-slate";
  const last = step === copy.steps.length - 1;

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
      <form
        noValidate
        onSubmit={submit}
        data-testid="journey-form"
        className="rounded-[1.75rem] bg-linen p-5 sm:p-8"
      >
        <ol className="grid grid-cols-3 gap-2" aria-label={copy.formTitle.join(" ")}>
          {copy.steps.map((name, i) => (
            <li key={name}>
              <button
                type="button"
                disabled={i > step}
                aria-current={i === step ? "step" : undefined}
                onClick={() => goTo(i)}
                className="w-full cursor-pointer text-left disabled:cursor-default"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full",
                    i <= step ? "bg-terracotta" : "bg-ink/15",
                  )}
                />
                <span
                  className={cn(
                    "mt-2 block min-h-9 text-[13px] leading-tight sm:text-[15px]",
                    i === step ? "font-extrabold" : "font-medium text-slate",
                  )}
                >
                  {name}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <fieldset
          ref={topRef}
          tabIndex={-1}
          data-testid={`journey-step-${step + 1}`}
          className="mt-5 min-w-0 scroll-mt-24 focus:outline-none"
        >
          <legend className="text-[1.6rem] font-extrabold leading-tight tracking-[-0.04em]">
            <span className="block text-[13px] font-medium tracking-normal text-slate">
              {fill(copy.stepLabel, { step: step + 1, total: copy.steps.length })}
            </span>
            {copy.steps[step]}
          </legend>

          {step === 0 && (
            <div className="mt-5 space-y-6">
              {circuit && (
                <p
                  data-testid="journey-based-on"
                  className="flex items-center justify-between gap-3 rounded-2xl bg-aqua py-1 pl-4 pr-1 font-semibold leading-snug"
                >
                  {fill(copy.basedOn, { title: circuit.title })}
                  <button
                    type="button"
                    aria-label={copy.basedOnClear}
                    onClick={() => {
                      setCircuitSlug(null);
                      setSkip([]);
                    }}
                    className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-ivory/60"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </p>
              )}
              <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="journey-date" className={label}>
                    {copy.arrivalDate} *
                  </label>
                  <input
                    id="journey-date"
                    type="date"
                    required
                    min={today ?? undefined}
                    value={arrivalDate}
                    onChange={(event) => {
                      setDate(event.target.value);
                      setDateError(false);
                    }}
                    aria-invalid={dateError ? "true" : undefined}
                    aria-describedby={dateError ? "journey-date-error" : undefined}
                    className="field mt-1.5"
                  />
                  {dateError && (
                    <p
                      id="journey-date-error"
                      role="alert"
                      className="mt-1 text-sm font-semibold text-accent"
                    >
                      {copy.errors.date}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <label htmlFor="journey-days" className={label}>
                    {copy.length}: <strong className="text-ink">{days}</strong>
                  </label>
                  <input
                    id="journey-days"
                    data-testid="journey-days"
                    type="range"
                    min={MIN_DAYS}
                    max={MAX_DAYS}
                    value={days}
                    onChange={(event) => setDays(Number(event.target.value))}
                    aria-valuetext={formatDaysCount(days, locale)}
                    aria-describedby="journey-days-hint"
                    className="mt-1.5 h-12 w-full cursor-pointer accent-terracotta"
                  />
                  <p id="journey-days-hint" className="text-[13px] leading-snug text-slate">
                    {copy.lengthHint}
                  </p>
                </div>
              </div>
              <Notices
                notices={notices.filter(({ kind }) => kind !== "crowded")}
                copy={copy.fit}
                locale={locale}
              />
              {circuit && circuit.stops.length > 0 && (
                <Group title={copy.stopsTitle} hint={copy.stopsHint}>
                  <div data-testid="journey-stops" className="flex flex-wrap gap-2">
                    {circuit.stops.map((stop) => (
                      <Pill
                        key={stop}
                        on={!skip.includes(stop)}
                        onClick={() => setSkip(toggle(skip, stop))}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {!skip.includes(stop) && (
                            <Check className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                          )}
                          {stop}
                        </span>
                      </Pill>
                    ))}
                  </div>
                  <p aria-live="polite" className="mt-2 text-[13px] text-slate">
                    {fill(copy.stopsKept, {
                      kept: kept.length,
                      total: circuit.stops.length,
                    })}
                  </p>
                </Group>
              )}
              {circuit && (
                <Group title={planCopy.changesTitle}>
                  <div data-testid="journey-changes" className="space-y-1">
                    <Counter
                      id="journey-leisure"
                      label={planCopy.leisureDays}
                      value={leisureDays}
                      min={0}
                      max={7}
                      onChange={setLeisureDays}
                    />
                    {circuit.beachMax > 0 && (
                      <Counter
                        id="journey-beach"
                        label={planCopy.beachNights}
                        value={Math.min(beachNights, circuit.beachMax)}
                        min={0}
                        max={circuit.beachMax}
                        onChange={setBeachNights}
                      />
                    )}
                  </div>
                  <label htmlFor="journey-add-places" className={`${label} mt-3`}>
                    {planCopy.addPlaces}
                  </label>
                  <input
                    id="journey-add-places"
                    data-testid="journey-add-places"
                    type="text"
                    maxLength={400}
                    value={addPlaces}
                    onChange={(event) => setAddPlaces(event.target.value)}
                    placeholder={planCopy.addPlacesHint}
                    className="field mt-1.5"
                  />
                  {circuit.experiences.length > 0 && (
                    <>
                      <p className={`${label} mt-4`}>{planCopy.experiences}</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {circuit.experiences.map((x) => (
                          <Pill
                            key={x.id}
                            on={extras.includes(x.id)}
                            onClick={() => setExtras(toggle(extras, x.id))}
                          >
                            {x.title}
                          </Pill>
                        ))}
                      </div>
                    </>
                  )}
                  <dl
                    data-testid="journey-compare"
                    className="mt-5 grid gap-3 rounded-2xl bg-linen p-4 text-[15px] leading-snug sm:grid-cols-2"
                  >
                    <div>
                      <dt className="font-bold">{planCopy.original}</dt>
                      <dd className="text-slate">
                        {fill(planCopy.originalBody, {
                          days: formatDaysCount(circuit.days, locale),
                          stops: circuit.stops.join(", "),
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold">{planCopy.yours}</dt>
                      <dd>
                        {fill(planCopy.originalBody, {
                          days: formatDaysCount(
                            Math.min(14, days + leisureDays + Math.min(beachNights, circuit.beachMax)),
                            locale,
                          ),
                          stops: [...kept, ...(addPlaces.trim() ? [addPlaces.trim()] : [])].join(", "),
                        })}
                      </dd>
                    </div>
                  </dl>
                </Group>
              )}
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <Counter
                  id="journey-adults"
                  label={journeys.booking.adults}
                  value={adults}
                  min={1}
                  onChange={setAdults}
                />
                <Counter
                  id="journey-children"
                  label={journeys.booking.children}
                  value={children}
                  min={0}
                  onChange={setChildren}
                />
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                {(
                  [
                    ["arrival", copy.arrival, arrival, setArrival],
                    ["departure", copy.departure, departure, setDeparture],
                  ] as const
                ).map(([key, name, value, set]) => (
                  <div key={key} className="min-w-0">
                    <label htmlFor={`journey-${key}`} className={label}>
                      {name}
                    </label>
                    <select
                      id={`journey-${key}`}
                      value={value}
                      onChange={(event) => set(event.target.value as JourneyPoint)}
                      className="field mt-1.5"
                    >
                      {JourneyPointSchema.options.map((point) => (
                        <option key={point} value={point}>
                          {copy.points[point]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="mt-5 space-y-8">
              <Group title={copy.regionsTitle} hint={copy.regionsHint}>
                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {JourneyRegionSchema.options.map((region) => {
                    const on = regions.includes(region);
                    return (
                      <li key={region} className="min-w-0">
                        <button
                          type="button"
                          aria-pressed={on}
                          data-testid={`journey-region-${region}`}
                          onClick={() => setRegions(toggle(regions, region))}
                          className={cn(
                            "group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl bg-petrol text-left outline-offset-2 sm:aspect-[4/5]",
                            on && "ring-[3px] ring-terracotta",
                          )}
                        >
                          <Image
                            src={regionPhotos[region].src}
                            alt=""
                            fill
                            sizes="(max-width: 639px) 46vw, 11rem"
                            className="object-cover"
                          />
                          <span className="absolute inset-0 bg-gradient-to-t from-petrol-deep/90 via-petrol-deep/20 to-transparent" />
                          <span className="absolute inset-x-3 bottom-2.5 text-[15px] font-bold leading-tight text-ivory">
                            {copy.regions[region]}
                          </span>
                          {on && (
                            <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-terracotta text-petrol-deep">
                              <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Group>
              <Notices
                notices={notices.filter(({ kind }) => kind === "crowded")}
                copy={copy.fit}
                locale={locale}
              />
              <Group title={copy.wishesTitle}>
                <div className="flex flex-wrap gap-2">
                  {WISHES.map((wish) => (
                    <Pill
                      key={wish}
                      on={wishes.includes(wish)}
                      onClick={() => setWishes(toggle(wishes, wish))}
                    >
                      {copy.wishes[wish]}
                    </Pill>
                  ))}
                </div>
              </Group>
              <Group title={copy.tierTitle}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["standard", "vip"] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={tier === key}
                      onClick={() => setTier(key)}
                      className={cn(
                        "min-h-16 cursor-pointer rounded-2xl px-4 py-3 text-left transition-colors",
                        tier === key
                          ? "bg-petrol text-ivory"
                          : "bg-paper hover:bg-ivory",
                      )}
                    >
                      <span className="block font-extrabold">
                        {copy.tiers[key][0]}
                      </span>
                      <span className="block text-sm leading-snug opacity-85">
                        {copy.tiers[key][1]}
                      </span>
                    </button>
                  ))}
                </div>
              </Group>
              <Group title={copy.stayTitle}>
                <div className="flex flex-wrap gap-2">
                  {JourneyStaySchema.options.map((key) => (
                    <Pill key={key} on={sleep === key} onClick={() => setSleep(key)}>
                      {copy.stays[key]}
                    </Pill>
                  ))}
                </div>
              </Group>
              <Group title={copy.paceTitle}>
                <div className="flex flex-wrap gap-2">
                  {JourneyPaceSchema.options.map((key) => (
                    <Pill key={key} on={pace === key} onClick={() => setPace(key)}>
                      {copy.paces[key]}
                    </Pill>
                  ))}
                </div>
              </Group>
              <Group title={copy.budgetTitle} hint={copy.budgetHint}>
                <div className="flex flex-wrap gap-2">
                  {JourneyBudgetSchema.options.map((key) => (
                    <Pill key={key} on={budget === key} onClick={() => setBudget(key)}>
                      {copy.budgets[key]}
                    </Pill>
                  ))}
                </div>
              </Group>
            </div>
          )}

          {last && (
            <div className="mt-5">
              <ContactFields contact={contact} />
              <p className="mt-5 flex gap-2 text-[13px] leading-snug text-slate">
                <Info className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
                {journeys.contact.demo}
              </p>
            </div>
          )}
        </fieldset>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink/15 pt-5">
          {step > 0 ? (
            <Button variant="ghost" size="lg" onClick={() => goTo(step - 1)} className="-ml-3 shrink-0 px-3">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {copy.back}
            </Button>
          ) : (
            <span />
          )}
          <Button
            type="submit"
            size="lg"
            data-testid="journey-next"
            className="min-w-0 whitespace-normal leading-tight"
          >
            {last ? journeys.booking.send : copy.next}
            {!last && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </Button>
        </div>
      </form>

      <aside className="on-dark rounded-[1.75rem] bg-petrol p-6 text-ivory max-lg:hidden lg:sticky lg:top-24">
        <h3 className="text-xl">{copy.summary}</h3>
        <dl data-testid="journey-summary" className="mt-4 space-y-2.5 text-[15px]">
          {summary.map(([name, value]) => (
            <div key={name} className="grid grid-cols-[8.5rem_1fr] gap-3 border-t border-ivory/15 pt-2.5">
              <dt className="text-sm text-aqua">{name}</dt>
              <dd className="font-semibold leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-sm leading-relaxed text-ivory/80">
          {copy.priceNote}
        </p>
      </aside>
    </div>
  );
}

/** Advice on the request; it never blocks sending it. */
function Notices({
  notices,
  copy,
  locale,
}: {
  notices: FitNotice[];
  copy: Record<FitNotice["kind"], string>;
  locale: Parameters<typeof formatDateLocalized>[1];
}) {
  return (
    <div aria-live="polite">
      {notices.length > 0 && (
        <ul data-testid="journey-fit" className="space-y-2">
          {notices.map((notice) => (
            <li
              key={notice.kind}
              data-testid={`journey-fit-${notice.kind}`}
              className="flex gap-3 rounded-2xl bg-sand/55 px-4 py-3 text-[15px] leading-snug"
            >
              <TriangleAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                {notice.kind === "plan"
                  ? fill(copy.plan, {
                      dates: notice.dates
                        .map((date) => formatDateLocalized(date, locale))
                        .join(", "),
                    })
                  : notice.kind === "shorter"
                    ? fill(copy.shorter, {
                        route: notice.routeDays,
                        days: notice.days,
                      })
                    : fill(copy.crowded, {
                        need: notice.need,
                        days: notice.days,
                      })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={title}>
      <p className="text-lg font-bold tracking-[-0.02em]">{title}</p>
      {hint && <p className="text-sm leading-snug text-slate">{hint}</p>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Pill({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-h-11 cursor-pointer rounded-full px-4 py-2 text-left text-[15px] font-semibold leading-tight transition-colors",
        on ? "bg-petrol text-ivory" : "bg-paper hover:bg-ivory",
      )}
    >
      {children}
    </button>
  );
}
