import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, Car, Clock3, Footprints, Ticket, Users, Utensils } from "lucide-react";
import { CircuitCard } from "@/components/journeys/CircuitCard";
import { ExcursionFinder } from "@/components/tours/ExcursionFinder";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { VipEnquiryForm } from "@/components/vip/VipEnquiryForm";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getPlacesCopy } from "@/lib/i18n/places";
import { toCircuitSummary } from "@/lib/circuitView";
import { inclusionsFor, toVipTours } from "@/lib/inclusions";
import { getLocalizedCatalogService, getLocalizedCircuits } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").vip;
  return {
    title: copy.metaTitle,
    description: copy.body,
    alternates: localeAlternates(lang, "/vip"),
    robots: { index: false, follow: false },
  };
}

const POINT_ICONS = [Utensils, Ticket, Users, Footprints, Clock3, Car];

export default async function VipPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).vip;
  const { bridge } = getJourneysCopy(lang);
  const [catalog, allCircuits, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getLocalizedCircuits(lang),
    getPhotoLookup(lang),
  ]);
  // The airport transfer has its own form below; every card here comes with lunch.
  const tours = toVipTours(catalog.getAllTours()).filter(
    ({ slug }) => inclusionsFor(slug, "vip").lunch === "included",
  );
  const circuits = toVipTours(allCircuits);
  const hero = photo("sidi-bou-said-door");

  return (
    <>
      <header className="on-dark overflow-hidden bg-petrol-deep text-ivory">
        <div className="page-shell grid gap-x-16 pt-8 sm:pt-12 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="pb-8 sm:pb-12">
            <h1 className="text-[clamp(3rem,8.6vw,8.4rem)] leading-[0.92] tracking-[-0.06em]">
              <SplitTitle parts={copy.title} />
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed sm:text-xl">
              {copy.body}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <a
                href="#vip-excursions"
                className={buttonVariants({ size: "lg" })}
              >
                {copy.ctaBrowse}
              </a>
              <a
                href="#vip-enquiry"
                className="inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
              >
                {copy.ctaAsk} <ArrowRight className="h-5 w-5" />
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-[1.5rem] relative mx-auto aspect-[4/5] w-[min(19rem,80%)] lg:aspect-[3/4] lg:w-full">
            <Image
              src={hero.src}
              alt={hero.alt}
              fill
              priority
              sizes="(max-width: 1023px) 19rem, 36vw"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      <section className="page-shell py-8 sm:py-10">
        <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.includesTitle} />
          </h2>
          <p className="max-w-md text-lg text-slate">{copy.includesBody}</p>
        </div>
        <article data-testid="vip-includes" className="on-dark mt-6 rounded-[1.75rem] bg-petrol-deep p-6 text-ivory sm:mt-8 sm:p-9">
          <p className="max-w-2xl text-lg leading-snug">{copy.vipLead}</p>
          <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.points.map(([label, text], i) => {
              const Icon = POINT_ICONS[i];
              return (
                <li key={label} data-testid="vip-point" className="flex gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta text-petrol-deep">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="min-w-0 leading-snug">
                    <strong className="block font-extrabold">{label}</strong>
                    {text}
                  </p>
                </li>
              );
            })}
          </ul>
          <a
            href="#vip-enquiry"
            className={buttonVariants({ size: "lg", className: "mt-8 max-sm:w-full" })}
          >
            {copy.ctaAsk} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </a>
        </article>
      </section>

      <section
        id="vip-excursions"
        className="page-shell scroll-mt-20 pb-11 sm:pb-16"
      >
        <h2 className="type-display-section">
          <SplitTitle parts={copy.listTitle} />
        </h2>
        <p className="mb-9 mt-4 max-w-xl text-lg text-slate">{copy.listBody}</p>
        <ExcursionFinder
          testId="vip"
          tours={tours}
          option={false}
          seasons
          vip
        />
      </section>

      {circuits.length > 0 && (
        <section id="vip-circuits" className="page-shell scroll-mt-20 pb-11 sm:pb-16">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.circuitsTitle} />
          </h2>
          <ul className="mt-6 grid gap-x-5 gap-y-9 sm:mt-9 sm:grid-cols-2 lg:grid-cols-3">
            {circuits.map((circuit) => (
              <li key={circuit.slug}>
                <CircuitCard circuit={toCircuitSummary(circuit)} locale={lang} vip />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="page-shell pb-9 sm:pb-16">
        <div className="on-dark relative isolate overflow-hidden rounded-[2rem] bg-petrol-deep text-ivory">
          <Image
            src={photo("tozeur-oasis-palms").src}
            alt=""
            fill
            sizes="(max-width: 1440px) 94vw, 80rem"
            className="-z-20 object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(4,42,48,0.9)_10%,rgba(4,42,48,0.35)_100%)]" />
          <div className="max-w-2xl px-6 py-8 sm:px-12 sm:py-12">
            <h2 className="type-display-section">
              <SplitTitle parts={bridge.vipTitle} />
            </h2>
            <p className="mt-4 text-lg leading-relaxed">{bridge.vipBody}</p>
            <LocaleLink
              href="/tailor-made?format=vip&vip=1#request"
              data-testid="vip-journey"
              className={buttonVariants({ size: "lg", className: "mt-6" })}
            >
              {bridge.vipCta} <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </LocaleLink>
          </div>
        </div>
      </section>

      <VipEnquiryForm vipTours={[...tours, ...circuits]} hubs={getLocalizedDepartureHubs(lang)} />

      <section className="page-shell py-8 sm:py-9">
        <div className="grid gap-6 rounded-[1.75rem] bg-linen p-7 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.transferTitle} />
          </h2>
          <div>
            <p className="text-lg leading-relaxed">{copy.transferBody}</p>
            <a
              href="#vip-enquiry"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
            >
              {copy.transferCta} <ArrowRight className="h-5 w-5" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
