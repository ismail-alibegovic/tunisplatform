import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedExperienceCategories } from "@/config/navigation";
import { formatToursCount } from "@/lib/i18n/formatting";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").themes;
  return {
    alternates: localeAlternates(lang, "/experiences"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

const FRAMES = [
  "sm:col-span-2 lg:col-span-7 lg:h-[34rem]",
  "lg:col-span-5 lg:h-[34rem]",
  "lg:col-span-4 lg:h-[28rem]",
  "lg:col-span-4 lg:h-[28rem]",
  "lg:col-span-4 lg:h-[28rem]",
];

export default async function ExperiencesPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang);
  const [catalog, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  const tours = catalog.getAllTours();

  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.7fr_1fr]">
        <h1 className="type-display-page">
          <SplitTitle parts={copy.themes.title} />
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-slate">
          {copy.themes.body}
        </p>
      </header>

      <ul className="page-shell grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
        {getLocalizedExperienceCategories(lang).map((theme, i) => {
          const text = copy.theme.items[theme.slug];
          const count = tours.filter(
            (t) =>
              t.category === theme.slug ||
              t.secondaryCategories.includes(theme.slug),
          ).length;
          return (
            <li
              key={theme.slug}
              className={cn("h-[24rem]", FRAMES[i])}
            >
              <LocaleLink
                href={`/experiences/${theme.slug}`}
                className="on-dark group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-[1.75rem] bg-petrol p-6 text-ivory sm:p-8"
              >
                <Image
                  src={photo(text.photo).src}
                  alt=""
                  fill
                  priority={i < 2}
                  sizes="(max-width: 1023px) 100vw, 55vw"
                  className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-petrol-deep/90 via-petrol-deep/20 via-45% to-transparent to-75%" />
                <h2
                  className={cn(
                    "tracking-[-0.05em]",
                    i < 2
                      ? "text-[clamp(2.2rem,4.2vw,4rem)] leading-[0.98]"
                      : "text-[clamp(1.9rem,2.7vw,2.6rem)] leading-none",
                  )}
                >
                  {theme.name}
                </h2>
                <p className="mt-2 max-w-md leading-snug">{text.body}</p>
                <p className="mt-3 font-bold">
                  {formatToursCount(count, lang)}
                </p>
              </LocaleLink>
            </li>
          );
        })}
      </ul>

      <section className="page-shell grid gap-x-14 gap-y-8 py-20 sm:py-28 lg:grid-cols-[1fr_1.4fr]">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.themes.moreTitle} />
        </h2>
        <ul className="border-t border-ink/15">
          {copy.themes.more.map((item) => (
            <li key={item.href} className="border-b border-ink/10">
              <LocaleLink
                href={item.href}
                className="group grid items-baseline gap-x-6 gap-y-1 py-5 sm:grid-cols-[14rem_1fr_auto]"
              >
                <span className="text-xl font-extrabold tracking-[-0.03em] group-hover:text-accent">
                  {item.title}
                </span>
                <span className="text-slate">{item.body}</span>
                <ArrowRight className="hidden h-5 w-5 self-center transition-transform group-hover:translate-x-1 sm:block" />
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
