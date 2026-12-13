import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Globe } from "lucide-react";
import { ExploreCatalogue } from "@/components/tours/ExploreCatalogue";
import { parseInitialCatalogueFilters } from "@/components/tours/catalogueFilters";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { formatToursCount } from "@/lib/i18n/formatting";
import { getLocalizedCatalogService } from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.catalogue.title,
    description:
      locale === "pl"
        ? `Przeglądaj katalog ${brandConfig.name}: wycieczki standardowe i VIP po Tunezji z wyjazdami z Monastiru, Tunisu, Hammametu, Mahdii, Susy oraz Port El Kantaoui.`
        : `Browse ${brandConfig.name}'s catalogue of Standard and VIP Tunisia excursions departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ToursPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }
  const locale: ActiveLocale = lang;

  const [resolvedParams, catalog] = await Promise.all([
    searchParams,
    getLocalizedCatalogService(locale),
  ]);

  const messages = getMessages(locale);
  const tours = catalog.getAllTours();
  const cities = catalog.getAllDepartureCities();
  const initialFilters = parseInitialCatalogueFilters(resolvedParams);
  const isPl = locale === "pl";

  return (
    <div className="bg-ivory text-ink">
      {/* Deep Petrol Editorial Catalogue Masthead */}
      <section className="border-b border-aqua/20 bg-petrol py-10 text-ivory sm:py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-[2px] border border-aqua/30 bg-petrol-deep/75 px-3 py-1">
                <Globe className="h-3.5 w-3.5 text-aqua" strokeWidth={1.6} />
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                  {messages.country.tunisia} ·{" "}
                  {formatToursCount(tours.length, locale)} ·{" "}
                  {isPl ? "6 miast wyjazdu" : "6 Departure Cities"}
                </span>
              </div>

              <h1 className="mt-4 type-display-section text-ivory">
                {messages.catalogue.title}
              </h1>

              <p className="mt-3 max-w-2xl text-sm sm:text-base text-ivory/85 leading-relaxed">
                {messages.catalogue.subtitle}
              </p>

              <p className="mt-2.5 font-mono text-[11px] text-aqua/85">
                {isPl
                  ? "Przykładowa dostępność sezonowa — wymaga potwierdzenia przez lokalnego organizatora."
                  : "Illustrative seasonal availability — subject to operator confirmation."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <LocaleLink
                href="/sahara"
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>{messages.catalogue.durationOptions.multiDay}</span>
              </LocaleLink>
              <LocaleLink
                href="/build-your-trip"
                className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-2 rounded-[2px] border border-aqua/40 px-4 py-2 text-xs font-semibold tracking-[0.04em] text-ivory transition-colors hover:bg-ivory hover:text-petrol-deep"
              >
                <span>{messages.nav.buildTrip}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </LocaleLink>
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate sm:px-6 lg:px-8">
            {isPl
              ? "Ładowanie katalogu wycieczek..."
              : "Loading excursion catalogue..."}
          </div>
        }
      >
        <ExploreCatalogue
          tours={tours}
          cities={cities}
          initialFilters={initialFilters}
        />
      </Suspense>
    </div>
  );
}
