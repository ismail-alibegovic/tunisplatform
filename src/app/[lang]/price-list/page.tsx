import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PriceListClient, type PackageRow } from "@/components/price-list/PriceListClient";
import { DemoNote } from "@/components/ui/DemoNote";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, localeAlternates, type ActiveLocale } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { pickLocalized, tx } from "@/lib/i18n/catalog";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";
import { getPackageViews } from "@/lib/packagesServer";
import { buildPriceListRows, type ProposedPrice } from "@/lib/priceList";
import proposalData from "../../../../data/pricing-proposals.json";
import type { DepartureHubSlug, VariantOption } from "@/types/domain";

type Params = Promise<{ lang: string }>;

const title = (locale: ActiveLocale) => tx(locale, "Price list and weekly schedule", "Cennik i plan tygodnia");

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  return {
    alternates: localeAlternates(lang, "/price-list"),
    title: title(locale),
    description: tx(
      locale,
      "Every excursion and circuit from your town: prices per person, departure days and times, Standard and VIP.",
      "Wszystkie wycieczki i objazdy z Twojego miasta: ceny za osobę, dni i godziny wyjazdów, Standard i VIP.",
    ),
    robots: { index: false, follow: false },
  };
}

interface ProposalFile {
  proposals: { slug: string; town: string; tier: string; option: string | null; currentPrice: number; proposedPrice: number }[];
  packages: { package: string; town: string; proposed_package: number }[];
}

export default async function PriceListPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();

  const [tours, circuits, packageViews] = await Promise.all([
    getLocalizedTours(lang),
    getLocalizedCircuits(lang),
    getPackageViews(lang),
  ]);
  const hubs = getLocalizedDepartureHubs(lang).map((hub) => ({ slug: hub.slug, name: hub.name }));
  const hubByEnglishName = new Map(getLocalizedDepartureHubs("en").map((hub) => [hub.name, hub.slug]));

  const file = proposalData as ProposalFile;
  const proposals: ProposedPrice[] = file.proposals.map((p) => ({
    slug: p.slug,
    city: p.town as DepartureHubSlug,
    tier: p.tier === "vip" ? "vip" : "standard",
    option: (p.option as VariantOption | null) ?? null,
    current: p.currentPrice,
    proposed: p.proposedPrice,
  }));

  const packages: PackageRow[] = packageViews.map((view) => {
    const proposed: PackageRow["proposed"] = {};
    for (const row of file.packages.filter((p) => p.package === view.pkg.slug)) {
      const city = hubByEnglishName.get(row.town);
      if (city) proposed[city] = row.proposed_package;
    }
    return {
      slug: view.pkg.slug,
      title: pickLocalized(view.pkg.title, lang),
      excursions: view.pkg.tours.length,
      titles: view.titles,
      minGuests: view.pkg.minGuests,
      cities: Object.fromEntries(
        view.quotes.map((quote) => [quote.city, { price: quote.price, combined: quote.combined, percent: quote.savingPercent }]),
      ),
      proposed,
    };
  });

  return (
    <>
      <div className="page-shell pt-10 sm:pt-16 print:hidden">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent">
          {tx(lang, "Price list", "Cennik")}
        </p>
        <h1 className="type-display-page mt-3">{title(lang)}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate">
          {tx(
            lang,
            "Choose the town you stay in and your dates: every excursion and circuit that leaves from there, with the price per person, the departure days and the times, on one page.",
            "Wybierz miasto pobytu i daty: wszystkie wycieczki i objazdy z wyjazdem stamtąd, z ceną za osobę, dniami wyjazdów i godzinami, na jednej stronie.",
          )}
        </p>
      </div>
      <PriceListClient
        locale={lang}
        hubs={hubs}
        rows={buildPriceListRows([...tours, ...circuits])}
        packages={packages}
        proposals={proposals}
        whatsappNumber={brandConfig.whatsappNumber}
      />
      <div className="page-shell -mt-8 pb-16">
        <DemoNote locale={lang} />
      </div>
    </>
  );
}
