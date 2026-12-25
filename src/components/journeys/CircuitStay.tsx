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
import { PhoneFold } from "@/components/ui/PhoneFold";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { formatNights, type CircuitPlanView } from "@/lib/circuitPlan";
import type { PackageTier } from "@/lib/inclusions";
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
  fold,
  children,
}: {
  id: string;
  title: string[];
  /** Folded to its heading on phones. */
  fold?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section id={id} data-testid={`circuit-${id}`} className={cn("scroll-mt-20 sm:pb-8", fold ? "border-t border-ink/15 py-2.5 sm:border-0 sm:pt-0" : "pb-8")}>
      {fold ? (
        <PhoneFold testId={`circuit-${id}`} title={<SplitTitle parts={title} />} headingClassName="type-display-section">
          {children}
        </PhoneFold>
      ) : (
        <>
          <h2 className="type-display-section">
            <SplitTitle parts={title} />
          </h2>
          {children}
        </>
      )}
    </section>
  );
}

/** Each place you sleep, with its nights, category and whether it is confirmed. */
export function StaySection({ plan }: { plan: CircuitPlanView }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  return (
    <Section id="stay" title={copy.stayTitle}>
      <p className="mb-5 mt-2 max-w-2xl text-slate max-sm:text-[15px] max-sm:leading-snug">{copy.stayBody}</p>
      <ul className="grid gap-3">
        {plan.stays.map((stay) => {
          const Icon = STAY_ICONS[stay.type];
          const label = stay.nights.length > 1 ? copy.nightsLabelMany : copy.nightsLabel;
          return (
            <li
              key={stay.id}
              data-testid="circuit-stay-card"
              data-status={stay.guestOwn ? "guest-own" : stay.status}
              className="overflow-hidden rounded-[1.25rem] bg-linen grid grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[13rem_minmax(0,1fr)]"
            >
              {stay.photo && (
                <div className="relative bg-aqua">
                  <Image
                    src={stay.photo.src}
                    alt={stay.photo.alt}
                    fill
                    sizes="(max-width: 639px) 224px, 320px"
                    className="object-cover"
                  />
                  {stay.photoIllustrative && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-ivory/90 px-2.5 py-1 text-[12px] font-semibold text-ink max-sm:bottom-1.5 max-sm:left-1.5 max-sm:right-1.5 max-sm:rounded-lg max-sm:px-1.5 max-sm:text-center max-sm:text-[11px] max-sm:leading-tight">
                      {copy.illustrativePhoto}
                    </span>
                  )}
                </div>
              )}
              <div className="col-start-2 p-4">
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
                    "mt-2 inline-flex rounded-full px-3 py-1 text-[12px] font-bold",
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

export function MealsSection({ plan, note }: { plan: CircuitPlanView; note?: string }) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  // A route without an agreed meal plan gets one sentence, not a table of question marks.
  // Lunch follows the package rule on every route, so it does not make a meal plan.
  const known = plan.days.some((day) =>
    MEALS.some((meal) => meal !== "lunch" && day.meals[meal] !== "to-confirm"),
  );
  if (!known) {
    return (
      <Section id="meals" title={copy.mealsTitle} fold>
        {note && <p className="mt-1 font-semibold text-petrol">{note}</p>}
        <p className="mt-3 max-w-2xl leading-relaxed text-slate">{copy.mealsNote}</p>
      </Section>
    );
  }
  return (
    <Section id="meals" title={copy.mealsTitle} fold>
      {note && <p className="mt-1 font-semibold text-petrol">{note}</p>}
      <table className="mt-4 w-full border-collapse text-left">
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
              <th scope="row" className="py-1.5 pr-2 text-[15px] font-bold">
                {fill(copy.dayN, { day: day.day })}
              </th>
              {MEALS.map((meal) => (
                <td key={meal} className="px-1 py-1.5">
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
    <Section id="endpoints" title={copy.endpointsTitle} fold>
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

/** Rows comparing the two formats; shown under the price cards. */
export function TierTable({
  plan,
  tiers,
}: {
  plan: CircuitPlanView;
  /** Packages this page sells; one column each. */
  tiers: PackageTier[];
}) {
  const { locale } = useLocale();
  const copy = getCircuitPlanCopy(locale);
  // Lunch and tickets stand on the package cards just above.
  const rows = plan.tiers;
  if (rows.length === 0) return null;
  return (
    <table data-testid="circuit-tier-table" className="mt-6 w-full border-collapse text-left">
      <caption className="sr-only">{tiers.length > 1 ? copy.tiersTable : copy.vip}</caption>
      <thead>
        <tr className="border-b border-ink/15 text-[13px] text-slate">
          <th scope="col" className="py-2 pr-3 font-medium">
            <span className="sr-only">{tiers.length > 1 ? copy.tiersTable : copy.vip}</span>
          </th>
          {tiers.map((tier) => (
            <th key={tier} scope="col" className="py-2 pr-3 font-medium">
              {copy[tier]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-ink/10 align-top">
            <th scope="row" className="py-3 pr-3 text-[14px] font-bold sm:text-[15px]">
              {row.label}
            </th>
            {tiers.map((tier) => (
              <td key={tier} className="py-3 pr-3 text-[14px] leading-snug sm:text-[15px]">
                {row[tier]}
              </td>
            ))}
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
