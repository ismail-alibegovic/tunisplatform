import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  PackageBookingForm,
  PackageBookingProvider,
  PackageItemPrice,
  PackageMobileBar,
  PackagePrice,
} from "@/components/packages/PackageBooking";
import { buttonVariants } from "@/components/ui/Button";
import { Crumbs } from "@/components/ui/Crumbs";
import { DemoNote } from "@/components/ui/DemoNote";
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
        availableSeasons: tour.availableSeasons,
        confirmationStatus: tour.confirmationStatus,
        departureOptions: tour.departureOptions,
      }))}
      days={days}
      season={season}
    >
      <header className="page-shell pt-8 sm:pt-10">
        <Crumbs locale={lang} items={[{ label: copy.back, href: "/packages" }]} current={pickLocalized(pkg.title, lang)} />
        <div className="mt-7 grid gap-x-14 gap-y-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div className="lg:pb-4">
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent">{copy.eyebrow}</p>
            <h1 className="type-display-page mt-2">{pickLocalized(pkg.title, lang)}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate">{pickLocalized(pkg.summary, lang)}</p>
            <p data-testid="package-count" className="mt-4 font-bold">
              {copy.countLine(tours.length)}
            </p>
            {season && (
              <p data-testid="package-season" className="mt-1 font-semibold text-accent">
                {copy.season}: {season}
              </p>
            )}
            <PackagePrice />
            <p data-testid="package-minimum" className="mt-4 text-[15px] leading-snug">{getDepartureRuleCopy(lang).line}</p>
            <p className="mt-1 text-[15px] leading-snug text-slate">{copy.stay(days)}</p>
            <a href={`#${BOOKING_ID}`} data-testid="package-book" className={buttonVariants({ size: "lg", className: "mt-6 max-lg:hidden" })}>
              {copy.book} <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </a>
          </div>
          <div className="arch relative aspect-[4/3] bg-linen sm:aspect-[5/4]">
            <Image
              src={view.photo.src}
              alt={view.photo.alt}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 44vw"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      <section className="page-shell grid gap-x-14 gap-y-10 py-14 sm:py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em]">{copy.included}</h2>
          <ol data-testid="package-items" className="mt-4 border-t border-ink/15">
            {tours.map((tour) => (
              <li key={tour.slug} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 border-b border-ink/10 py-3">
                <span className="relative aspect-square overflow-hidden rounded-xl bg-linen">
                  {tour.images[0] && (
                    <Image src={tour.images[0].src} alt="" fill sizes="56px" className="object-cover" />
                  )}
                </span>
                <span className="min-w-0">
                  <LocaleLink href={`/tours/${tour.slug}`} className="font-bold leading-snug hover:text-accent">
                    {tour.title}
                  </LocaleLink>
                  <span className="block text-[13px] text-slate">
                    {[tour.durationLabel, night(tour)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-right tabular-nums">
                  <PackageItemPrice slug={tour.slug} />
                  <span className="block text-[12px] text-slate">{copy.perPerson}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[13px] leading-snug text-slate">{copy.standardNote}</p>
          <p className="mt-2 text-[13px] leading-snug text-slate">{copy.proposed}</p>
          <DemoNote locale={lang} className="mt-2" />
        </div>

        <div id={BOOKING_ID} data-testid="package-booking" className="scroll-mt-24">
          <PackageBookingForm />
        </div>
      </section>
      <PackageMobileBar targetId={BOOKING_ID} />
    </PackageBookingProvider>
  );
}
