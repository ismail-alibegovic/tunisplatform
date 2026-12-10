import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Compass, Layers, Sun } from "lucide-react";
import { CATEGORY_EDITORIAL_MAP } from "@/app/experiences/categoryEditorial";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  EXPERIENCE_CATEGORIES,
  getCategoryMeta,
} from "@/config/navigation";
import { getSeasonShortLabel } from "@/lib/availability";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import {
  EXPERIENCE_CATEGORY_SLUGS,
  SEASONS,
  type ExperienceCategorySlug,
} from "@/types/domain";

export function generateStaticParams() {
  return EXPERIENCE_CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = getCategoryMeta(slug);
  if (!meta) {
    return {
      title: "Experience Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${meta.name} Excursions in Tunisia`,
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categoryMeta = getCategoryMeta(slug);

  if (
    !categoryMeta ||
    !(EXPERIENCE_CATEGORY_SLUGS as readonly string[]).includes(slug)
  ) {
    notFound();
  }

  const typedSlug = slug as ExperienceCategorySlug;
  const guide = CATEGORY_EDITORIAL_MAP[typedSlug];
  const catalog = await getServerCatalogService();

  const matchingTours = catalog.getToursByCategory(typedSlug);
  const primaryTours = matchingTours.filter((t) => t.category === typedSlug);
  const secondaryTours = matchingTours.filter((t) => t.category !== typedSlug);

  return (
    <div className="bg-ivory">
      {/* Category Hero */}
      <section className="border-b border-sand bg-linen py-8 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/experiences"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>All Experience Categories</span>
          </Link>

          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone="terracotta">{guide.eyebrow}</Badge>
                <span className="font-mono text-xs text-slate">
                  {matchingTours.length} matching excursions
                </span>
              </div>

              <h1 className="mt-3 font-serif text-[clamp(1.75rem,6.5vw,3rem)] font-medium leading-[1.08] text-charcoal text-balance">
                {categoryMeta.name}
              </h1>

              <p className="mt-3 sm:mt-4 text-[15px] sm:text-base text-charcoal/85 leading-relaxed">
                {guide.editorialLead}
              </p>

              <p className="mt-2.5 text-sm text-slate leading-relaxed">
                {categoryMeta.description}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[4px] border border-sand bg-ivory p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    Typical Pacing
                  </p>
                  <p className="mt-1 text-sm font-medium text-charcoal">
                    {guide.pacingNote}
                  </p>
                </div>
                <div className="rounded-[4px] border border-sand bg-ivory p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    Well Suited For
                  </p>
                  <p className="mt-1 text-sm font-medium text-charcoal">
                    {guide.idealFor}
                  </p>
                </div>
              </div>

              {/* Seasonal Browsing Strip */}
              <div className="mt-4 rounded-[4px] border border-sand bg-ivory p-4">
                <div className="flex items-start gap-2 text-xs text-charcoal">
                  <Sun
                    className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <p className="leading-relaxed">{guide.seasonalHighlight}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
                    Browse by season:
                  </span>
                  {SEASONS.map((s) => {
                    const isRecommended = guide.recommendedSeasons.includes(s);
                    return (
                      <Link
                        key={s}
                        href={`/tours?category=${typedSlug}&season=${s}`}
                        className={buttonVariants({
                          variant: isRecommended ? "secondary" : "outline",
                          size: "sm",
                          className: "min-h-[44px] sm:min-h-0 text-xs",
                        })}
                      >
                        {getSeasonShortLabel(s)}
                      </Link>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] text-slate">
                  Illustrative seasonal availability — subject to operator
                  confirmation.
                </p>
              </div>

              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3">
                <Link
                  href={`/tours?category=${typedSlug}`}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>Filter {categoryMeta.shortName} by City &amp; Date</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href={`/collections/${guide.featuredCollectionSlug}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <Layers
                    className="h-4 w-4 text-mediterranean"
                    strokeWidth={1.75}
                  />
                  <span>Collection: {guide.featuredCollectionTitle}</span>
                </Link>
                {typedSlug === "sahara-desert" && (
                  <Link
                    href="/sahara"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>Compare 2-Day Sahara Routes</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand bg-charcoal">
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
      <section className="border-b border-sand bg-ivory py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-terracotta">
                Core {categoryMeta.name}
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                {primaryTours.length} signature{" "}
                {categoryMeta.shortName.toLowerCase()} excursions
              </h2>
            </div>
            <Link
              href="/tours"
              className={buttonVariants({
                variant: "editorial",
                size: "sm",
                className: "min-h-[44px] sm:min-h-0 self-start sm:self-auto",
              })}
            >
              <span>View full catalogue</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {primaryTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} showVerification />
            ))}
          </div>
        </div>
      </section>

      {/* Secondary / Cross-Category Tours */}
      {secondaryTours.length > 0 && (
        <section className="border-b border-sand bg-linen py-10 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-mediterranean">
                Complementary Routes
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                Also recommended for {categoryMeta.shortName.toLowerCase()}{" "}
                travellers
              </h2>
            </div>

            <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {secondaryTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} showVerification />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Other Categories Strip */}
      <section className="overflow-x-clip bg-ivory py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-slate">
            <Compass
              className="h-3.5 w-3.5 text-terracotta"
              strokeWidth={1.75}
            />
            <span>Switch Experience Category</span>
          </div>
          <div className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 sm:gap-2.5">
            {EXPERIENCE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/experiences/${cat.slug}`}
                className={buttonVariants({
                  variant: cat.slug === typedSlug ? "secondary" : "outline",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0 shrink-0",
                })}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
