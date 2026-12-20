import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PackageCard } from "@/components/packages/PackageCard";
import { DemoNote } from "@/components/ui/DemoNote";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { getPackageViews } from "@/lib/packagesServer";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPackagesCopy(isActiveLocale(lang) ? lang : "en");
  return {
    alternates: localeAlternates(lang, "/packages"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

export default async function PackagesPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPackagesCopy(lang);
  const views = await getPackageViews(lang);

  return (
    <>
      <header className="page-shell pt-10 sm:pt-16">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent">{copy.eyebrow}</p>
        <h1 className="type-display-page mt-3">{copy.title}</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate">{copy.body}</p>
      </header>
      <section className="page-shell pb-16 pt-10 sm:pb-24">
        <ul data-testid="packages-list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {views.map((view) => (
            <li key={view.pkg.slug} className="flex">
              <PackageCard
                pkg={view.pkg}
                locale={lang}
                quote={view.quote}
                cities={view.cities}
                days={view.days}
                season={view.season}
                titles={view.titles}
                photo={view.photo}
              />
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-[13px] leading-snug text-slate">{copy.proposed}</p>
        <DemoNote locale={lang} className="mt-2" />
      </section>
    </>
  );
}
