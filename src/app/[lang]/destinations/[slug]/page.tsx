import { getSiteCopy } from "@/lib/i18n/site";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import { SetActiveHubButton } from "@/components/destinations/SetActiveHubButton";
import { TownPickupFinder } from "@/components/pickup/TownPickupFinder";
import { hasPickupSchedule } from "@/lib/hotelPickup";
import { ExcursionFinder } from "@/components/tours/ExcursionFinder";
import { PackageCard } from "@/components/packages/PackageCard";
import { RevealList } from "@/components/ui/RevealList";
import { Accordion } from "@/components/ui/Accordion";
import { Crumbs } from "@/components/ui/Crumbs";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { DEPARTURE_HUBS, getLocalizedDepartureHubs } from "@/config/navigation";
import { kmBetween } from "@/lib/geo";
import { fill } from "@/lib/i18n/pages";
import { getPlacesCopy } from "@/lib/i18n/places";
import {
  getLocalizedDestinationBySlug,
  getLocalizedCircuits,
  getLocalizedAttractions,
  getTownOffer,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import type { DepartureHubSlug } from "@/types/domain";
import { pickLocalized, tx } from "@/lib/i18n/catalog";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { cn } from "@/lib/utils";
import { ISLAND_HUB, OFFER_GROUPS, offerGroup, type OfferGroup } from "@/lib/hubRegion";
import { getPackageViews } from "@/lib/packagesServer";
import { getSupplierCards, supplierCatalogueCopy, type DestinationSupplierCards } from "@/lib/supplierCatalogue";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateStaticParams() {
  return DEPARTURE_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = isActiveLocale(lang) ? lang : "en";
  const town = await getLocalizedDestinationBySlug(slug, locale);
  if (!town) return { robots: { index: false, follow: false } };
  return {
    alternates: localeAlternates(lang, `/destinations/${slug}`),
    title: getPlacesCopy(locale)
      .town.title.map((part) => fill(part, { city: town.name }))
      .join(" ")
      .replace(/\.$/, ""),
    description: town.description,
    robots: { index: false, follow: false },
    openGraph: {
      description: town.description,
      images: town.heroImagePath ? [town.heroImagePath] : undefined,
    },
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Params;
}) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const [town, tours, attractions, photo] = await Promise.all([
    getLocalizedDestinationBySlug(slug, lang),
    getTownOffer(slug as DepartureHubSlug, lang),
    getLocalizedAttractions(lang),
    getPhotoLookup(lang),
  ]);
  if (!town) notFound();

  const citySlug = town.slug as DepartureHubSlug;
  const all = getPlacesCopy(lang);
  const copy = all.town;
  const parts = (title: string[]) =>
    title.map((part) => fill(part, { city: town.name }));
  // Djerba's offer is long and mixed, so its page sorts it under headings.
  const grouped = citySlug === ISLAND_HUB;
  const packages = grouped
    ? (await getPackageViews(lang)).filter((view) => view.cities.includes(citySlug))
    : [];
  const groupText: Record<OfferGroup, [title: string, body: string]> = {
    island: [
      tx(lang, "On the island", "Na wyspie"),
      tx(lang, "Potters, markets, El Ghriba and the crocodile park, without leaving Djerba.", "Garncarze, targi, El Ghriba i park krokodyli, bez opuszczania Dżerby."),
    ],
    days: [
      tx(lang, "Half-day and full-day trips", "Wycieczki półdniowe i całodniowe"),
      tx(lang, "Tataouine, Chenini, Matmata and the edge of the Sahara. You sleep at your own hotel.", "Tataouine, Chenini, Matmata i skraj Sahary. Nocujesz we własnym hotelu."),
    ],
    journeys: [
      tx(lang, "Two and three days", "Dwa i trzy dni"),
      tx(lang, "Trips with a night in the south: a desert camp, a cave guesthouse or a hotel in Tozeur.", "Wyjazdy z noclegiem na południu: w obozie na pustyni, w skalnym pensjonacie albo w hotelu w Tozeurze."),
    ],
  };
  const groups = OFFER_GROUPS.map((id) => ({
    id,
    title: groupText[id][0],
    body: groupText[id][1],
    slugs: tours.filter((tour) => offerGroup(tour) === id).map((tour) => tour.slug),
  }));
  let supplierCards: DestinationSupplierCards | undefined;
  if (grouped) {
    const [, , , requestLabel, detailsLabel, sourceLabel, , , departureLabel] = supplierCatalogueCopy[lang];
    supplierCards = { primary: {}, extra: [] };
    const existing = new Map(tours.map((tour) => [tour.slug, tour]));
    const circuits = new Set((await getLocalizedCircuits(lang)).map((tour) => tour.slug));
    for (const card of getSupplierCards()) {
      const tour = card.slug ? existing.get(card.slug) : undefined;
      if (tour && !supplierCards.primary[tour.slug]) {
        supplierCards.primary[tour.slug] = { id: card.id, cardId: card.cardId };
        continue;
      }
      // These cards are informational, not synthetic bookable Tour records.
      const isJourney = /(?:two|three|six)-day|circuit|^[2-9]\s*days?\b/i.test(card.type + " " + card.duration)
        || /^([2-9]|1[0-9])\s*days?\b/i.test(card.duration);
      const onIsland = card.departsFrom.every((city) => city === "Djerba") &&
        /island|evening walk|craft|cooking|restaurant|boat|jet ski|buggy|quad$|swincar|horse|scuba|transfer/i.test(card.type);
      supplierCards.extra.push({
        cardId: card.cardId,
        sourceId: card.id,
        title: card.title,
        duration: card.duration,
        departure: card.departsFrom.join(", "),
        group: tour ? offerGroup(tour) : isJourney ? "journeys" : onIsland ? "island" : "days",
        sourceUrl: card.url,
        href: card.slug ? `/${circuits.has(card.slug) ? "circuits" : "tours"}/${card.slug}` : undefined,
        requestLabel,
        detailsLabel,
        sourceLabel,
        departureLabel,
      });
    }
  }

  const jumps = [
    ...groups.map(({ id, title, slugs }) => ({
      id: `dest-${id}`, title,
      count: slugs.length + (supplierCards?.extra.filter((card) => card.group === id).length ?? 0),
    })),
    { id: "dest-packages", title: getPackagesCopy(lang).metaTitle, count: packages.length },
  ].filter(({ count }) => count > 0);

  const near = attractions
    .map((place) => ({
      place,
      km: kmBetween(town.coordinates, place.coordinates),
    }))
    .filter(({ km }) => km < 75)
    .sort((a, b) => a.km - b.km)
    .slice(0, 6)
    .map(({ place }) => place);

  const markers: DestinationMapMarker[] = [
    {
      id: town.slug,
      label: town.name,
      subtitle: town.region,
      kind: "hub",
      coordinates: town.coordinates,
    },
    ...town.pickupZones.flatMap((zone): DestinationMapMarker[] =>
      zone.coordinates
        ? [
            {
              id: zone.id,
              label: zone.name,
              subtitle: citySlug === ISLAND_HUB ? zone.pickupWindow : `${zone.pickupWindow} · ${getSiteCopy(lang).demo.times}`,
              kind: "pickup",
              coordinates: zone.coordinates,
            },
          ]
        : [],
    ),
    ...near.map(
      (place): DestinationMapMarker => ({
        id: place.id,
        label: pickLocalized(place, lang).name,
        subtitle: pickLocalized(place, lang).description,
        kind: "attraction",
        coordinates: place.coordinates,
      }),
    ),
  ];
  const gallery = town.galleryImageIds.slice(0, 3).map(photo);
  const others = getLocalizedDepartureHubs(lang).filter(
    (hub) => hub.slug !== town.slug,
  );

  return (
    <>
      <header className="page-shell pt-6 sm:pt-9">
        <Crumbs
          locale={lang}
          items={[
            { label: copy.home, href: "/" },
            { label: copy.parent, href: "/destinations" },
          ]}
          current={town.name}
        />
        <div className="mt-5 grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.6fr_1fr]">
          <h1 className="type-display-page">
            <SplitTitle parts={parts(copy.title)} />
          </h1>
          <div>
            <p className="text-lg leading-relaxed text-slate">
              {town.description}
            </p>
            <SetActiveHubButton
              citySlug={citySlug}
              cityName={town.name}
              className="mt-5"
            />
          </div>
        </div>
        <div className="mt-9 grid grid-cols-2 gap-3 sm:h-[clamp(18rem,34vw,31rem)] sm:grid-cols-[1.9fr_1fr_0.8fr]">
          {gallery.map((image, i) => (
            <div
              key={image.src}
              className={
                i === 0
                  ? "relative col-span-2 aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-linen sm:col-span-1 sm:aspect-auto"
                  : "relative aspect-square overflow-hidden rounded-[1.25rem] bg-linen sm:aspect-auto"
              }
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                priority={i === 0}
                sizes={i === 0 ? "(max-width: 639px) 100vw, 52vw" : "26vw"}
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </header>

      <section className="page-shell py-16 sm:py-24">
        <h2 className="type-display-section mb-8">
          <SplitTitle parts={parts(copy.listTitle)} />
        </h2>
        {grouped && (
          <nav
            aria-label={tx(lang, "Kinds of trip", "Rodzaje wycieczek")}
            data-testid="dest-jump"
            className="rail-bleed mb-8 flex gap-2 overflow-x-auto sm:flex-wrap"
          >
            {jumps.map(({ id, title, count }) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-ink/15 px-4 text-[15px] font-bold transition-colors hover:border-ink/40 hover:bg-linen"
              >
                {title} <span className="tabular-nums text-slate">{count}</span>
              </a>
            ))}
          </nav>
        )}
        <ExcursionFinder
          groups={grouped ? groups : undefined}
          supplierCards={supplierCards}
          testId="dest"
          tours={tours}
          city={citySlug}
          seasons
          moreHref={`/tours?city=${town.slug}`}
        />
      </section>

      {packages.length > 0 && (
        <section
          id="dest-packages"
          data-testid="dest-packages"
          className="page-shell scroll-mt-20 pb-16 sm:pb-24"
        >
          <h2 className="type-display-section">
            {getPackagesCopy(lang).metaTitle}{" "}
            <span className="tabular-nums text-slate">{packages.length}</span>
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-slate">{getPackagesCopy(lang).body}</p>
          <RevealList
            testId="dest-packages"
            first={3}
            label={fill(all.finder.showAll, { count: packages.length })}
            className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            items={packages.map((view) => ({
              key: view.pkg.slug,
              node: (
                <PackageCard
                  pkg={view.pkg}
                  locale={lang}
                  quote={view.quotes.find((quote) => quote.city === citySlug) ?? view.quote}
                  cities={view.cities}
                  days={view.days}
                  season={view.season}
                  titles={view.titles}
                  photo={view.photo}
                  single
                />
              ),
            }))}
          />
          <p className="mt-6 max-w-2xl text-[13px] leading-snug text-slate">
            {getPackagesCopy(lang).proposed}
          </p>
        </section>
      )}

      <section className="bg-aqua py-16 sm:py-24">
        <div className="page-shell grid gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.25fr]">
          <div data-testid="town-pickup">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.pickupTitle} />
            </h2>
            <p className="mt-4 max-w-md text-lg">
              {fill(copy.pickupBody, { city: town.name })}
              {citySlug !== ISLAND_HUB && ` ${getSiteCopy(lang).demo.times}.`}
            </p>
            <TownPickupFinder
              city={citySlug}
              products={tours
                .filter((tour) => hasPickupSchedule(tour.slug, citySlug))
                .map((tour) => ({ slug: tour.slug, title: tour.title }))}
            />
            <ul className="mt-7 border-t border-ink/15">
              {town.pickupZones.map((zone) => (
                <li key={zone.id} className="border-b border-ink/20 py-4">
                  <span className="flex flex-wrap justify-between gap-x-6 text-lg font-bold">
                    <span>{zone.name}</span>
                    <span className="tabular-nums">{zone.pickupWindow}</span>
                  </span>
                  <span className="text-[15px]">{zone.notes ?? zone.zone}</span>
                </li>
              ))}
            </ul>
          </div>
          <DestinationMap
            center={town.coordinates}
            zoom={10}
            markers={markers}
            heightClassName="h-[22rem] lg:h-full lg:min-h-[32rem]"
          />
        </div>
      </section>

      {near.length > 0 && (
        <section data-testid="town-places" className="page-shell py-16 sm:py-28">
          <h2 className="type-display-section">
            <SplitTitle parts={parts(copy.nearTitle)} />
          </h2>
          <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {near.map((place) => {
              const image = photo(place.coverImageId);
              return (
                <li key={place.id}>
                  <div className="relative aspect-[3/2] overflow-hidden rounded-[1.5rem] bg-linen">
                    <Image
                      src={image.src}
                      alt={image.alt}
                      fill
                      sizes="(max-width: 639px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <h3 className="mt-4 text-xl leading-tight">
                    <LocaleLink
                      href={`/guide/${place.id}`}
                      className="hover:text-accent"
                    >
                      {pickLocalized(place, lang).name}
                    </LocaleLink>
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-slate">
                    {pickLocalized(place, lang).description}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={cn("page-shell grid gap-x-16 gap-y-14 pb-20 sm:pb-28 lg:grid-cols-2", near.length === 0 && "pt-16 sm:pt-28")}>
        {town.faqs.length > 0 && (
          <div>
            <h2 className="type-display-section">
              <SplitTitle parts={copy.faqTitle} />
            </h2>
            <Accordion
              className="mt-7"
              items={town.faqs.map((item, i) => ({
                id: `faq-${i}`,
                title: item.question,
                content: <p>{item.answer}</p>,
              }))}
            />
          </div>
        )}
        <LocaleLink
          href="/build-your-trip"
          className="flex min-h-[18rem] flex-col justify-between gap-8 rounded-[1.75rem] bg-linen p-7 sm:p-10"
        >
          <h2 className="text-[clamp(2rem,3.4vw,3.1rem)] leading-none">
            <SplitTitle parts={parts(copy.planTitle)} />
          </h2>
          <span>
            <span className="block text-lg">{copy.planBody}</span>
            <span className="mt-4 inline-flex items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]">
              {copy.planCta} <ArrowRight className="h-5 w-5" />
            </span>
          </span>
        </LocaleLink>
      </section>

      <nav
        aria-label={copy.othersTitle.join(" ")}
        className="page-shell border-t border-ink/10 py-14 sm:py-20"
      >
        <h2 className="text-2xl">
          <SplitTitle parts={copy.othersTitle} />
        </h2>
        <ul className="mt-4 flex flex-wrap gap-x-9 gap-y-1">
          {others.map((hub) => (
            <li key={hub.slug}>
              <LocaleLink
                href={`/destinations/${hub.slug}`}
                className="inline-flex min-h-11 items-center text-[clamp(1.6rem,3vw,2.6rem)] font-extrabold leading-tight tracking-[-0.05em] hover:text-accent"
              >
                {hub.name}
              </LocaleLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
