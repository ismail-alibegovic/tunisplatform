"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { formatToursCount } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { ExperienceCategorySlug } from "@/types/domain";

export interface ExperienceCategoryIndexItem {
  slug: ExperienceCategorySlug;
  name: string;
  shortName: string;
  description: string;
  eyebrow: string;
  heroImage: string;
  heroAlt: string;
  count: number;
}

export interface ExperienceCategoriesIndexProps {
  items: ExperienceCategoryIndexItem[];
  locale: ActiveLocale;
  exploreLabel: string;
}

export function ExperienceCategoriesIndex({
  items,
  locale,
  exploreLabel,
}: ExperienceCategoriesIndexProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const isPl = locale === "pl";
  const activeItem = items[activeIndex] ?? items[0];

  if (!activeItem) return null;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* 01-05 Numbered Editorial Index */}
      <ol className="divide-y divide-sand border-y border-sand lg:col-span-7">
        {items.map((item, idx) => {
          const isActive = idx === activeIndex;
          const numberLabel = String(idx + 1).padStart(2, "0");

          return (
            <li
              key={item.slug}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              className={cn(
                "group transition-colors",
                isActive ? "bg-ivory/75" : "hover:bg-ivory/40",
              )}
            >
              <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-3">
                <div className="flex items-start gap-4 min-w-0">
                  <span
                    className={cn(
                      "mt-1 font-mono text-xs font-medium tracking-[0.14em] transition-colors",
                      isActive ? "text-terracotta" : "text-slate",
                    )}
                  >
                    {numberLabel}
                  </span>

                  {/* Mobile inline thumbnail */}
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[2px] bg-petrol-deep lg:hidden">
                    <Image
                      src={item.heroImage}
                      alt={item.heroAlt}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <LocaleLink
                        href={`/experiences/${item.slug}`}
                        className="font-serif text-2xl sm:text-3xl font-normal text-ink transition-colors group-hover:text-terracotta"
                      >
                        {item.name}
                      </LocaleLink>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-petrol">
                        {formatToursCount(item.count, locale)}
                      </span>
                    </div>
                    <p className="mt-1 max-w-xl text-xs sm:text-sm text-slate leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 pl-8 sm:pl-0">
                  <LocaleLink
                    href={`/experiences/${item.slug}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-xs font-semibold text-petrol hover:text-terracotta"
                  >
                    <span>{exploreLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                  <LocaleLink
                    href={`/tours?category=${item.slug}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-slate hover:text-ink"
                  >
                    <span>{isPl ? "Filtruj" : "Filter"}</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Desktop Hover Photo Preview Frame */}
      <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
        <LocaleLink
          href={`/experiences/${activeItem.slug}`}
          className="group block overflow-hidden rounded-[4px] border border-sand bg-ivory"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-petrol-deep">
            <Image
              key={activeItem.slug}
              src={activeItem.heroImage}
              alt={activeItem.heroAlt}
              fill
              sizes="40vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-petrol-deep/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3 text-ivory">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                  {activeItem.eyebrow}
                </p>
                <p className="mt-1 font-serif text-2xl font-normal">
                  {activeItem.name}
                </p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta text-ivory transition-transform group-hover:scale-105">
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
            <span>{formatToursCount(activeItem.count, locale)}</span>
            <span className="text-petrol group-hover:text-terracotta">
              {isPl ? "Otwórz kategorię →" : "Open Category →"}
            </span>
          </div>
        </LocaleLink>
      </div>
    </div>
  );
}
