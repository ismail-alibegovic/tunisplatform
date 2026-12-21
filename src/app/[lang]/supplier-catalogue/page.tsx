import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";
import { getSupplierCards, supplierCatalogueCopy } from "@/lib/supplierCatalogue";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isActiveLocale(lang)) return {};
  return {
    title: supplierCatalogueCopy[lang][0],
    alternates: localeAlternates(lang, "/supplier-catalogue"),
    robots: { index: false, follow: false },
  };
}

export default async function SupplierCataloguePage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();

  const [title, , intro, request, viewTour, original, back, details, departure, duration, category] = supplierCatalogueCopy[lang];
  const [tours, circuits] = await Promise.all([getLocalizedTours(lang), getLocalizedCircuits(lang)]);
  const hrefs = new Map([
    ...tours.map((tour) => [tour.slug, `/tours/${tour.slug}`] as const),
    ...circuits.map((tour) => [tour.slug, `/circuits/${tour.slug}`] as const),
  ]);
  const cards = getSupplierCards();
  const linkStyle = "inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-bold underline decoration-terracotta underline-offset-4 hover:bg-linen focus-visible:outline-2";

  return (
    <div className="page-shell min-w-0 pb-20 pt-7 sm:pt-12">
      <LocaleLink href="/destinations/djerba" className={linkStyle}>{back}</LocaleLink>
      <header className="mb-9 mt-5 max-w-3xl border-b border-ink/15 pb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-slate">Tours Sans Soucis · GetYourGuide</p>
        <h1 className="type-display-page mt-3">{title} <span data-testid="supplier-count" className="text-slate tabular-nums">{cards.length}</span></h1>
        <p className="mt-4 text-lg leading-relaxed text-slate">{intro}</p>
      </header>
      <ol data-testid="supplier-catalogue" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card, index) => {
          const href = card.slug ? hrefs.get(card.slug) : undefined;
          return (
            <li key={card.cardId} id={card.cardId} data-testid="supplier-card" data-source-id={card.id} data-card-id={card.cardId} data-linked={Boolean(href)} className="min-w-0 rounded-xl border border-ink/15 bg-white p-5">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3">
                <span className="text-xs font-bold tracking-wider text-slate">{String(index + 1).padStart(2, "0")} / {cards.length}</span>
                {!href && <span data-testid="supplier-on-request" className="rounded-full bg-linen px-3 py-1 text-sm font-bold">{request}</span>}
              </div>
              <h2 lang="en" className="mt-3 break-words text-xl font-bold leading-snug">{card.title}</h2>
              <dl className="mt-3 grid gap-1 text-sm text-slate">
                <div><dt className="inline font-bold">{departure}: </dt><dd className="inline">{card.departsFrom.join(", ")}</dd></div>
                <div><dt className="inline font-bold">{duration}: </dt><dd className="inline" lang="en">{card.duration}</dd></div>
                <div><dt className="inline font-bold">{category}: </dt><dd className="inline" lang="en">{card.type}</dd></div>
              </dl>
              <details className="mt-3 border-t border-ink/10 pt-1">
                <summary className="cursor-pointer py-2 font-bold">{details}</summary>
                {card.stops.length > 0 && <p lang="en" className="mb-2 text-sm text-slate">{card.stops.join(" · ")}</p>}
                <a href={card.url} className={linkStyle} data-testid="supplier-source">{original}<ArrowUpRight size={15} aria-hidden="true" /></a>
              </details>
              {href && <LocaleLink href={href} data-testid="supplier-tour" className={linkStyle}>{viewTour}</LocaleLink>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
