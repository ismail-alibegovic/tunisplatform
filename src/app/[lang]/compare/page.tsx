import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/compare/CompareView";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { MAX_COMPARE_TOURS } from "@/lib/storage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const copy = getDiscoverCopy(locale).compare;
  return {
    title: copy.open,
    description: copy.intro,
    robots: { index: false, follow: false },
  };
}

/** The shortlist travels in the link, so a comparison can be shared. */
export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ tours?: string | string[] }>;
}) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isActiveLocale(lang)) notFound();
  const copy = getDiscoverCopy(lang).compare;
  const catalog = await getLocalizedCatalogService(lang);
  const requested = [query.tours ?? ""].flat().join(",").split(",");
  const tours = [...new Set(requested)]
    .flatMap((slug) => catalog.getTourBySlug(slug) ?? [])
    .slice(0, MAX_COMPARE_TOURS);

  return (
    <>
      <header className="page-shell pb-6 pt-7 sm:pb-9 sm:pt-12">
        <h1 className="type-display-section max-w-4xl">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed sm:text-lg text-slate">
          {copy.intro}
        </p>
      </header>
      <CompareView tours={tours} />
    </>
  );
}
