import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CATEGORY_EDITORIAL_MAP } from "@/app/experiences/categoryEditorial";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { EXPERIENCE_CATEGORIES } from "@/config/navigation";
import { getServerCatalogService } from "@/lib/services/catalogServer";

export const metadata: Metadata = {
  title: "Tunisia Experience Categories",
  description: `Explore ${brandConfig.name}'s five curated Tunisia excursion styles: Cultural & Historical, 2-Day Sahara, Mediterranean & Coastal, Adventure & Outdoor, and Family.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ExperiencesIndexPage() {
  const catalog = await getServerCatalogService();
  const allTours = catalog.getAllTours();

  return (
    <div className="bg-ivory">
      {/* Header */}
      <section className="border-b border-sand bg-linen py-8 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <Badge tone="terracotta">Five Curated Styles</Badge>
            <h1 className="mt-3 font-serif text-[clamp(1.75rem,6.5vw,3rem)] font-medium leading-[1.08] text-charcoal text-balance">
              Tunisia experiences by travel style
            </h1>
            <p className="mt-3 sm:mt-4 text-[15px] sm:text-base text-charcoal/80 leading-relaxed">
              Every excursion in our {allTours.length}-tour catalogue belongs to a
              clear editorial discipline—helping you match monument depth, sea
              days, active trails, or overnight Sahara crossings to your pace.
            </p>
            <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Link
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>Open Full Filterable Catalogue</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/collections"
                className={buttonVariants({
                  variant: "outline",
                  size: "md",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>Browse Curated Collections</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Category Dossiers */}
      <section className="py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 px-4 sm:px-6 lg:px-8">
          {EXPERIENCE_CATEGORIES.map((category, index) => {
            const dossier = CATEGORY_EDITORIAL_MAP[category.slug];
            const matchingTours = allTours.filter(
              (t) =>
                t.category === category.slug ||
                t.secondaryCategories.includes(category.slug),
            );
            const primaryCount = allTours.filter(
              (t) => t.category === category.slug,
            ).length;
            const imageFirst = index % 2 === 0;

            return (
              <article
                key={category.slug}
                className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand bg-linen lg:grid-cols-12"
              >
                <div
                  className={`relative aspect-[16/10] lg:aspect-auto lg:col-span-5 overflow-hidden bg-charcoal ${
                    imageFirst ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <Image
                    src={dossier.heroImage}
                    alt={dossier.heroAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>

                <div
                  className={`flex flex-col justify-between p-4 sm:p-8 lg:col-span-7 ${
                    imageFirst ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge tone="ivory">{dossier.eyebrow}</Badge>
                      <span className="font-mono text-xs text-slate">
                        {primaryCount} core · {matchingTours.length} total matching
                      </span>
                    </div>

                    <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                      {category.name}
                    </h2>
                    <p className="mt-2.5 text-sm sm:text-base text-charcoal/85 leading-relaxed">
                      {dossier.editorialLead}
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-2 border-y border-sand py-3 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-mono uppercase tracking-[0.08em] text-slate">
                          Pacing:{" "}
                        </span>
                        <span className="font-medium text-charcoal">
                          {dossier.pacingNote}
                        </span>
                      </div>
                      <div>
                        <span className="font-mono uppercase tracking-[0.08em] text-slate">
                          Best for:{" "}
                        </span>
                        <span className="font-medium text-charcoal">
                          {dossier.idealFor}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                      {matchingTours.slice(0, 4).map((t) => (
                        <li key={t.id} className="shrink-0">
                          <Link
                            href={`/tours/${t.slug}`}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 whitespace-nowrap rounded-[2px] border border-sand bg-ivory px-3 py-2 sm:px-2.5 sm:py-1 text-xs font-medium text-charcoal transition-colors hover:border-terracotta hover:text-terracotta"
                          >
                            <span>{t.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-2">
                    <Link
                      href={`/experiences/${category.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>Open {category.shortName} Dossier</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                    <Link
                      href={`/tours?category=${category.slug}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>Filter in Catalogue</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                    {category.slug === "sahara-desert" && (
                      <Link
                        href="/sahara"
                        className={buttonVariants({
                          variant: "secondary",
                          size: "md",
                          className: "min-h-[44px] w-full sm:w-auto",
                        })}
                      >
                        <span>Sahara Route Comparison</span>
                      </Link>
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
