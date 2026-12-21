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
import { getSupplierCards, makeOwnedCard } from "@/lib/supplierCatalogue";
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
      tx(locale, "Browse {0}'s catalogue of Standard and VIP Tunisia excursions departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui and Djerba.", "Przeglądaj katalog {0}: wycieczki standardowe i VIP po Tunezji z wyjazdami z Monastiru, Tunisu, Hammametu, Mahdii, Susy, Port El Kantaoui i Dżerby.", brandConfig.name),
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

  const cards = getSupplierCards();
  const copy = getPageCopy(locale).catalogue;
  const journeys = getJourneysCopy(locale);

  return (
    <>
      <header className="page-shell grid gap-x-12 gap-y-3 pb-5 pt-5 sm:pb-10 sm:pt-12 lg:grid-cols-[1.6fr_1fr] lg:items-end">
        <h1 className="type-display-page max-sm:text-[clamp(2.1rem,9vw,2.6rem)]">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-base leading-relaxed text-slate sm:text-lg">
          {copy.body}
        </p>
      </header>

      {/* No Suspense: the filters are already awaited, and a boundary would
          send an empty page first and a second, hidden copy of the list. */}
      <ExploreCatalogue
        tours={catalog.getAllTours()}
        ownedCards={cards.map((card) => makeOwnedCard(card, locale))}
        initialFilters={parseInitialCatalogueFilters(resolvedParams)}
      />

      <aside className="page-shell pb-16 sm:pb-24">
        <div className="flex flex-col gap-x-10 gap-y-5 rounded-[1.75rem] bg-aqua p-6 sm:p-9 lg:flex-row lg:items-center lg:justify-between">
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
