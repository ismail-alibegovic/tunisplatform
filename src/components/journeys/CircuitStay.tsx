"use client";

import Image from "next/image";
import {
  BedDouble,
  Check,
  CircleHelp,
  Minus,
  Plane,
  Hotel,
  Plus,
  Tent,
  Trees,
  Waves,
  Home,
} from "lucide-react";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { formatNights, type CircuitPlanView } from "@/lib/circuitPlan";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import {
  MEALS,
  type AccommodationType,
  type MealStatus,
} from "@/types/domain";

const STAY_ICONS: Record<AccommodationType, typeof Hotel> = {
  hotel: Hotel,
  "beach-hotel": Waves,
  "rural-guesthouse": Trees,
  "traditional-house": Home,
  "desert-camp": Tent,
};

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string[];
  children: React.ReactNode;
}) {
  return (
    <section id={id} data-testid={`circuit-${id}`} className="scroll-mt-20 pb-12 sm:pb-16">
      <h2 className="type-display-section">
        <SplitTitle parts={title} />
      </h2>
      {children}
    </section>
  );
}

/** Each place you sleep, with its nights, category and whether it is confirmed. */
export function StaySection({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  return (
    <Section id="stay" title={copy.stayTitle}>
      <p className="mb-6 mt-3 max-w-2xl text-slate">{copy.stayBody}</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {plan.stays.map((stay) => {
          const Icon = STAY_ICONS[stay.type];
          const label = stay.nights.length > 1 ? copy.nightsLabelMany : copy.nightsLabel;
          return (
            <li
              key={stay.id}
              data-testid="circuit-stay-card"
              data-status={stay.guestOwn ? "guest-own" : stay.status}
              className="overflow-hidden rounded-[1.25rem] bg-linen"
            >
              {stay.photo && (
                <div className="relative aspect-[16/9] bg-aqua">
                  <Image
                    src={stay.photo.src}
                    alt={stay.photo.alt}
                    fill
                    sizes="(max-width: 639px) 100vw, 22rem"
                    className="object-cover"
                  />
                  {stay.photoIllustrative && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-ivory/90 px-2.5 py-1 text-[12px] font-semibold text-ink">
                      {copy.illustrativePhoto}
                    </span>
                  )}
                </div>
              )}
              <div className="p-5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-slate">
                  <Icon className="h-4 w-4 text-petrol" aria-hidden="true" />
                  {copy.types[stay.type]} ·{" "}
                  {fill(label, { list: formatNights(stay.nights) })}
                </p>
                <h3 className="mt-1 text-lg leading-snug">
                  {stay.name ?? stay.place}
                </h3>
                <p className="font-semibold">{stay.category}</p>
                {stay.vipCategory && (
                  <p className="text-[15px] text-slate">
                    {fill(copy.vipStay, { category: stay.vipCategory })}
                  </p>
                )}
                <p className="mt-2 text-[15px] leading-snug">{stay.description}</p>
                <p className="mt-2 text-[13px] text-slate">
                  {copy.rooms}: {stay.roomTypes.map((room) => copy.roomTypes[room]).join(", ")}
                </p>
                <p
                  className={cn(
                    "mt-3 inline-flex rounded-full px-3 py-1 text-[12px] font-bold",
                    stay.status === "operator-confirmed"
                      ? "bg-olive/15 text-olive"
                      : "bg-sand/70 text-ink",
                  )}
                >
                  {stay.guestOwn ? copy.ownNote : copy.status[stay.status]}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function MealCell({ status }: { status: MealStatus }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  const Icon =
    status === "included"
      ? Check
      : status === "optional"
        ? Plus
        : status === "to-confirm"
          ? CircleHelp
          : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[14px] font-semibold",
        status === "included" && "text-olive",
        status === "not-included" && "text-slate",
        status === "to-confirm" && "text-accent",
      )}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
      <span className="max-sm:sr-only">{copy.mealStatus[status]}</span>
    </span>
  );
}

export function MealsSection({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  return (
    <Section id="meals" title={copy.mealsTitle}>
      <table className="mt-6 w-full border-collapse text-left">
        <caption className="sr-only">{copy.mealsTitle.join(" ")}</caption>
        <thead>
          <tr className="border-b border-ink/15 text-[13px] text-slate">
            <th scope="col" className="py-2 pr-2 font-medium">
              <span className="sr-only">{copy.dayN.replace("{day}", "")}</span>
            </th>
            {MEALS.map((meal) => (
              <th key={meal} scope="col" className="px-1 py-2 font-medium">
                {copy.meals[meal]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {plan.days.map((day) => (
            <tr key={day.day} className="border-b border-ink/10">
              <th scope="row" className="py-2.5 pr-2 text-[15px] font-bold">
                {fill(copy.dayN, { day: day.day })}
              </th>
              {MEALS.map((meal) => (
                <td key={meal} className="px-1 py-2.5">
                  <MealCell status={day.meals[meal]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate sm:hidden">
        {(["included", "not-included", "to-confirm"] as const).map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <MealCell status={status} />
            {copy.mealStatus[status]}
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate">{copy.mealsNote}</p>
    </Section>
  );
}

export function EndpointsSection({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  return (
    <Section id="endpoints" title={copy.endpointsTitle}>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {(
          [
            [copy.arrivalLabel, plan.arrival],
            [copy.departureLabel, plan.departure],
          ] as const
        ).map(([label, points]) => (
          <div key={label}>
            <h3 className="border-b border-ink/15 pb-2 text-lg">{label}</h3>
            <ul className="mt-3 space-y-2">
              {points.map((point) => {
                const Icon = point === "hotel" ? BedDouble : Plane;
                return (
                  <li key={point} className="flex gap-3 leading-snug">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-petrol" aria-hidden="true" />
                    {copy.endpoints[point]}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-5 max-w-2xl leading-relaxed">{plan.endpointNote}</p>
    </Section>
  );
}

export function OptionsSection({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  if (plan.experiences.length === 0) return null;
  return (
    <Section id="options" title={copy.optionsTitle}>
      <p className="mb-6 mt-3 max-w-2xl text-slate">{copy.optionsBody}</p>
      <ul className="divide-y divide-ink/10 border-y border-ink/15">
        {plan.experiences.map((x) => (
          <li key={x.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="font-bold leading-snug">
                {x.day && (
                  <span className="mr-2 text-[13px] font-semibold text-slate">
                    {fill(copy.dayN, { day: x.day })}
                  </span>
                )}
                {x.title}
              </p>
              <p className="text-[15px] leading-snug text-slate">{x.description}</p>
            </div>
            <p className="font-bold tabular-nums sm:text-right">
              {x.price !== null
                ? `${formatPriceEur(x.price, locale)} ${x.basis === "per-person" ? copy.perPerson : copy.perBooking}`
                : copy.onRequest}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Rows comparing the two formats; shown under the price cards. */
export function TierTable({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  if (plan.tiers.length === 0) return null;
  return (
    <table data-testid="circuit-tier-table" className="mt-6 w-full border-collapse text-left">
      <caption className="sr-only">{copy.tiersTable}</caption>
      <thead>
        <tr className="border-b border-ink/15 text-[13px] text-slate">
          <th scope="col" className="py-2 pr-3 font-medium">
            <span className="sr-only">{copy.tiersTable}</span>
          </th>
          <th scope="col" className="py-2 pr-3 font-medium">{copy.standard}</th>
          <th scope="col" className="py-2 font-medium">{copy.vip}</th>
        </tr>
      </thead>
      <tbody>
        {plan.tiers.map((row) => (
          <tr key={row.label} className="border-b border-ink/10 align-top">
            <th scope="row" className="py-3 pr-3 text-[14px] font-bold sm:text-[15px]">
              {row.label}
            </th>
            <td className="py-3 pr-3 text-[14px] leading-snug sm:text-[15px]">{row.standard}</td>
            <td className="py-3 text-[14px] leading-snug sm:text-[15px]">{row.vip}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Rooms, children, single rooms and practical points, before the FAQ. */
export function ImportantSection({
  plan,
  goodToKnow,
  children,
}: {
  plan: CircuitPlanView;
  goodToKnow: string[];
  children?: React.ReactNode;
}) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  const rows: [string, string][] = [
    [copy.occupancy, plan.pricing.occupancy],
    [
      copy.singleSupplement,
      plan.pricing.singleSupplement !== null
        ? fill(copy.singleSupplementValue, {
            price: formatPriceEur(plan.pricing.singleSupplement, locale),
          })
        : copy.singleSupplementOpen,
    ],
    [copy.childRule, plan.pricing.childRule],
    [copy.facts.family, `${copy.familyLevel[plan.family.level]}. ${plan.family.note}`],
  ];
  return (
    <Section id="important" title={copy.importantTitle}>
      <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-slate">{label}</dt>
            <dd className="mt-0.5 leading-snug">{value}</dd>
          </div>
        ))}
      </dl>
      {plan.beachNights && (
        <p className="mt-6 flex gap-3 rounded-[1.25rem] bg-aqua px-5 py-4">
          <Waves className="mt-0.5 h-5 w-5 shrink-0 text-petrol" aria-hidden="true" />
          <span>
            <strong className="block">{copy.beachTitle}</strong>
            <span className="text-[15px]">
              {fill(copy.beachBody, { max: plan.beachNights.max })}
            </span>
          </span>
        </p>
      )}
      <ul className="mb-6 mt-6 list-disc space-y-1.5 pl-5 leading-relaxed marker:text-accent">
        {[...goodToKnow, ...plan.importantInfo].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {children}
    </Section>
  );
}
