import { getSiteCopy } from "@/lib/i18n/site";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ExcursionFinder } from "@/components/tours/ExcursionFinder";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { VipEnquiryForm } from "@/components/vip/VipEnquiryForm";
import { isActiveLocale } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { toTourView } from "@/lib/tourView";

type Params = Promise<{ lang: string }>;

const EXAMPLE_TOUR = "el-jem-kairouan-monastir-heritage";

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").vip;
  return {
    title: copy.metaTitle,
    description: copy.body,
    alternates: {
      canonical: `/${lang}/vip`,
      languages: { en: "/en/vip", pl: "/pl/vip" },
    },
    robots: { index: false, follow: false },
  };
}

export default async function VipPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).vip;
  const { terminology } = getMessages(lang);
  const { bridge } = getJourneysCopy(lang);
  const [catalog, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  const tours = catalog
    .getAllTours()
    .filter((tour) => tour.tourTypes.includes("private"));
  const example = tours.find((tour) => tour.slug === EXAMPLE_TOUR);
  const prices = example && toTourView(example).departures.monastir;
  const hero = photo("sidi-bou-said-door");

  return (
    <>
      <header className="on-dark overflow-hidden bg-petrol-deep text-ivory">
        <div className="page-shell grid gap-x-16 pt-12 sm:pt-20 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="pb-12 sm:pb-20">
            <h1 className="text-[clamp(3rem,8.6vw,8.4rem)] leading-[0.92] tracking-[-0.06em]">
              <SplitTitle parts={copy.title} />
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed sm:text-xl">
              {copy.body}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <a
                href="#vip-excursions"
                className={buttonVariants({ size: "lg" })}
              >
                {copy.ctaBrowse}
              </a>
              <a
                href="#vip-enquiry"
                className="inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
              >
                {copy.ctaAsk} <ArrowRight className="h-5 w-5" />
              </a>
            </div>
          </div>
          <div className="arch relative mx-auto aspect-[4/5] w-[min(19rem,80%)] lg:aspect-[3/4] lg:w-full">
            <Image
              src={hero.src}
              alt={hero.alt}
              fill
              priority
              sizes="(max-width: 1023px) 19rem, 36vw"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      <section className="page-shell py-16 sm:py-28">
        <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.compareTitle} />
          </h2>
          <p className="max-w-md text-lg text-slate">{copy.compareBody}</p>
        </div>
        <table className="mt-10 w-full border-t border-ink/15 text-left">
          <thead>
            <tr className="align-bottom">
              <td className="hidden w-[22%] sm:table-cell" />
              <th className="w-1/2 py-4 pr-4 text-lg leading-tight font-extrabold tracking-[-0.02em] sm:w-[39%] sm:text-2xl">
                {terminology.standardExperience}
              </th>
              <th className="rounded-t-[1.25rem] bg-aqua px-4 py-4 text-lg leading-tight font-extrabold tracking-[-0.02em] sm:px-7 sm:text-2xl">
                {terminology.vipExperience}
              </th>
            </tr>
          </thead>
          <tbody>
            {copy.rows.map(([label, standard, vip]) => (
              <tr key={label} className="border-t border-ink/10 align-top">
                <th className="hidden py-5 pr-4 font-bold sm:table-cell">
                  {label}
                </th>
                <td className="py-4 pr-4 leading-relaxed sm:py-5">
                  <span className="block text-sm text-slate sm:hidden">
                    {label}
                  </span>
                  {standard}
                </td>
                <td className="bg-aqua px-4 py-4 leading-relaxed sm:px-7 sm:py-5">
                  <span className="block text-sm sm:hidden">{label}</span>
                  {vip}
                </td>
              </tr>
            ))}
            {example && prices?.standard && prices.vip && (
              <tr className="border-t border-ink/10 align-top">
                <th className="hidden py-5 pr-4 font-bold sm:table-cell">
                  {copy.example}
                  <LocaleLink
                    href={`/tours/${example.slug}`}
                    className="mt-1 block text-[15px] font-medium underline decoration-terracotta decoration-2 underline-offset-4"
                  >
                    {example.title}
                  </LocaleLink>
                </th>
                <td className="py-5 pr-4 text-4xl font-extrabold tracking-[-0.05em] sm:text-6xl">
                  <span className="mb-1 block text-sm font-normal tracking-normal text-slate sm:hidden">
                    {copy.example}: {example.title}
                  </span>
                  {formatPriceEur(prices.standard, lang)}
                  <span className="mt-2 block text-sm font-medium tracking-normal">
                    {getSiteCopy(lang).demo.rates}
                  </span>
                </td>
                <td className="rounded-b-[1.25rem] bg-aqua px-4 py-5 text-4xl font-extrabold tracking-[-0.05em] sm:px-7 sm:text-6xl">
                  <span className="mb-1 block text-sm font-normal tracking-normal sm:hidden">
                    {copy.example}: {example.title}
                  </span>
                  {formatPriceEur(prices.vip, lang)}
                  <span className="mt-2 block text-sm font-medium tracking-normal">
                    {getSiteCopy(lang).demo.rates}
                  </span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section
        id="vip-excursions"
        className="page-shell scroll-mt-20 pb-20 sm:pb-28"
      >
        <h2 className="type-display-section">
          <SplitTitle parts={copy.listTitle} />
        </h2>
        <p className="mb-9 mt-4 max-w-xl text-lg text-slate">{copy.listBody}</p>
        <ExcursionFinder
          testId="vip"
          tours={tours}
          option={false}
          seasons
          moreHref="/tours?format=vip"
        />
      </section>

      <section className="page-shell pb-16 sm:pb-28">
        <div className="on-dark relative isolate overflow-hidden rounded-[2rem] bg-petrol-deep text-ivory">
          <Image
            src={photo("tozeur-oasis-palms").src}
            alt=""
            fill
            sizes="(max-width: 1440px) 94vw, 80rem"
            className="-z-20 object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(4,42,48,0.9)_10%,rgba(4,42,48,0.35)_100%)]" />
          <div className="max-w-2xl px-6 py-12 sm:px-12 sm:py-20">
            <h2 className="type-display-section">
              <SplitTitle parts={bridge.vipTitle} />
            </h2>
            <p className="mt-4 text-lg leading-relaxed">{bridge.vipBody}</p>
            <LocaleLink
              href="/tailor-made?format=vip#request"
              data-testid="vip-journey"
              className={buttonVariants({ size: "lg", className: "mt-6" })}
            >
              {bridge.vipCta} <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </LocaleLink>
          </div>
        </div>
      </section>

      <VipEnquiryForm vipTours={tours} hubs={getLocalizedDepartureHubs(lang)} />

      <section className="page-shell py-16 sm:py-24">
        <div className="grid gap-6 rounded-[1.75rem] bg-linen p-7 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.transferTitle} />
          </h2>
          <div>
            <p className="text-lg leading-relaxed">{copy.transferBody}</p>
            <LocaleLink
              href="/build-your-trip?tab=transfer"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
            >
              {copy.transferCta} <ArrowRight className="h-5 w-5" />
            </LocaleLink>
          </div>
        </div>
      </section>
    </>
  );
}
