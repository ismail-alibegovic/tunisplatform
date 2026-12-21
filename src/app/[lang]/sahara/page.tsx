import { getSiteCopy } from "@/lib/i18n/site";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { SaharaRoutes } from "@/components/sahara/SaharaRoutes";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip } from "@/components/ui/MonthStrip";
import { PlaceStrip } from "@/components/ui/PlaceStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getRoadRoutes } from "@/lib/data";
import { formatClock } from "@/lib/dayline";
import { getMessages } from "@/lib/i18n";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getLocalizedCatalogService, getLocalizedAttractions } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { toTourView } from "@/lib/tourView";
import { pickLocalized } from "@/lib/i18n/catalog";

type Params = Promise<{ lang: string }>;

const PLACES = [
  "matmata",
  "douz",
  "ksar-ghilane",
  "chott-el-jerid",
  "chebika",
  "tamerza",
  "tozeur",
  "ong-jemel",
];

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").sahara;
  return {
    alternates: localeAlternates(lang, "/sahara"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

export default async function SaharaPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).sahara;
  const messages = getMessages(lang);
  const [catalog, attractions, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getLocalizedAttractions(lang),
    getPhotoLookup(lang),
  ]);
  const tours = catalog
    .getAllTours()
    .filter(
      (t) =>
        t.durationDays >= 2 &&
        t.durationDays <= 5 &&
        (t.category === "sahara-desert" ||
          t.secondaryCategories.includes("sahara-desert")),
    )
    .sort((a, b) => a.durationDays - b.durationDays);
  const cities = catalog.getAllDepartureCities();
  const routes = await Promise.all(
    tours.map(async (tour) => ({ tour, roads: await getRoadRoutes(tour.slug) })),
  );
  const places = PLACES.flatMap((id) => {
    const place = attractions.find((a) => a.id === id);
    return place
      ? [{ id, ...pickLocalized(place, lang), image: photo(place.coverImageId) }]
      : [];
  });
  const priceText = (offered: boolean, amount: number | null) =>
    !offered
      ? "–"
      : amount === null
        ? messages.terminology.priceOnRequest
        : formatPriceEur(amount, lang);

  return (
    <>
      <header className="on-dark relative isolate overflow-hidden bg-petrol-deep text-ivory">
        <Image
          src={photo("hero-sahara-dunes").src}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.3)_0%,rgba(4,42,48,0.05)_35%,rgba(4,42,48,0.88)_88%)]" />
        <div className="page-shell flex min-h-[36rem] flex-col justify-end gap-x-12 gap-y-6 py-12 sm:min-h-[min(46rem,86vh)] sm:py-16 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="text-[clamp(3.2rem,8.2vw,8.4rem)] leading-[0.9] tracking-[-0.065em]">
            <SplitTitle parts={copy.title} />
          </h1>
          <div className="max-w-sm lg:pb-3">
            <p className="text-lg font-medium leading-relaxed">{copy.body}</p>
            <a
              href="#routes"
              className={buttonVariants({ size: "lg", className: "mt-5" })}
            >
              {copy.cta}
            </a>
          </div>
        </div>
      </header>

      <section id="routes" className="page-shell scroll-mt-20 py-16 sm:py-28">
        <h2 className="type-display-section">
          <SplitTitle
            parts={copy.routesTitle.map((part) =>
              fill(part, { count: tours.length }),
            )}
          />
        </h2>
        <p className="mt-4 max-w-xl text-lg text-slate">{copy.routesBody} {getSiteCopy(lang).demo.terms}</p>
        <SaharaRoutes routes={routes} cities={cities} />
      </section>

      <section className="bg-linen py-16 sm:py-28">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.placesTitle} />
          </h2>
          <PlaceStrip places={places} />
        </div>
      </section>

      <section className="page-shell grid gap-x-16 gap-y-14 py-16 sm:py-28 lg:grid-cols-2">
        <div>
          <h2 className="type-display-section">
            <SplitTitle parts={copy.whenTitle} />
          </h2>
          <div className="mt-8">
            <MonthStrip
              locale={lang}
              months={Array.from({ length: 12 }, (_, i) => i + 1)}
              bestSeasons={["autumn", "winter", "spring"]}
            />
          </div>
          <p className="mt-5 leading-relaxed text-slate">{copy.when}</p>
        </div>
        <div>
          <h2 className="type-display-section">
            <SplitTitle parts={copy.honestTitle} />
          </h2>
          <dl className="mt-8 border-t border-ink/15">
            {copy.honest.map(([title, body]) => (
              <div key={title} className="border-b border-ink/10 py-4">
                <dt className="text-lg font-bold">{title}</dt>
                <dd className="mt-1 leading-relaxed text-slate">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="page-shell pb-16 sm:pb-28">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.tableTitle} />
        </h2>
        <p className="mt-3 text-sm text-slate">{getSiteCopy(lang).demo.terms}</p>
        <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
          {tours.map((tour) => {
            const view = toTourView(tour);
            return (
              <div key={tour.slug} className="min-w-0">
                <h3 className="text-xl leading-tight">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="hover:text-accent"
                  >
                    {tour.title}
                  </LocaleLink>
                </h3>
                <table className="mt-3 w-full border-t border-ink/15 text-left text-[12.5px] tracking-tight min-[22rem]:text-[15px] min-[22rem]:tracking-normal">
                  <thead className="text-[11px] text-slate min-[22rem]:text-[13px]">
                    <tr>
                      {[
                        copy.from,
                        copy.out,
                        copy.back,
                        copy.price,
                        copy.vip,
                      ].map((label) => (
                        <th key={label} className="py-2 pr-1 font-medium min-[22rem]:pr-2">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cities.flatMap((city) => {
                      const dep = view.departures[city.slug];
                      return dep
                        ? [
                            <tr key={city.slug} className="border-t border-ink/10">
                              <th className="py-2.5 pr-1 font-bold min-[22rem]:pr-2">
                                {city.name}
                              </th>
                              <td className="pr-1 tabular-nums min-[22rem]:pr-2">
                                {dep.out ? formatClock(dep.out) : "–"}
                              </td>
                              <td className="pr-1 tabular-nums min-[22rem]:pr-2">
                                {dep.back ? formatClock(dep.back) : "–"}
                              </td>
                              <td className="pr-2 font-bold">
                                {priceText(dep.hasStandard, dep.standard)}
                              </td>
                              <td className="font-bold">
                                {priceText(dep.hasVip, dep.vip)}
                              </td>
                            </tr>,
                          ]
                        : [];
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </section>

      <section className="page-shell pb-20 sm:pb-28">
        <div className="grid gap-6 rounded-[1.75rem] bg-aqua p-7 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.planTitle} />
          </h2>
          <div>
            <p className="text-lg leading-relaxed">{copy.planBody}</p>
            <LocaleLink
              href="/build-your-trip"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-2 underline-offset-[6px]"
            >
              {copy.planCta} <ArrowRight className="h-5 w-5" />
            </LocaleLink>
            <LocaleLink
              href="/circuits"
              className="mt-1 flex min-h-11 w-fit items-center gap-2 text-lg font-bold underline decoration-2 underline-offset-[6px]"
            >
              {getJourneysCopy(lang).split.journeyCta}{" "}
              <ArrowRight className="h-5 w-5" />
            </LocaleLink>
          </div>
        </div>
      </section>
    </>
  );
}
