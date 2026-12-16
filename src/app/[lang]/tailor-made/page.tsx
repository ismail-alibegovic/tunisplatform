import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CircuitCard } from "@/components/journeys/CircuitCard";
import {
  TailorMadeForm,
  type CircuitStart,
} from "@/components/journeys/TailorMadeForm";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale } from "@/config/locales";
import { getCircuitPlan } from "@/lib/circuitPlan";
import { toCircuitSummary } from "@/lib/circuitView";
import { getAttractions } from "@/lib/data";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getLocalizedCircuits } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import {
  JourneyRegionSchema,
  type Attraction,
  type JourneyRegion,
} from "@/types/domain";

type Params = Promise<{ lang: string }>;

const REGION_PHOTOS: Record<JourneyRegion, string> = {
  tunis: "sidi-bou-said-rooftops",
  north: "dougga-capitol-front",
  "cap-bon": "hammamet-kasbah-medina",
  sahel: "el-jem-exterior",
  kairouan: "kairouan-mosque-courtyard",
  oases: "chebika-mountain-oasis",
  dunes: "douz-desert-dunes",
  ksour: "tataouine-ksar-ouled-soltane",
};

const DUNES = ["douz", "ksar-ghilane"];
const OASES = ["tozeur", "chebika", "tamerza", "mides", "ong-jemel", "chott-el-jerid"];

function toJourneyRegion({ id, region }: Attraction): JourneyRegion | null {
  if (region === "greater-tunis") return "tunis";
  if (region === "north-west") return "north";
  if (region === "sahara") {
    return DUNES.includes(id) ? "dunes" : OASES.includes(id) ? "oases" : "ksour";
  }
  return JourneyRegionSchema.safeParse(region).data ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const { tailor } = getJourneysCopy(isActiveLocale(lang) ? lang : "en");
  return {
    title: tailor.metaTitle,
    description: tailor.body,
    alternates: {
      canonical: `/${lang}/tailor-made`,
      languages: { en: "/en/tailor-made", pl: "/pl/tailor-made" },
    },
    robots: { index: false, follow: false },
  };
}

export default async function TailorMadePage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getJourneysCopy(lang).tailor;
  const [circuits, attractions, photo] = await Promise.all([
    getLocalizedCircuits(lang),
    getAttractions(),
    getPhotoLookup(lang),
  ]);

  const starts: CircuitStart[] = circuits.map((tour) => ({
    slug: tour.slug,
    title: tour.title,
    days: tour.durationDays,
    stops: [
      ...new Set(
        tour.checkpoints
          .filter(({ type }) => type === "attraction")
          .sort((a, b) => a.order - b.order)
          .map(({ title }) => title),
      ),
    ],
    experiences: getCircuitPlan(tour, lang).experiences.map(({ id, title }) => ({
      id,
      title,
    })),
    beachMax: getCircuitPlan(tour, lang).beachNights?.max ?? 0,
    regions: [
      ...new Set(
        tour.checkpoints.flatMap(({ attractionId }) => {
          const place = attractions.find(({ id }) => id === attractionId);
          return (place && toJourneyRegion(place)) ?? [];
        }),
      ),
    ],
  }));
  const regionPhotos = Object.fromEntries(
    Object.entries(REGION_PHOTOS).map(([region, id]) => [region, photo(id)]),
  ) as Record<JourneyRegion, ReturnType<typeof photo>>;
  const ready = [circuits.at(0)!, circuits.at(-1)!].map(toCircuitSummary);

  return (
    <>
      <header className="page-shell grid gap-x-14 gap-y-8 pb-12 pt-6 sm:pb-20 sm:pt-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <h1 className="type-display-page">
            <SplitTitle parts={copy.title} />
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
            {copy.body}
          </p>
          <a
            href="#request"
            className={buttonVariants({ size: "lg", className: "mt-7" })}
          >
            {copy.cta}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </a>
        </div>
        <div className="grid grid-cols-[1.35fr_1fr] gap-3 sm:gap-4">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-aqua max-sm:aspect-[5/6]">
            <Image
              src={photo("activity-camel-caravan").src}
              alt={photo("activity-camel-caravan").alt}
              fill
              priority
              sizes="(max-width: 1023px) 58vw, 30vw"
              className="object-cover"
            />
          </div>
          <div className="grid gap-3 sm:gap-4">
            {["sidi-bou-said-door", "dougga-theatre-view"].map((id) => (
              <div
                key={id}
                className="relative overflow-hidden rounded-[1.5rem] bg-petrol"
              >
                <Image
                  src={photo(id).src}
                  alt={photo(id).alt}
                  fill
                  sizes="(max-width: 1023px) 40vw, 21vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </header>

      <section className="bg-linen py-12 sm:py-20" data-testid="journey-choice">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.choiceTitle} />
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col items-start rounded-[1.75rem] bg-paper p-6 sm:p-8">
              <h3 className="text-2xl">{copy.hotelTitle}</h3>
              <p className="mb-6 mt-2 max-w-md leading-relaxed text-slate">
                {copy.hotelBody}
              </p>
              <LocaleLink
                href="/build-your-trip"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "mt-auto",
                })}
              >
                {copy.hotelCta}
              </LocaleLink>
            </div>
            <div className="on-dark flex flex-col items-start rounded-[1.75rem] bg-petrol p-6 text-ivory sm:p-8">
              <h3 className="text-2xl">{copy.journeyTitle}</h3>
              <p className="mb-6 mt-2 max-w-md leading-relaxed text-ivory/85">
                {copy.journeyBody}
              </p>
              <a
                href="#request"
                className={buttonVariants({ size: "lg", className: "mt-auto" })}
              >
                {copy.journeyCta}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="request" className="page-shell scroll-mt-16 py-12 sm:py-24">
        <h2 className="type-display-section mb-8">
          <SplitTitle parts={copy.formTitle} />
        </h2>
        <Suspense
          fallback={<div className="min-h-[40rem] rounded-[1.75rem] bg-linen" />}
        >
          <TailorMadeForm circuits={starts} regionPhotos={regionPhotos} />
        </Suspense>
      </section>

      <section className="page-shell pb-16 sm:pb-28">
        <h2 className="type-display-section mb-7">
          <SplitTitle parts={copy.readyTitle} />
        </h2>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {ready.map((circuit) => (
            <li key={circuit.slug} className="min-w-0">
              <CircuitCard circuit={circuit} locale={lang} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
