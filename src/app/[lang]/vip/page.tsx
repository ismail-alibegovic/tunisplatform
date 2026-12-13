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
import { EditorialReveal } from "@/components/motion";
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

  const isPl = lang === "pl";
  const messages = getMessages(lang);
  const hubs = getLocalizedDepartureHubs(lang);
  const vipTours = tours.filter((tour) => tour.tourTypes.includes("private"));
  const editorialVip = (editorial.vip ?? {}) as EditorialVipShape;

  const heroTitleLead = isPl ? "Twoja podróż." : "Your journey.";
  const heroTitleAccent = isPl ? "Na Twoich zasadach." : "Your way.";
  const heroSubtitle = isPl
    ? "Odkrywaj Tunezję dzięki bardziej kameralnym wycieczkom, elastycznym planom podróży i przygodom dopasowanym do Twoich oczekiwań."
    : "Discover Tunisia through more personal experiences, flexible itineraries and adventures tailored to your preferences.";

  const eyebrow = isPl
    ? editorialVip.badge ?? messages.vip.eyebrow
    : messages.vip.eyebrow;

  const pillars =
    isPl && editorialVip.pillars && editorialVip.pillars.length > 0
      ? editorialVip.pillars.map((p) => ({
          title: p.title,
          body: p.description,
        }))
      : messages.vip.fleetPoints;

  const comparisonTitle =
    isPl && editorialVip.comparison?.title
      ? editorialVip.comparison.title
      : messages.vip.comparisonTitle;
  const comparisonSubtitle =
    isPl && editorialVip.comparison?.subtitle
      ? editorialVip.comparison.subtitle
      : messages.vip.comparisonSubtitle;
  const standardLabel =
    isPl && editorialVip.comparison?.standardLabel
      ? editorialVip.comparison.standardLabel
      : messages.vip.standardColumnTitle;
  const vipLabel =
    isPl && editorialVip.comparison?.vipLabel
      ? editorialVip.comparison.vipLabel
      : messages.vip.vipColumnTitle;
  const comparisonRows =
    isPl &&
    editorialVip.comparison?.points &&
    editorialVip.comparison.points.length > 0
      ? editorialVip.comparison.points
      : messages.vip.comparisonRows;

  const heroPrimaryMedia = mediaMap["monastir-marina"];
  const heroSecondaryMedia = mediaMap["hero-sidi-bou-said"];

  const pillarIcons = [Car, Clock, ShieldCheck] as const;

  return (
    <div className="bg-ivory text-ink">
      {/* 1. Dramatic Deep Petrol Editorial Hero */}
      <section className="relative overflow-hidden border-b border-aqua/20 bg-petrol text-ivory surface-paper-grain">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-22">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-[2px] border border-aqua/35 bg-petrol-deep/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                  {eyebrow}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ivory/65">
                  {messages.country.tunisia} · {vipTours.length}{" "}
                  {isPl ? "tras" : "routes"}
                </span>
              </div>

              <h1 className="type-display-hero text-ivory">
                {heroTitleLead}{" "}
                <em className="italic text-aqua">{heroTitleAccent}</em>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-ivory/82 leading-relaxed">
                {heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#vip-excursions"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>{messages.vip.heroCtaBrowse}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                </a>
                <a
                  href="#vip-enquiry"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className:
                      "w-full sm:w-auto border-aqua/40 text-ivory hover:bg-petrol-deep hover:border-aqua hover:text-ivory",
                  })}
                >
                  <span>{messages.vip.heroCtaEnquire}</span>
                </a>
                <LocaleLink
                  href="/build-your-trip?tab=transfer"
                  className="inline-flex min-h-11 items-center gap-1.5 border-b border-aqua/40 px-1 py-2 text-sm font-medium text-aqua transition-colors hover:border-ivory hover:text-ivory"
                >
                  <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{messages.terminology.vipTransfer}</span>
                </LocaleLink>
              </div>

              {/* Grounded 6-hub departure bar */}
              <div className="border-t border-aqua/20 pt-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua/85">
                  {isPl
                    ? "Dostępne miasta wyjazdu"
                    : "Active Departure Hubs"}
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ivory/80 leading-relaxed">
                  {destinations.map((d) => d.name).join("  ·  ")}
                </p>
              </div>
            </div>

            {/* Asymmetric Borderless Dual-Frame Editorial Photography */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4 sm:gap-5 items-start">
              <figure className="space-y-2">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-petrol-deep">
                  <Image
                    src="/images/destinations/monastir-marina.webp"
                    alt={heroPrimaryMedia?.alt ?? "Monastir Cap Marina"}
                    fill
                    priority
                    sizes="(max-width: 1023px) 45vw, 240px"
                    className="object-cover"
                  />
                </div>
                <figcaption className="font-mono text-[10px] uppercase tracking-[0.12em] text-ivory/65">
                  35.77°N · Monastir
                </figcaption>
              </figure>
              <figure className="space-y-2 translate-y-5 sm:translate-y-7">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-petrol-deep">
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
                <figcaption className="font-mono text-[10px] uppercase tracking-[0.12em] text-ivory/65">
                  36.87°N · Sidi Bou Saïd
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural Three Grounded Pillars (No SaaS Cards) */}
      <section className="border-b border-sand bg-ivory py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-4 space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                  {messages.terminology.vipExperience}
                </p>
                <h2 className="type-display-section text-ink">
                  {messages.vip.fleetTitle}
                </h2>
                <p className="text-sm sm:text-base text-slate leading-relaxed">
                  {messages.vip.fleetSubtitle}
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-sand border-y border-sand">
                {pillars.map((pillar, idx) => {
                  const Icon = pillarIcons[idx % pillarIcons.length];
                  return (
                    <div
                      key={pillar.title}
                      className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:items-start sm:gap-6"
                    >
                      <div className="sm:col-span-3 flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold tracking-[0.12em] text-terracotta">
                          0{idx + 1}
                        </span>
                        <Icon
                          className="h-4 w-4 text-petrol shrink-0"
                          strokeWidth={1.75}
                        />
                      </div>
                      <div className="sm:col-span-9 space-y-1.5">
                        <h3 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                          {pillar.title}
                        </h3>
                        <p className="text-sm text-slate leading-relaxed">
                          {pillar.body}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 3. Departure City Filter + VIP Excursions Catalogue */}
      <VipTourBrowser tours={vipTours} hubs={hubs} />

      {/* 4. Honest Comparison: Standard Experience vs VIP Experience */}
      <section className="border-b border-sand bg-ivory py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {messages.terminology.standardOrVip}
              </p>
              <h2 className="mt-2 type-display-section text-ink">
                {comparisonTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate leading-relaxed">
                {comparisonSubtitle}
              </p>
            </div>
          </EditorialReveal>

          {/* Mobile Stacked Editorial Blocks (< md) */}
          <div className="mt-8 space-y-4 md:hidden">
            {comparisonRows.map((row) => (
              <div
                key={row.feature}
                className="overflow-hidden rounded-[2px] border border-sand bg-linen/45"
              >
                <div className="border-b border-sand px-4 py-2.5">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate">
                    {row.feature}
                  </h3>
                </div>
                <div className="p-4 space-y-2.5">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                      {standardLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate leading-relaxed">
                      {row.standard}
                    </p>
                  </div>
                  <div className="rounded-[2px] bg-petrol p-3.5 text-ivory">
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-aqua">
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{vipLabel}</span>
                    </p>
                    <p className="mt-1 text-xs text-ivory/90 leading-relaxed">
                      {row.vip}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Comparison Spread (md+) with Deep Petrol VIP column */}
          <div className="mt-10 hidden md:block overflow-hidden rounded-[2px] border border-sand bg-ivory">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-sand">
                  <th className="w-1/4 bg-linen/55 px-6 py-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate">
                    {messages.vip.featureColumnTitle}
                  </th>
                  <th className="w-[37.5%] bg-ivory px-6 py-5 font-serif text-xl font-normal text-ink">
                    {standardLabel}
                  </th>
                  <th className="w-[37.5%] bg-petrol px-6 py-5 font-serif text-xl font-normal text-ivory">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-aqua mb-0.5">
                      {messages.terminology.vipOption}
                    </span>
                    {vipLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.feature}>
                    <td className="bg-linen/30 px-6 py-5 font-semibold text-ink align-top">
                      {row.feature}
                    </td>
                    <td className="px-6 py-5 text-slate leading-relaxed align-top">
                      {row.standard}
                    </td>
                    <td className="border-t border-aqua/20 bg-petrol px-6 py-5 text-ivory/90 leading-relaxed align-top">
                      {row.vip}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. VIP Transfer Highlight (Deep Petrol Architectural Band) */}
      <section className="border-b border-aqua/20 bg-petrol-deep text-ivory py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="aqua" className="bg-aqua/15 text-aqua border-aqua/35">
                  {messages.terminology.vipTransfer}
                </Badge>
                <Badge
                  tone="petrol"
                  className="bg-petrol text-ivory/90 border-aqua/25"
                >
                  {editorialVip.transferNote?.pricingLabel ??
                    messages.terminology.priceOnRequest}
                </Badge>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl font-normal text-ivory">
                {isPl && editorialVip.transferNote?.title
                  ? editorialVip.transferNote.title
                  : messages.vip.transferTitle}
              </h2>
              <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
                {isPl && editorialVip.transferNote?.description
                  ? editorialVip.transferNote.description
                  : messages.vip.transferSubtitle}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                MIR (Monastir) · NBE (Enfidha) · TUN (Tunis-Carthage)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <LocaleLink
                href="/build-your-trip?tab=transfer"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>
                  {isPl && editorialVip.transferNote?.ctaLabel
                    ? editorialVip.transferNote.ctaLabel
                    : messages.terminology.vipTransfer}
                </span>
              </LocaleLink>
              <LocaleLink
                href="/build-your-trip"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "w-full sm:w-auto border-aqua/40 text-ivory hover:bg-petrol hover:border-aqua hover:text-ivory",
                })}
              >
                <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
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
