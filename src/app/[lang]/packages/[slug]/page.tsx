import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { Crumbs } from "@/components/ui/Crumbs";
import { DemoNote } from "@/components/ui/DemoNote";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { PACKAGES } from "@/lib/packages";
import { getPackageViews } from "@/lib/packagesServer";
import { pickLocalized } from "@/lib/i18n/catalog";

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
  const town = (city: string) => getDepartureHubMeta(city, lang)?.name ?? city;

  return (
    <>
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
            <div data-testid="package-summary-price" className="mt-6 border-t border-ink/15 pt-4">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[2.4rem] font-extrabold leading-none tabular-nums tracking-[-0.05em]">
                  {formatPriceEur(quote.price, lang)}
                </span>
                <span className="font-semibold">{copy.perPerson}</span>
              </p>
              <p data-testid="package-all-included" className="mt-1 font-bold uppercase tracking-[0.04em] text-petrol">
                {copy.allIncluded(tours.length)}
              </p>
              <p className="mt-1 tabular-nums text-slate">
                {copy.separatelyLine(formatPriceEur(quote.combined, lang), formatPriceEur(quote.saving, lang))} ({quote.savingPercent}%)
              </p>
            </div>
            <dl className="mt-4 space-y-1 text-[15px] leading-snug">
              <div data-testid="package-minimum">
                <dt className="sr-only">{copy.minimumLabel}</dt>
                <dd>
                  {pkg.minGuests ? (
                    <>
                      <span className="font-bold">{copy.minimum(pkg.minGuests.value)}</span>
                      {pkg.minGuests.status === "proposed" && (
                        <span className="block text-[13px] text-slate">{copy.minimumProposed}</span>
                      )}
                    </>
                  ) : (
                    <span className="font-bold">{copy.minimumUnset}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="sr-only">{copy.stayLabel}</dt>
                <dd className="text-slate">{copy.stay(days)}</dd>
              </div>
              <div>
                <dt className="sr-only">{copy.cities}</dt>
                <dd className="text-slate">{copy.departing(town(quote.city))}</dd>
              </div>
            </dl>
            <LocaleLink
              href={`/build-your-trip?package=${pkg.slug}&city=${quote.city}`}
              data-testid="package-book"
              className={buttonVariants({ size: "lg", className: "mt-6" })}
            >
              {copy.book} <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </LocaleLink>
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
            {tours.map((tour, i) => (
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
                  <span className="block text-[13px] text-slate">{tour.durationLabel}</span>
                  <InclusionList slug={tour.slug} tier="standard" locale={lang} size="sm" className="mt-1" />
                </span>
                <span className="text-right tabular-nums">
                  {formatPriceEur(quote.items[i].price, lang)}
                  <span className="block text-[12px] text-slate">{copy.perPerson}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[13px] leading-snug text-slate">{copy.standardNote}</p>
        </div>

        <div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em]">{copy.byTown}</h2>
          <div className="mt-4 overflow-x-auto">
            <table data-testid="package-towns" className="w-full text-left text-[15px]">
              <thead className="text-[13px] text-slate">
                <tr className="border-b border-ink/15">
                  <th scope="col" className="py-2 font-semibold">{copy.town}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{copy.separately}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{copy.save}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{copy.packagePrice}</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.city} data-testid={`package-town-${q.city}`} className="border-b border-ink/10">
                    <th scope="row" className="py-2.5 font-semibold">
                      <LocaleLink
                        href={`/build-your-trip?package=${pkg.slug}&city=${q.city}`}
                        className="underline decoration-ink/30 underline-offset-4 hover:text-accent"
                      >
                        {town(q.city)}
                      </LocaleLink>
                    </th>
                    <td className="py-2.5 text-right tabular-nums">{formatPriceEur(q.combined, lang)}</td>
                    <td className="py-2.5 text-right tabular-nums text-olive">{formatPriceEur(q.saving, lang)}</td>
                    <td className="py-2.5 text-right font-extrabold tabular-nums">{formatPriceEur(q.price, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] leading-snug text-slate">{copy.proposed}</p>
          <DemoNote locale={lang} className="mt-2" />
        </div>
      </section>
    </>
  );
}
