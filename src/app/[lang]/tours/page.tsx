import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExploreCatalogue } from "@/components/tours/ExploreCatalogue";
import { parseInitialCatalogueFilters } from "@/components/tours/catalogueFilters";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { tx } from "@/lib/i18n/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    alternates: localeAlternates(lang, "/tours"),
    title: messages.catalogue.title,
    description:
      tx(locale, "Browse {0}'s catalogue of Standard and VIP Tunisia excursions departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.", "Przeglądaj katalog {0}: wycieczki standardowe i VIP po Tunezji z wyjazdami z Monastiru, Tunisu, Hammametu, Mahdii, Susy oraz Port El Kantaoui.", brandConfig.name),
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

  const copy = getPageCopy(locale).catalogue;
  const journeys = getJourneysCopy(locale);

  return (
    <>
      <header className="page-shell flex flex-wrap items-end justify-between gap-x-12 gap-y-1.5 pb-4 pt-4 sm:pb-7 sm:pt-8">
        <h1 className="type-display-page !text-[clamp(1.75rem,3.6vw,3.2rem)]">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-[15px] leading-snug text-slate sm:text-base">
          {copy.body}
        </p>
      </header>

      {/* No Suspense: the filters are already awaited, and a boundary would
          send an empty page first and a second, hidden copy of the list. */}
      <ExploreCatalogue
        tours={catalog.getAllTours()}
        initialFilters={parseInitialCatalogueFilters(resolvedParams)}
      />

      <aside className="page-shell pb-10 sm:pb-11">
        <div className="flex flex-col gap-x-10 gap-y-4 rounded-[1.75rem] bg-linen p-6 sm:p-9 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-xl text-xl font-bold leading-snug tracking-[-0.02em] sm:text-2xl">
            {journeys.bridge.tours}
          </p>
          <LocaleLink
            href="/circuits"
            data-testid="tours-to-circuits"
            className={buttonVariants({ variant: "petrol", size: "lg", className: "shrink-0 self-start" })}
          >
            {journeys.split.journeyCta}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </LocaleLink>
        </div>
      </aside>
    </>
  );
}
