import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  PackageBookingForm,
  PackageBookingProvider,
  PackageItemPrice,
  PackageMobileBar,
  PackagePrice,
} from "@/components/packages/PackageBooking";
import { Crumbs } from "@/components/ui/Crumbs";
import { DemoNote } from "@/components/ui/DemoNote";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getDepartureRuleCopy } from "@/lib/departureRule";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { PACKAGES, variantChoices } from "@/lib/packages";
import { getPackageViews } from "@/lib/packagesServer";
import { pickLocalized } from "@/lib/i18n/catalog";
import type { Tour } from "@/types/domain";

const BOOKING_ID = "book";

type Params = Promise<{ lang: string; slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return PACKAGES.map((pkg) => ({ slug: pkg.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = isActiveLocale(lang) ? lang : "en";
  const pkg = PACKAGES.find((p) => p.slug === slug);
  if (!pkg) return {};
  return {
    alternates: localeAlternates(lang, `/packages/${slug}`),
    title: `${pickLocalized(pkg.title, locale)} · ${getPackagesCopy(locale).metaTitle}`,
    description: pickLocalized(pkg.summary, locale),
    robots: { index: false, follow: false },
  };
}

export default async function PackagePage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPackagesCopy(lang);
  const view = (await getPackageViews(lang)).find((v) => v.pkg.slug === slug);
  if (!view) notFound();
  const { pkg, quote, quotes, tours, days, season } = view;
  // The night or meal the package price is based on, where an excursion offers a choice.
  const night = (tour: Tour) => variantChoices(tour, quote.city, "standard")[0]?.title.replace(/^[^:]*:\s*/, "");

  return (
    <PackageBookingProvider
      pkg={{ slug: pkg.slug, tours: pkg.tours, status: pkg.status, title: pickLocalized(pkg.title, lang) }}
      quotes={quotes}
      tours={tours.map((tour) => ({
        slug: tour.slug,
        title: tour.title,
        durationDays: tour.durationDays,
        operatingMonths: tour.operatingMonths,
        campNight: tour.campNight,
        availableSeasons: tour.availableSeasons,
        confirmationStatus: tour.confirmationStatus,
        departureOptions: tour.departureOptions,
      }))}
      days={days}
      season={season}
    >
      <div className="page-shell pb-8 pt-4 sm:pb-11 sm:pt-6">
        <Crumbs locale={lang} items={[{ label: copy.back, href: "/packages" }]} current={pickLocalized(pkg.title, lang)} />
        {/* On a wide screen the price and the booking stand beside the excursions,
            so what the package is, costs and needs is on the first screen. */}
        <div className="mt-3 grid gap-x-10 gap-y-5 sm:mt-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:gap-y-0 xl:gap-x-14">
          <header className="lg:pb-6">
            <h1 className="type-display-page !text-[clamp(2rem,4.2vw,3.6rem)]">{pickLocalized(pkg.title, lang)}</h1>
            <p className="mt-2 max-w-2xl leading-relaxed text-slate sm:text-lg">{pickLocalized(pkg.summary, lang)}</p>
            <p className="mt-2 text-[15px] leading-snug">
              <span data-testid="package-count" className="font-bold">{copy.countLine(tours.length)}</span>
              {season && (
                <span data-testid="package-season" className="font-bold text-accent"> · {copy.season}: {season}</span>
              )}
            </p>
          </header>

          <div className="lg:col-start-2 lg:row-start-1">
            <PackagePrice />
          </div>

          <section aria-labelledby="package-included" className="min-w-0 lg:col-start-1 lg:row-start-2">
            <h2 id="package-included" className="text-xl">{copy.included}</h2>
            <ol data-testid="package-items" className="mt-3 grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {tours.map((tour, i) => (
                <li
                  key={tour.slug}
                  className="group relative grid grid-cols-[6.5rem_minmax(0,1fr)] overflow-hidden rounded-[1.25rem] bg-paper sm:flex sm:flex-col"
                >
                  <span className="relative min-h-[6.5rem] bg-linen sm:aspect-[3/2] sm:min-h-0">
                    {tour.images[0] && (
                      <Image
                        src={tour.images[0].src}
                        alt=""
                        fill
                        priority={i < 3}
                        sizes="(max-width: 639px) 208px, (max-width: 1279px) 45vw, 20rem"
                        className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
                      />
                    )}
                    <span aria-hidden="true" className="absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-terracotta text-[14px] font-extrabold tabular-nums text-petrol-deep">
                      {i + 1}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                    <LocaleLink
                      href={`/tours/${tour.slug}`}
                      className="font-bold leading-snug after:absolute after:inset-0 hover:text-accent"
                    >
                      {tour.title}
                    </LocaleLink>
                    <span className="mt-0.5 block text-[13px] leading-snug text-slate">
                      {[tour.durationLabel, night(tour)].filter(Boolean).join(" · ")}
                    </span>
                    <InclusionList slug={tour.slug} tier="standard" locale={lang} line className="mt-1" />
                    <span className="mt-auto block pt-1.5 text-[13px] tabular-nums text-slate">
                      <PackageItemPrice slug={tour.slug} /> {copy.perPerson}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4 max-w-2xl space-y-1 text-[13px] leading-snug text-slate">
              <p data-testid="package-minimum" className="font-semibold text-ink">{getDepartureRuleCopy(lang).line}</p>
              <p>{copy.stay(days)}</p>
              <p>{copy.standardNote}</p>
              <p>{copy.proposed}</p>
              <DemoNote locale={lang} />
            </div>
          </section>

          <div id={BOOKING_ID} data-testid="package-booking" className="scroll-mt-24 lg:col-start-2 lg:row-start-2">
            <PackageBookingForm />
          </div>
        </div>
      </div>
      <PackageMobileBar targetId={BOOKING_ID} />
    </PackageBookingProvider>
  );
}
