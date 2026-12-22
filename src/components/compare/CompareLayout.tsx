"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";

export interface CompareItem {
  slug: string;
  title: string;
  href: string;
  cover: { src: string };
}

export interface CompareRow {
  key: string;
  label: string;
  /** Long values are stacked on a phone and folded away by default. */
  long?: boolean;
  value: (index: number) => ReactNode;
}

/**
 * Photos and names on top, one fact per row below, the way to book at the
 * foot. Excursions and circuits share it, each with its own rows.
 */
export function CompareLayout({
  items,
  rows,
  marks,
  toolbar,
  notes,
  removeLabel,
  viewLabel,
  extra,
  onRemove,
}: {
  items: CompareItem[];
  rows: CompareRow[];
  /** Per row key, the single column that stands out and why. */
  marks: Record<string, [string | null, string][]>;
  toolbar: ReactNode;
  notes: ReactNode;
  removeLabel: string;
  viewLabel: string;
  /** A second way on from a column, under its main button. */
  extra?: (item: CompareItem) => ReactNode;
  onRemove: (slug: string) => void;
}) {
  const { messages } = useLocale();
  const grid = cn(
    "grid gap-x-3 sm:gap-x-6",
    items.length === 1 && "grid-cols-1",
    items.length === 2 && "grid-cols-2",
    items.length === 3 && "grid-cols-3",
  );
  const stacked = cn(
    "grid grid-cols-1 gap-x-6 gap-y-4",
    items.length === 2 && "md:grid-cols-2",
    items.length === 3 && "md:grid-cols-3",
  );

  const cell = (row: CompareRow, item: CompareItem, index: number) => (
    <li
      key={item.slug}
      className={cn(
        "min-w-0 break-words text-[15px] font-medium leading-snug",
        row.long && "max-md:border-t max-md:border-ink/10 max-md:pt-4 max-md:first:border-0 max-md:first:pt-0",
      )}
    >
      <span
        className={cn(
          "mb-1 block font-extrabold",
          row.long ? "md:sr-only" : "sr-only",
        )}
      >
        {item.title}
      </span>
      {row.value(index)}
      {(marks[row.key] ?? [])
        .filter(([slug]) => slug === item.slug)
        .map(([, label]) => (
          <span
            key={label}
            data-testid={`compare-mark-${row.key}`}
            className="mt-1.5 block w-fit rounded-full bg-aqua/60 px-2.5 py-1 text-xs font-bold leading-none text-petrol-deep"
          >
            {label}
          </span>
        ))}
    </li>
  );

  return (
    <div className="page-shell pb-11 sm:pb-16" data-testid="compare-view">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 sm:mb-8">
        {toolbar}
      </div>

      {/* The photos scroll away, the names and the way out stay in view. */}
      <ul className={grid}>
        {items.map((item) => (
          <li
            key={item.slug}
            data-testid={`compare-column-${item.slug}`}
            className="relative min-w-0"
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-linen sm:aspect-[4/3] sm:rounded-[1.75rem]">
              <Image
                src={item.cover.src}
                alt=""
                fill
                priority
                sizes="(max-width: 1023px) 45vw, 26rem"
                className="object-cover"
              />
            </div>
            <button
              type="button"
              data-testid={`compare-remove-${item.slug}`}
              aria-label={fill(removeLabel, { title: item.title })}
              title={messages.common.remove}
              onClick={() => onRemove(item.slug)}
              className="absolute right-1.5 top-1.5 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-paper transition-colors hover:bg-linen sm:right-3 sm:top-3"
            >
              <X className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-20 -mx-2 bg-ivory px-2 py-3 sm:top-16 lg:top-[4.75rem]">
        <ul className={grid}>
          {items.map((item) => (
            <li key={item.slug} className="min-w-0">
              <h2 className="text-sm leading-tight [overflow-wrap:anywhere] max-sm:line-clamp-3 sm:text-xl lg:text-2xl">
                <LocaleLink href={item.href} className="hover:text-accent">
                  {item.title}
                </LocaleLink>
              </h2>
            </li>
          ))}
        </ul>
      </div>

      {rows
        .filter((row) => !row.long)
        .map((row) => (
          <section
            key={row.key}
            data-testid={`compare-row-${row.key}`}
            className="border-t border-ink/15 py-4"
          >
            <h3 className="text-[13px] font-medium text-slate">{row.label}</h3>
            <ul className={cn(grid, "mt-1.5")}>
              {items.map((item, i) => cell(row, item, i))}
            </ul>
          </section>
        ))}

      {rows
        .filter((row) => row.long)
        .map((row, i) => (
          <details
            key={row.key}
            open={i === 0}
            data-testid={`compare-row-${row.key}`}
            className="group border-t border-ink/15 last-of-type:border-b"
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold tracking-[-0.02em] transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
              {row.label}
              <ChevronDown
                className="h-4 w-4 text-slate transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className={cn(stacked, "pb-6 pt-1")}>
              {items.map((item, index) => cell(row, item, index))}
            </ul>
          </details>
        ))}

      {notes}

      <ul className={cn(stacked, "mt-8 gap-y-2.5")}>
        {items.map((item) => (
          <li key={item.slug} className="flex flex-col gap-1">
            <LocaleLink
              href={item.href}
              className={buttonVariants({
                className:
                  "h-full min-h-14 w-full min-w-0 justify-between whitespace-normal py-2.5 pl-5 text-left",
              })}
            >
              <span>
                <span className="block text-[13px] font-medium">{viewLabel}</span>
                <span className="block text-sm leading-tight">{item.title}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </LocaleLink>
            {extra?.(item)}
          </li>
        ))}
      </ul>
    </div>
  );
}
