import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Car,
  Check,
  Clock,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { VipEnquiryForm } from "@/components/vip/VipEnquiryForm";
import { VipTourBrowser } from "@/components/vip/VipTourBrowser";
import { ACTIVE_LOCALES, isActiveLocale } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import {
  getLocalizedDestinations,
  getLocalizedEditorial,
  getLocalizedMediaMap,
  getLocalizedTours,
} from "@/lib/localizeData";

interface EditorialVipShape {
  badge?: string;
  pillars?: { title: string; description: string }[];
  comparison?: {
    title?: string;
    subtitle?: string;
    standardLabel?: string;
    vipLabel?: string;
    points?: { feature: string; standard: string; vip: string }[];
  };
  transferNote?: {
    title?: string;
    description?: string;
    pricingLabel?: string;
    ctaLabel?: string;
  };
}

export async function generateStaticParams() {
  return ACTIVE_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const activeLocale = isActiveLocale(lang) ? lang : "en";

  const title =
    activeLocale === "pl"
      ? "Wycieczki VIP i indywidualne trasy po Tunezji"
      : "VIP Experiences & Tailored Tunisia Excursions";
  const description =
    activeLocale === "pl"
      ? "Odkrywaj Tunezję dzięki bardziej kameralnym wycieczkom, elastycznym planom podróży i przygodom dopasowanym do Twoich oczekiwań."
      : "Discover Tunisia through more personal experiences, flexible itineraries and adventures tailored to your preferences.";

  return {
    title,
    description,
    alternates: {
      canonical: `/${activeLocale}/vip`,
      languages: {
        en: "/en/vip",
        pl: "/pl/vip",
      },
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function VipExperiencesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }

  const [tours, destinations, mediaMap, editorial] = await Promise.all([
    getLocalizedTours(lang),
    getLocalizedDestinations(lang),
    getLocalizedMediaMap(lang),
    getLocalizedEditorial(lang),
  ]);

  const messages = getMessages(lang);
  const hubs = getLocalizedDepartureHubs(lang);
  const vipTours = tours.filter((tour) => tour.tourTypes.includes("private"));
  const editorialVip = (editorial.vip ?? {}) as EditorialVipShape;

  // Exact required hero copy from brief
  const heroTitle =
    lang === "pl"
      ? "Twoja podróż. Na Twoich zasadach."
      : "Your journey. Your way.";
  const heroSubtitle =
    lang === "pl"
      ? "Odkrywaj Tunezję dzięki bardziej kameralnym wycieczkom, elastycznym planom podróży i przygodom dopasowanym do Twoich oczekiwań."
      : "Discover Tunisia through more personal experiences, flexible itineraries and adventures tailored to your preferences.";

  const eyebrow =
    lang === "pl"
      ? editorialVip.badge ?? messages.vip.eyebrow
      : messages.vip.eyebrow;

  const pillars =
    lang === "pl" && editorialVip.pillars && editorialVip.pillars.length > 0
      ? editorialVip.pillars.map((p) => ({ title: p.title, body: p.description }))
      : messages.vip.fleetPoints;

  const comparisonTitle =
    lang === "pl" && editorialVip.comparison?.title
      ? editorialVip.comparison.title
      : messages.vip.comparisonTitle;
  const comparisonSubtitle =
    lang === "pl" && editorialVip.comparison?.subtitle
      ? editorialVip.comparison.subtitle
      : messages.vip.comparisonSubtitle;
  const standardLabel =
    lang === "pl" && editorialVip.comparison?.standardLabel
      ? editorialVip.comparison.standardLabel
      : messages.vip.standardColumnTitle;
  const vipLabel =
    lang === "pl" && editorialVip.comparison?.vipLabel
      ? editorialVip.comparison.vipLabel
      : messages.vip.vipColumnTitle;
  const comparisonRows =
    lang === "pl" &&
    editorialVip.comparison?.points &&
    editorialVip.comparison.points.length > 0
      ? editorialVip.comparison.points
      : messages.vip.comparisonRows;

  const heroPrimaryMedia = mediaMap["monastir-marina"];
  const heroSecondaryMedia = mediaMap["hero-sidi-bou-said"];

  const pillarIcons = [Car, Clock, ShieldCheck] as const;

  return (
    <div className="bg-ivory text-charcoal">
      {/* 1. Editorial Mediterranean Hero */}
      <section className="border-b border-sand bg-ivory surface-paper-grain">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <Badge tone="mediterranean">{eyebrow}</Badge>
              <h1 className="font-serif type-display-hero font-medium text-charcoal">
                {heroTitle}
              </h1>
              <p className="max-w-2xl text-base sm:text-lg text-slate leading-relaxed">
                {heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#vip-excursions"
                  className={buttonVariants({ variant: "primary", size: "lg" })}
                >
                  <span>{messages.vip.heroCtaBrowse}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </a>
                <a
                  href="#vip-enquiry"
                  className={buttonVariants({
                    variant: "mediterranean",
                    size: "lg",
                  })}
                >
                  <span>{messages.vip.heroCtaEnquire}</span>
                </a>
                <LocaleLink
                  href="/build-your-trip?tab=transfer"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <span>{messages.terminology.vipTransfer}</span>
                </LocaleLink>
              </div>

              {/* Grounded hub coverage line */}
              <p className="pt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
                {destinations.map((d) => d.name).join(" · ")}
              </p>
            </div>

            {/* Dual Editorial Photography */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[4px] border border-sand bg-linen">
                <Image
                  src="/images/destinations/monastir-marina.webp"
                  alt={
                    heroPrimaryMedia?.alt ??
                    "Monastir Cap Marina"
                  }
                  fill
                  priority
                  sizes="(max-width: 1023px) 45vw, 240px"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[3/4] translate-y-4 overflow-hidden rounded-[4px] border border-sand bg-linen">
                <Image
                  src="/images/hero/hero-sidi-bou-said.webp"
                  alt={
                    heroSecondaryMedia?.alt ??
                    "Sidi Bou Saïd above the Gulf of Tunis"
                  }
                  fill
                  priority
                  sizes="(max-width: 1023px) 45vw, 240px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three Grounded Pillars */}
      <section className="border-b border-sand bg-linen/50 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              {messages.vip.fleetTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              {messages.vip.fleetSubtitle}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {pillars.map((pillar, idx) => {
              const Icon = pillarIcons[idx % pillarIcons.length];
              return (
                <div
                  key={pillar.title}
                  className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-mediterranean/25 bg-mediterranean/[0.07] text-mediterranean">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-medium text-charcoal">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate leading-relaxed">
                    {pillar.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Departure City Filter + VIP Excursions Grid */}
      <VipTourBrowser tours={vipTours} hubs={hubs} />

      {/* 4. Honest Comparison: Standard Experience vs VIP Experience */}
      <section className="border-b border-sand bg-linen/40 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
              {messages.terminology.standardOrVip}
            </p>
            <h2 className="mt-2 font-serif type-display-section font-medium text-charcoal">
              {comparisonTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              {comparisonSubtitle}
            </p>
          </div>

          {/* Mobile Stacked Cards (< md) */}
          <div className="mt-7 space-y-3 md:hidden">
            {comparisonRows.map((row) => (
              <div
                key={row.feature}
                className="rounded-[4px] border border-sand bg-ivory p-4 space-y-3"
              >
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
                  {row.feature}
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  <div className="rounded-[3px] border border-sand/80 bg-linen/50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-charcoal">
                      {standardLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate leading-relaxed">
                      {row.standard}
                    </p>
                  </div>
                  <div className="rounded-[3px] border border-mediterranean/30 bg-mediterranean/[0.05] p-3">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-mediterranean">
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{vipLabel}</span>
                    </p>
                    <p className="mt-1 text-xs text-charcoal leading-relaxed">
                      {row.vip}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Comparison Table (md+) */}
          <div className="mt-8 hidden md:block overflow-hidden rounded-[4px] border border-sand bg-ivory">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-sand bg-linen/70">
                  <th className="w-1/4 px-5 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate">
                    {messages.vip.featureColumnTitle}
                  </th>
                  <th className="w-[37.5%] px-5 py-4 font-serif text-lg font-medium text-charcoal">
                    {standardLabel}
                  </th>
                  <th className="w-[37.5%] border-l border-sand bg-mediterranean/[0.06] px-5 py-4 font-serif text-lg font-medium text-mediterranean">
                    {vipLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-5 py-4 font-semibold text-charcoal align-top">
                      {row.feature}
                    </td>
                    <td className="px-5 py-4 text-slate leading-relaxed align-top">
                      {row.standard}
                    </td>
                    <td className="border-l border-sand bg-mediterranean/[0.03] px-5 py-4 text-charcoal leading-relaxed align-top">
                      {row.vip}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. VIP Transfer & Flexible Itinerary Callout */}
      <section className="border-b border-sand bg-ivory py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[4px] border border-mediterranean/25 bg-mediterranean/[0.05] p-6 sm:p-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="mediterranean">
                  {messages.terminology.vipTransfer}
                </Badge>
                <Badge tone="ivory">
                  {editorialVip.transferNote?.pricingLabel ??
                    messages.terminology.priceOnRequest}
                </Badge>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                {lang === "pl" && editorialVip.transferNote?.title
                  ? editorialVip.transferNote.title
                  : messages.vip.transferTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate leading-relaxed">
                {lang === "pl" && editorialVip.transferNote?.description
                  ? editorialVip.transferNote.description
                  : messages.vip.transferSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <LocaleLink
                href="/build-your-trip?tab=transfer"
                className={buttonVariants({
                  variant: "mediterranean",
                  size: "md",
                })}
              >
                <Car className="h-4 w-4" strokeWidth={1.75} />
                <span>
                  {lang === "pl" && editorialVip.transferNote?.ctaLabel
                    ? editorialVip.transferNote.ctaLabel
                    : messages.terminology.vipTransfer}
                </span>
              </LocaleLink>
              <LocaleLink
                href="/build-your-trip"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                <Compass className="h-4 w-4" strokeWidth={1.75} />
                <span>{messages.nav.buildTrip}</span>
              </LocaleLink>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Interactive VIP Quote & Transfer Request Form */}
      <VipEnquiryForm vipTours={vipTours} hubs={hubs} />
    </div>
  );
}
