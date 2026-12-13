import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Compass, Sun } from "lucide-react";
import { getCategoryEditorialMap } from "@/app/[lang]/experiences/categoryEditorial";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getLocalizedExperienceCategories } from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import { formatToursCount } from "@/lib/i18n/formatting";
import {
  getLocalizedCatalogService,
  getLocalizedEditorial,
} from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.experiences.indexTitle,
    description:
      locale === "pl"
        ? `Poznaj pięć głównych stylów wycieczek ${brandConfig.name} w Tunezji: Kultura i historia, Dwudniowa Sahara, Morze i wybrzeże, Przygoda i plener oraz Dla rodzin.`
        : `Explore ${brandConfig.name}'s five Tunisia excursion styles: Cultural & Historical, 2-Day Sahara, Mediterranean & Coastal, Adventure & Outdoor, and Family.`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ExperiencesIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }
  const locale: ActiveLocale = lang;
  const isPl = locale === "pl";

  const [catalog, editorial] = await Promise.all([
    getLocalizedCatalogService(locale),
    getLocalizedEditorial(locale),
  ]);

  const messages = getMessages(locale);
  const allTours = catalog.getAllTours();
  const categories = getLocalizedExperienceCategories(locale);
  const editorialMap = getCategoryEditorialMap(locale, editorial);

  return (
    <div className="bg-ivory text-ink">
      {/* Deep Petrol Editorial Masthead */}
      <section className="border-b border-aqua/20 bg-petrol py-12 text-ivory sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-[2px] border border-aqua/35 bg-petrol-deep/75 px-3 py-1">
              <Compass className="h-3.5 w-3.5 text-aqua" strokeWidth={1.6} />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                {isPl
                  ? "Pięć stylów podróżowania · Tunezja"
                  : "Five Travel Styles · Tunisia"}
              </span>
            </div>

            <h1 className="mt-4 type-display-section text-ivory">
              {messages.experiences.indexTitle}
            </h1>

            <p className="mt-3.5 text-[15px] sm:text-lg text-ivory/85 leading-relaxed">
              {messages.experiences.indexSubtitle} (
              {formatToursCount(allTours.length, locale)})
            </p>

            <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <LocaleLink
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>
                  {isPl
                    ? "Otwórz pełny katalog wycieczek"
                    : "Open Full Excursion Catalogue"}
                </span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
              <LocaleLink
                href="/collections"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-aqua/40 px-5 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-petrol-deep"
              >
                <span>{messages.footer.links.allCollections}</span>
              </LocaleLink>
            </div>
          </div>
        </div>
      </section>

      {/* 01–05 Asymmetric Category Chapters */}
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl space-y-10 sm:space-y-14 px-4 sm:px-6 lg:px-8">
          {categories.map((category, index) => {
            const guide = editorialMap[category.slug];
            const matchingTours = allTours.filter(
              (t) =>
                t.category === category.slug ||
                t.secondaryCategories.includes(category.slug),
            );
            const primaryCount = allTours.filter(
              (t) => t.category === category.slug,
            ).length;
            const imageFirst = index % 2 === 0;
            const chapterNum = String(index + 1).padStart(2, "0");

            return (
              <article
                key={category.slug}
                className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand bg-linen/60 lg:grid-cols-12"
              >
                <div
                  className={`relative aspect-[16/10] lg:aspect-auto lg:min-h-[360px] lg:col-span-5 overflow-hidden bg-petrol-deep ${
                    imageFirst ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <Image
                    src={guide.heroImage}
                    alt={guide.heroAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute left-4 top-4">
                    <span className="inline-flex items-center rounded-[2px] bg-petrol-deep/85 px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.12em] text-aqua">
                      {chapterNum}
                    </span>
                  </div>
                </div>

                <div
                  className={`flex flex-col justify-between bg-ivory p-5 sm:p-8 lg:col-span-7 lg:p-10 ${
                    imageFirst ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                      <Badge tone="petrol">{guide.eyebrow}</Badge>
                      <span className="font-mono text-xs text-slate">
                        {isPl
                          ? `${primaryCount} głównych · ${matchingTours.length} łącznie`
                          : `${primaryCount} core · ${matchingTours.length} total matching`}
                      </span>
                    </div>

                    <h2 className="mt-4 font-serif text-3xl sm:text-4xl font-normal text-ink text-balance">
                      {category.name}
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-ink/80 leading-relaxed">
                      {guide.editorialLead}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 border-y border-sand py-4 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-mono uppercase tracking-[0.1em] text-slate">
                          {messages.experiences.pacingLabel}:{" "}
                        </span>
                        <span className="font-medium text-ink">
                          {guide.pacingNote}
                        </span>
                      </div>
                      <div>
                        <span className="font-mono uppercase tracking-[0.1em] text-slate">
                          {messages.experiences.idealForLabel}:{" "}
                        </span>
                        <span className="font-medium text-ink">
                          {guide.idealFor}
                        </span>
                      </div>
                      <div className="sm:col-span-2 flex items-start gap-2 text-slate">
                        <Sun
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta"
                          strokeWidth={1.75}
                        />
                        <span>{guide.seasonalHighlight}</span>
                      </div>
                    </div>

                    <ul className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                      {matchingTours.slice(0, 4).map((t) => (
                        <li key={t.id} className="shrink-0">
                          <LocaleLink
                            href={`/tours/${t.slug}`}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 whitespace-nowrap rounded-[2px] border border-sand bg-linen/60 px-3 py-2 sm:px-2.5 sm:py-1 text-xs font-medium text-ink transition-colors hover:border-petrol hover:text-petrol"
                          >
                            <span>{t.title}</span>
                          </LocaleLink>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-2">
                    <LocaleLink
                      href={`/experiences/${category.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>
                        {isPl
                          ? `Odkryj: ${category.shortName}`
                          : `Explore ${category.shortName}`}
                      </span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </LocaleLink>
                    <LocaleLink
                      href={`/tours?category=${category.slug}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>
                        {isPl ? "Filtruj w katalogu" : "Filter in Catalogue"}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </LocaleLink>
                    {category.slug === "sahara-desert" && (
                      <LocaleLink
                        href="/sahara"
                        className={buttonVariants({
                          variant: "petrol",
                          size: "md",
                          className: "min-h-[44px] w-full sm:w-auto",
                        })}
                      >
                        <span>{messages.home.saharaSpotlight.cta}</span>
                      </LocaleLink>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
