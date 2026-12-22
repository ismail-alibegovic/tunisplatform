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
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.62)_0%,rgba(4,42,48,0.82)_100%)]" />
        <div className="page-shell flex flex-col justify-end gap-x-12 gap-y-4 py-6 sm:py-9 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[clamp(1.9rem,4.4vw,3.9rem)] leading-[0.96] tracking-[-0.05em]">
              <SplitTitle parts={copy.circuits.title} />
            </h1>
            <p className="mt-2 max-w-xl font-medium leading-snug sm:mt-3 sm:text-lg">
              {copy.circuits.body}
            </p>
          </div>
          <LocaleLink
            href="/tailor-made"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {copy.circuits.ctaTailor}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LocaleLink>
        </div>
      </header>

      <section id="routes" className="scroll-mt-16 bg-ivory pb-10 pt-4 sm:pb-11 sm:pt-7">
        <div className="page-shell">
          <h2 className="sr-only">{copy.circuits.listTitle.join(" ")}</h2>
          <CircuitsBrowser circuits={routes} />
          <p
            data-testid="circuits-notice"
            className="mt-6 max-w-3xl text-[13px] leading-snug text-slate"
          >
            {copy.circuits.notice}
          </p>
        </div>
      </section>

      <section className="bg-linen py-9 sm:py-10">
        <div className="page-shell">
          <h2 className="type-display-section !text-[clamp(1.7rem,3vw,2.6rem)]">
            <SplitTitle parts={copy.circuits.stepsTitle} />
          </h2>
          <ol className="mt-5 grid gap-x-8 border-t border-ink/15 sm:grid-cols-2 lg:grid-cols-4">
            {copy.circuits.steps.map(([title, body], i) => (
              <li
                key={title}
                className="flex gap-4 border-b border-ink/10 py-3 lg:block lg:border-0 lg:py-4"
              >
                <span
                  aria-hidden="true"
                  className="text-[1.9rem] font-extrabold leading-none tracking-[-0.06em] text-accent max-lg:w-7 lg:text-[2.4rem]"
                >
                  {i + 1}
                </span>
                <div className="lg:mt-2">
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-0.5 text-[15px] leading-snug text-slate">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <LocaleLink
            href="/tailor-made"
            className={buttonVariants({
              variant: "petrol",
              size: "lg",
              className: "mt-6",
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
