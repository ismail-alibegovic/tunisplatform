import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExploreCatalogue } from "@/components/tours/ExploreCatalogue";
import { parseInitialCatalogueFilters } from "@/components/tours/catalogueFilters";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getPageCopy } from "@/lib/i18n/pages";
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

  const copy = getPageCopy(locale).catalogue;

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
        initialFilters={parseInitialCatalogueFilters(resolvedParams)}
      />
    </>
  );
}
