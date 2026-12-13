import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Compass, Layers, Sun } from "lucide-react";
import { getCategoryEditorial } from "@/app/[lang]/experiences/categoryEditorial";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import {
  ACTIVE_LOCALES,
  isActiveLocale,
  type ActiveLocale,
} from "@/config/locales";
import {
  getCategoryMeta,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { getSeasonShortLabel } from "@/lib/availability";
import { getMessages } from "@/lib/i18n";
import { formatToursCount } from "@/lib/i18n/formatting";
import {
  getLocalizedCatalogService,
  getLocalizedEditorial,
} from "@/lib/localizeData";
import {
  EXPERIENCE_CATEGORY_SLUGS,
  SEASONS,
  type ExperienceCategorySlug,
} from "@/types/domain";

export function generateStaticParams() {
  return ACTIVE_LOCALES.flatMap((lang) =>
    EXPERIENCE_CATEGORY_SLUGS.map((slug) => ({ lang, slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const meta = getCategoryMeta(slug, locale);

  if (!meta) {
    return {
      title:
        locale === "pl"
          ? "Nie znaleziono kategorii"
          : "Experience Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title:
      locale === "pl"
        ? `${meta.name} — Wycieczki w Tunezji`
        : `${meta.name} Excursions in Tunisia`,
    description: meta.description,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ExperienceCategoryPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }
  const locale: ActiveLocale = lang;
  const isPl = locale === "pl";

  const categoryMeta = getCategoryMeta(slug, locale);

  if (
    !categoryMeta ||
    !(EXPERIENCE_CATEGORY_SLUGS as readonly string[]).includes(slug)
  ) {
    notFound();
  }

  const typedSlug = slug as ExperienceCategorySlug;
  const [catalog, editorial] = await Promise.all([
    getLocalizedCatalogService(locale),
    getLocalizedEditorial(locale),
  ]);

  const messages = getMessages(locale);
  const guide = getCategoryEditorial(typedSlug, locale, editorial);
  const allCategories = getLocalizedExperienceCategories(locale);

  const matchingTours = catalog.getToursByCategory(typedSlug);
  const primaryTours = matchingTours.filter((t) => t.category === typedSlug);
  const secondaryTours = matchingTours.filter((t) => t.category !== typedSlug);

  return (
    <div className="bg-ivory text-ink">
      {/* Deep Petrol Editorial Category Hero */}
      <section className="border-b border-aqua/20 bg-petrol py-10 text-ivory sm:py-14 lg:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <LocaleLink
            href="/experiences"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-aqua hover:text-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{messages.experiences.backToExperiences}</span>
          </LocaleLink>

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-[2px] border border-aqua/35 bg-petrol-deep/75 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-aqua">
                  {guide.eyebrow}
                </span>
                <span className="font-mono text-xs text-ivory/80">
                  {formatToursCount(matchingTours.length, locale)}
                </span>
              </div>

              <h1 className="mt-3.5 type-display-section text-ivory">
                {categoryMeta.name}
              </h1>

              <p className="mt-4 text-[15px] sm:text-lg text-ivory/90 leading-relaxed">
                {guide.editorialLead}
              </p>

              <p className="mt-2.5 text-sm text-ivory/75 leading-relaxed">
                {categoryMeta.description}
              </p>

              {/* Hairline Pacing & Suitability Specs */}
              <div className="mt-6 grid grid-cols-1 gap-4 border-y border-aqua/20 py-4 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                    {messages.experiences.pacingLabel}
                  </p>
                  <p className="mt-1 text-sm font-medium text-ivory">
                    {guide.pacingNote}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                    {messages.experiences.idealForLabel}
                  </p>
                  <p className="mt-1 text-sm font-medium text-ivory">
                    {guide.idealFor}
                  </p>
                </div>
              </div>

              {/* Seasonal Browsing Strip */}
              <div className="mt-5 rounded-[4px] border border-aqua/20 bg-petrol-deep/70 p-4">
                <div className="flex items-start gap-2 text-xs text-ivory/90">
                  <Sun
                    className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <p className="leading-relaxed">{guide.seasonalHighlight}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-aqua">
                    {isPl ? "Przeglądaj według sezonu:" : "Browse by season:"}
                  </span>
                  {SEASONS.map((s) => {
                    const isRecommended = guide.recommendedSeasons.includes(s);
                    return (
                      <LocaleLink
                        key={s}
                        href={`/tours?category=${typedSlug}&season=${s}`}
                        className={`inline-flex min-h-[36px] items-center rounded-[2px] border px-3 py-1 text-xs font-semibold transition-colors ${
                          isRecommended
                            ? "border-terracotta bg-terracotta text-ivory hover:bg-terracotta-hover"
                            : "border-aqua/30 bg-transparent text-ivory/90 hover:border-ivory hover:text-ivory"
                        }`}
                      >
                        {getSeasonShortLabel(s, locale)}
                      </LocaleLink>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] text-ivory/65">
                  {isPl
                    ? "Przykładowa dostępność sezonowa — do potwierdzenia u organizatora."
                    : "Illustrative seasonal availability — subject to operator confirmation."}
                </p>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <LocaleLink
                  href={`/tours?category=${typedSlug}`}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>
                    {isPl
                      ? `Filtruj: ${categoryMeta.shortName} (miasto i data)`
                      : `Filter ${categoryMeta.shortName} by City & Date`}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </LocaleLink>
                <LocaleLink
                  href={`/collections/${guide.featuredCollectionSlug}`}
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-aqua/40 px-4 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-petrol-deep"
                >
                  <Layers className="h-4 w-4 text-aqua" strokeWidth={1.75} />
                  <span>
                    {messages.experiences.featuredCollectionLabel}:{" "}
                    {guide.featuredCollectionTitle}
                  </span>
                </LocaleLink>
                {typedSlug === "sahara-desert" && (
                  <LocaleLink
                    href="/sahara"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>{messages.home.saharaSpotlight.cta}</span>
                  </LocaleLink>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-aqua/25 bg-petrol-deep">
                <Image
                  src={guide.heroImage}
                  alt={guide.heroAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Category Tours */}
      <section className="border-b border-sand bg-ivory py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 border-b border-sand pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {categoryMeta.name}
              </p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-ink text-balance">
                {isPl
                  ? `Główne trasy kategorii (${formatToursCount(primaryTours.length, "pl")})`
                  : `${primaryTours.length} signature ${categoryMeta.shortName.toLowerCase()} excursions`}
              </h2>
            </div>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "editorial",
                size: "sm",
                className: "self-start sm:self-auto",
              })}
            >
              <span>
                {isPl ? "Pełny katalog wycieczek" : "View full catalogue"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {primaryTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} showVerification />
            ))}
          </div>
        </div>
      </section>

      {/* Secondary / Cross-Category Tours */}
      {secondaryTours.length > 0 && (
        <section className="border-b border-sand bg-linen py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl border-b border-sand pb-5">
              <Badge tone="petrol">
                {isPl ? "Trasy uzupełniające" : "Complementary Routes"}
              </Badge>
              <h2 className="mt-2.5 font-serif text-3xl sm:text-4xl font-normal text-ink text-balance">
                {isPl
                  ? `Polecane również dla miłośników stylu: ${categoryMeta.shortName}`
                  : `Also recommended for ${categoryMeta.shortName.toLowerCase()} travellers`}
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {secondaryTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} showVerification />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Other Categories Strip */}
      <section className="overflow-x-clip bg-ivory py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-petrol">
            <Compass
              className="h-3.5 w-3.5 text-terracotta"
              strokeWidth={1.75}
            />
            <span>
              {isPl ? "Zmień kategorię wycieczek" : "Switch Experience Category"}
            </span>
          </div>
          <div className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 sm:gap-2.5">
            {allCategories.map((cat) => (
              <LocaleLink
                key={cat.slug}
                href={`/experiences/${cat.slug}`}
                className={buttonVariants({
                  variant: cat.slug === typedSlug ? "petrol" : "outline",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0 shrink-0",
                })}
              >
                {cat.name}
              </LocaleLink>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
