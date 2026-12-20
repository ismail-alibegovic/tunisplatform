import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircuitCompareView } from "@/components/compare/CircuitCompareView";
import { CompareKinds } from "@/components/compare/CompareKinds";
import { CompareView } from "@/components/compare/CompareView";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import {
  getLocalizedCatalogService,
  getLocalizedCircuits,
} from "@/lib/localizeData";
import type { Tour } from "@/types/domain";
import { MAX_COMPARE_TOURS } from "@/lib/storage";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ kind?: string; circuits?: string | string[] }>;
}): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const circuits = query.kind === "circuits" || Boolean(query.circuits);
  const copy = getDiscoverCopy(locale).compare;
  const routes = getJourneysCopy(locale).compare;
  return {
    alternates: localeAlternates(lang, "/compare"),
    title: circuits ? routes.title.join(" ") : copy.open,
    description: circuits ? routes.intro : copy.intro,
    robots: { index: false, follow: false },
  };
}

/** The shortlist travels in the link, so a comparison can be shared. */
export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{
    tours?: string | string[];
    circuits?: string | string[];
    kind?: string;
  }>;
}) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isActiveLocale(lang)) notFound();
  const circuits = query.kind === "circuits" || Boolean(query.circuits);
  const copy = circuits
    ? getJourneysCopy(lang).compare
    : getDiscoverCopy(lang).compare;
  const [catalog, routes] = await Promise.all([
    getLocalizedCatalogService(lang),
    circuits ? getLocalizedCircuits(lang) : [],
  ]);
  const pick = (
    value: string | string[] | undefined,
    find: (slug: string) => Tour | undefined,
  ) =>
    [...new Set([value ?? ""].flat().join(",").split(","))]
      .flatMap((slug) => find(slug) ?? [])
      .slice(0, MAX_COMPARE_TOURS);
  // Circuits, and the two-day desert routes listed beside them.
  const findRoute = (slug: string) =>
    routes.find((tour) => tour.slug === slug) ??
    [catalog.getTourBySlug(slug)].find((tour) => tour?.durationDays === 2);

  return (
    <>
      <header className="page-shell pb-6 pt-7 sm:pb-9 sm:pt-12">
        <CompareKinds active={circuits ? "circuits" : "tours"} />
        <h1 className="type-display-section max-w-4xl">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed sm:text-lg text-slate">
          {copy.intro}
        </p>
      </header>
      {circuits ? (
        <CircuitCompareView circuits={pick(query.circuits, findRoute)} />
      ) : (
        <CompareView
          tours={pick(query.tours, (slug) => catalog.getTourBySlug(slug))}
        />
      )}
    </>
  );
}
