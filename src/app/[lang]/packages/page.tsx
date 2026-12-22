import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PackageList } from "@/components/packages/PackageList";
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
      <header className="page-shell flex flex-wrap items-end justify-between gap-x-12 gap-y-1.5 pt-5 sm:pt-8">
        <h1 className="type-display-page !text-[clamp(1.75rem,3.6vw,3.2rem)]">{copy.title}</h1>
        <p className="max-w-md leading-snug text-slate">{copy.body}</p>
      </header>
      <section className="page-shell pb-8 pt-5 sm:pb-11 sm:pt-7">
        <PackageList
          packages={views.map(({ pkg, quotes, cities, season, titles, photo }) => ({
            pkg, quotes, cities, season, titles, photo,
          }))}
        />
        <p className="mt-6 max-w-2xl text-[13px] leading-snug text-slate">{copy.proposed}</p>
        <DemoNote locale={lang} className="mt-2" />
      </section>
    </>
  );
}
