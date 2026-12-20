import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CircuitsBrowser } from "@/components/journeys/CircuitsBrowser";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { isIslandTour } from "@/lib/hubRegion";
import { toCircuitSummary } from "@/lib/circuitView";
import { formatDaysCount, formatPriceEur } from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const { circuits } = getJourneysCopy(isActiveLocale(lang) ? lang : "en");
  return {
    title: circuits.metaTitle,
    description: circuits.body,
    alternates: localeAlternates(lang, "/circuits"),
    robots: { index: false, follow: false },
  };
}

export default async function CircuitsPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getJourneysCopy(lang);
  const [circuits, tours, photo] = await Promise.all([
    getLocalizedCircuits(lang),
    getLocalizedTours(lang),
    getPhotoLookup(lang),
  ]);
  // The two-day Sahara routes stay excursions; here they are only listed. The
  // island's two-day trips belong to Djerba and are never listed with them.
  const routes = [
    ...tours.filter((t) => t.durationDays === 2 && !isIslandTour(t)),
    ...circuits,
  ].map(
    toCircuitSummary,
  );
  // The header features the longest route the operator has already seen,
  // not one that is still only a proposal.
  const grand = routes.filter((r) => !r.proposed).at(-1) ?? routes.at(-1)!;

  return (
    <>
      <header className="on-dark relative isolate overflow-hidden bg-petrol-deep text-ivory">
        <Image
          src={photo("chenini-village").src}
          alt=""
          fill
          priority
          // A finely detailed photo under a dark veil: phones do well with less.
          sizes="(max-width: 640px) 60vw, 100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.45)_0%,rgba(4,42,48,0.12)_38%,rgba(4,42,48,0.86)_92%)]" />
        <div className="page-shell flex min-h-[34rem] flex-col justify-end gap-x-12 gap-y-8 pb-8 pt-24 sm:min-h-[min(44rem,84vh)] sm:pb-14 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[clamp(3rem,8vw,7.6rem)] leading-[0.92] tracking-[-0.06em]">
              <SplitTitle parts={copy.circuits.title} />
            </h1>
            <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed">
              {copy.circuits.body}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
              <a href="#routes" className={buttonVariants({ size: "lg" })}>
                {copy.circuits.ctaBrowse}
              </a>
              <LocaleLink
                href="/tailor-made"
                className="inline-flex min-h-11 items-center gap-2 font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
              >
                {copy.circuits.ctaTailor}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LocaleLink>
            </div>
          </div>
          <LocaleLink
            href={grand.path}
            className="group hidden w-72 shrink-0 rounded-[1.5rem] bg-ivory p-3 text-ink lg:block"
          >
            <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-aqua">
              <Image
                src={grand.photo.src}
                alt=""
                fill
                sizes="18rem"
                className="object-cover"
              />
            </span>
            <span className="block p-2 pt-3">
              <span className="block text-lg font-extrabold leading-tight tracking-[-0.03em] group-hover:text-accent">
                {grand.title}
              </span>
              <span className="mt-1 flex items-baseline justify-between gap-3 text-sm text-slate">
                {formatDaysCount(grand.days, lang)}
                {grand.standard !== null && (
                  <span>
                    {copy.circuits.from}{" "}
                    <strong className="text-lg text-ink">
                      {formatPriceEur(grand.standard, lang)}
                    </strong>
                  </span>
                )}
              </span>
            </span>
          </LocaleLink>
        </div>
      </header>

      <section id="routes" className="scroll-mt-16 bg-ivory py-14 sm:py-24">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.circuits.listTitle} />
          </h2>
          <p
            data-testid="circuits-notice"
            className="mb-8 mt-4 max-w-2xl text-[15px] leading-relaxed text-slate"
          >
            {copy.circuits.notice}
          </p>
          <div className="rounded-[2rem] sm:bg-linen/50 sm:p-5 lg:p-6">
            <CircuitsBrowser circuits={routes} />
          </div>
        </div>
      </section>

      <section className="bg-linen py-14 sm:py-24">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.circuits.stepsTitle} />
          </h2>
          <ol className="mt-8 grid gap-x-8 border-t border-ink/15 sm:grid-cols-2 lg:grid-cols-4">
            {copy.circuits.steps.map(([title, body], i) => (
              <li
                key={title}
                className="flex gap-4 border-b border-ink/10 py-5 lg:block lg:border-0"
              >
                <span
                  aria-hidden="true"
                  className="text-[2.6rem] font-extrabold leading-none tracking-[-0.06em] text-accent max-lg:w-9 lg:text-[3.6rem]"
                >
                  {i + 1}
                </span>
                <div className="lg:mt-3">
                  <h3 className="text-xl">{title}</h3>
                  <p className="mt-1 leading-relaxed text-slate">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <LocaleLink
            href="/tailor-made"
            className={buttonVariants({
              variant: "petrol",
              size: "lg",
              className: "mt-8",
            })}
          >
            {copy.circuits.ctaTailor}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </LocaleLink>
        </div>
      </section>
    </>
  );
}
