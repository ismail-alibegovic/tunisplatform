import { cn } from "@/lib/utils";
import type { ActiveLocale } from "@/config/locales";
import { pickLocalized } from "@/lib/i18n/catalog";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getPackagesCopy } from "@/lib/i18n/packages";
import type { ExcursionPackage, PlanPricing } from "@/lib/packages";

/** What the package price covers, and on which terms: shown in the request and its confirmation. */
export function PackageRecap({
  pkg,
  pricing,
  titles,
  town,
  locale,
  onDark = false,
}: {
  pkg: ExcursionPackage;
  pricing: PlanPricing;
  titles: string[];
  /** Name of the town every excursion leaves from. */
  town: string;
  locale: ActiveLocale;
  onDark?: boolean;
}) {
  const copy = getPackagesCopy(locale);
  const quote = pricing.package?.eligible ? pricing.package : null;
  const muted = onDark ? "text-aqua" : "text-slate";
  return (
    <div data-testid="package-recap" data-eligible={quote !== null} className="space-y-1 text-sm leading-snug">
      <p className="font-bold">
        {copy.planTitle}: {pickLocalized(pkg.title, locale)}
      </p>
      <p className="font-semibold">
        {quote
          ? `${formatPriceEur(quote.price, locale)} ${copy.perPerson} · ${copy.allIncluded(titles.length)}`
          : copy.notEligible}
      </p>
      <ul className="list-disc pl-4">
        {titles.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
      {quote ? (
        <p className={cn("tabular-nums", muted)}>
          {copy.separatelyLine(formatPriceEur(quote.combined, locale), formatPriceEur(pricing.discount, locale))}
          {" · "}
          {copy.departing(town)}
        </p>
      ) : (
        <p className={muted}>{copy.quoted}</p>
      )}
      <p className={muted}>
        {pkg.minGuests ? copy.minimum(pkg.minGuests.value) : copy.minimumUnset}
        {pkg.minGuests?.status === "proposed" && ` · ${copy.minimumProposed}`}
      </p>
    </div>
  );
}
