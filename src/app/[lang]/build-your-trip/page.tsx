import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TripBuilderClient } from "@/components/trip-builder/TripBuilderClient";
import type { BuilderAttraction } from "@/components/trip-builder/tripBuilderTypes";
import { Crumbs } from "@/components/ui/Crumbs";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getMessages } from "@/lib/i18n";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import {
  getLocalizedCollections,
  getLocalizedDestinations,
  getLocalizedTours, getLocalizedAttractions } from "@/lib/localizeData";
import { getPackage } from "@/lib/packages";
import { getPhotoLookup } from "@/lib/photos";
import { pickLocalized } from "@/lib/i18n/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.tripBuilder.title,
    description: messages.tripBuilder.subtitle,
    alternates: localeAlternates(lang, "/build-your-trip"),
    robots: { index: false, follow: false },
  };
}

export default async function BuildYourTripPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Reading the query here lets the server render the planner itself, so the
  // page does not jump when a placeholder is swapped out.
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isActiveLocale(lang)) {
    notFound();
  }
  // Packages are booked on their own page; older links to the planner lead there.
  if (typeof query.package === "string" && getPackage(query.package)) {
    const city = typeof query.city === "string" ? `?city=${encodeURIComponent(query.city)}` : "";
    redirect(`/${lang}/packages/${query.package}${city}`);
  }
  const locale: ActiveLocale = lang;
  const copy = getTripBuilderCopy(locale);
  const journeys = getJourneysCopy(locale);
  // Opening the booking step must not start the planner afresh.
  const planQuery = { ...query, request: undefined };

  const [tours, collections, destinations, rawAttractions, photo] =
    await Promise.all([
      getLocalizedTours(locale),
      getLocalizedCollections(locale),
      getLocalizedDestinations(locale),
      getLocalizedAttractions(lang),
      getPhotoLookup(locale),
    ]);

  const toursByAttractionId = new Map<string, string[]>();
  for (const tour of tours) {
    for (const cp of tour.checkpoints) {
      if (!cp.attractionId) continue;
      const list = toursByAttractionId.get(cp.attractionId) ?? [];
      if (!list.includes(tour.slug)) {
        list.push(tour.slug);
        toursByAttractionId.set(cp.attractionId, list);
      }
    }
  }

  const attractions: BuilderAttraction[] = rawAttractions.map((attr) => {
    const localized = pickLocalized(attr, locale);
    return {
      id: attr.id,
      region: attr.region,
      category: attr.category,
      visitMinutes: attr.visitMinutes,
      accessibility: attr.accessibility,
      requirements: attr.requirements,
      name: localized.name,
      description: localized.description,
      photo: photo(attr.coverImageId),
      coordinates: attr.coordinates,
      matchingTourSlugs: toursByAttractionId.get(attr.id) ?? [],
    };
  });

  const pickupLocations = destinations.flatMap((d) => d.pickupZones);

  return (
    <div className="bg-ivory">
      <header className="page-shell pb-4 pt-4 sm:pt-6">
        <Crumbs
          locale={locale}
          items={[{ label: copy.crumbHome, href: "/" }]}
          current={copy.crumbCurrent}
        />
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-12 gap-y-1.5">
          <h1 className="type-display-section">
            <SplitTitle parts={copy.heroTitle} />
          </h1>
          <p className="max-w-lg text-[15px] leading-snug text-slate">
            <span className="max-sm:hidden">
              {copy.heroBody} {journeys.bridge.plan}{" "}
            </span>
            <LocaleLink
              href="/tailor-made"
              data-testid="plan-to-tailor-made"
              className="inline-block py-1 font-bold text-ink underline decoration-terracotta decoration-2 underline-offset-4 hover:text-accent"
            >
              {journeys.split.journeyPlan}
            </LocaleLink>
          </p>
        </div>
      </header>

      <TripBuilderClient
        key={JSON.stringify(planQuery)}
        tours={tours}
        attractions={attractions}
        collections={collections}
        departureCities={destinations}
        pickupLocations={pickupLocations}
      />
    </div>
  );
}
