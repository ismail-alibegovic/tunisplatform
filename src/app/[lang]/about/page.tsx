import type { Metadata } from "next";
import Image from "next/image";
import {
  Anchor,
  Compass,
  Info,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { EditorialReveal } from "@/components/motion";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig, getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import { getLocalizedEditorial, getLocalizedMediaMap } from "@/lib/localizeData";

interface EditorialAboutData {
  badge?: string;
  regionBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  previewNotice?: string;
  demoDisclaimer?: string;
  storySection?: {
    eyebrow?: string;
    title?: string;
    paragraphs?: string[];
  };
  howItWorksSection?: {
    eyebrow?: string;
    title?: string;
    principles?: { title: string; body: string }[];
  };
  citiesSection?: {
    eyebrow?: string;
    title?: string;
    ctaLabel?: string;
    primaryBadge?: string;
  };
  ctaSection?: {
    eyebrow?: string;
    title?: string;
    primaryLabel?: string;
    secondaryLabel?: string;
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.about.title,
    description: messages.about.subtitle,
    robots: { index: false, follow: false },
  };
}

const EN_PRINCIPLES = [
  {
    icon: MapPin,
    title: "Six Clear Departure Cities",
    body: "Every excursion lists its exact supported departure cities and local hotel pickup areas across Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui — so you always see realistic pickup windows for where you are staying.",
  },
  {
    icon: Compass,
    title: "Focused 1-Day & 2-Day Journeys",
    body: "Designed around coastal holidays in Tunisia: half-day and full-day cultural, marine, countryside, and outdoor excursions alongside 2-day / 1-night Sahara routes that fit naturally into a week by the sea.",
  },
  {
    icon: ShieldCheck,
    title: "Clear Pricing & Seasonal Guidance",
    body: "Per-person shared departures, flat-rate VIP vehicle or boat charters, and on-request experiences are clearly distinguished, alongside seasonal availability guidance for summer sea trips and cooler off-season cultural or desert travel.",
  },
  {
    icon: Users,
    title: "Local Tunisian Guides & Skippers",
    body: "Itineraries are structured around local Tunisian heritage guides, licensed drivers, and marina crews departing from Monastir Cap Marina, Port El Kantaoui, and neighbouring coastal towns.",
  },
];

const PRINCIPLE_ICONS = [MapPin, Compass, ShieldCheck, Users];

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);

  const [editorial, localizedMedia] = await Promise.all([
    getLocalizedEditorial(locale),
    getLocalizedMediaMap(locale),
  ]);

  const aboutEd = (editorial.about ?? {}) as EditorialAboutData;
  const hubs = getLocalizedDepartureHubs(locale);
  const heroAlt =
    localizedMedia["hero-monastir-ribat"]?.alt ??
    (isPl
      ? "Ribat w Monastirze i nadmorska promenada w Tunezji"
      : "Monastir Ribat and Mediterranean seafront in Tunisia");

  const principles =
    isPl && aboutEd.howItWorksSection?.principles?.length
      ? aboutEd.howItWorksSection.principles.map((p, idx) => ({
          ...p,
          icon: PRINCIPLE_ICONS[idx % PRINCIPLE_ICONS.length],
        }))
      : EN_PRINCIPLES;

  return (
    <div className="bg-ivory">
      {/* Deep Petrol Editorial Hero */}
      <section className="border-b border-petrol-deep bg-petrol text-ivory py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone="aqua"
                  className="bg-petrol-deep/70 text-aqua border-aqua/35"
                >
                  {aboutEd.badge ?? `About ${brandConfig.name}`}
                </Badge>
                <Badge
                  tone="aqua"
                  className="bg-ivory/10 text-ivory border-aqua/25"
                >
                  {aboutEd.regionBadge ?? "Monastir & Sahel Roots"}
                </Badge>
              </div>
              <h1 className="font-serif text-[clamp(2rem,5.5vw,3.4rem)] leading-[1.06] text-ivory">
                {aboutEd.heroTitle ??
                  "Grounded in the Tunisian Sahel. Built for Clear Discovery."}
              </h1>
              <p className="max-w-[60ch] text-base sm:text-lg text-ivory/80 leading-[1.65]">
                {aboutEd.heroSubtitle ?? (
                  <>
                    {brandConfig.name} brings together cultural day trips,
                    coastal sailings, family outings, and 2-day Sahara crossings
                    across Tunisia — anchored in{" "}
                    <strong className="font-semibold text-ivory">
                      Monastir
                    </strong>{" "}
                    and five companion coastal and capital departure cities.
                  </>
                )}
              </p>

              {/* Concise Preview Notice */}
              <div className="rounded-[3px] border border-aqua/25 bg-petrol-deep/70 p-4 text-sm sm:text-xs text-ivory/85 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-aqua" />
                  <div className="space-y-1">
                    <p>
                      {aboutEd.previewNotice ?? brandCopy.workingBrandNote}
                    </p>
                    <p className="text-ivory/70">
                      {aboutEd.demoDisclaimer ?? brandCopy.demoDisclaimer}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[3px] border border-aqua/25 bg-petrol-deep">
                <Image
                  src="/images/hero/hero-monastir-ribat.webp"
                  alt={heroAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) calc(100vw - 2rem), 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Monastir & Sahel Heritage Story */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta-hover">
                {aboutEd.storySection?.eyebrow ?? messages.about.storyEyebrow}
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl leading-[1.12] text-ink">
                {aboutEd.storySection?.title ?? messages.about.storyTitle}
              </h2>
            </div>
            <div className="lg:col-span-7 max-w-[65ch] space-y-4 text-base text-ink/85 leading-[1.68]">
              {aboutEd.storySection?.paragraphs?.length ? (
                aboutEd.storySection.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))
              ) : (
                <>
                  <p>
                    {brandConfig.name} is built around Monastir&apos;s natural
                    position on Tunisia&apos;s central Sahel coast: an
                    8th-century fortress harbour within an hour of El Jem&apos;s
                    Roman amphitheatre and Kairouan&apos;s Great Mosque, and a
                    direct boarding point for warm-season sailings to the
                    Kuriat Islands.
                  </p>
                  <p>
                    From Monastir, the catalogue extends across five additional
                    departure cities — Tunis, Hammamet, Mahdia, Sousse, and Port
                    El Kantaoui — so travellers staying along Tunisia&apos;s
                    northern or eastern coast can browse only excursions that
                    genuinely depart from their city.
                  </p>
                </>
              )}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* How Departures Work (Architectural Hairline Grid) */}
      <section className="border-y border-sand bg-linen/50 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-petrol">
              {aboutEd.howItWorksSection?.eyebrow ??
                messages.home.howItWorks.eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-ink">
              {aboutEd.howItWorksSection?.title ??
                messages.about.principlesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {principles.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="border-t border-sand pt-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-petrol">
                      0{idx + 1}
                    </span>
                    <Icon className="h-4 w-4 text-terracotta" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-serif text-2xl text-ink">{item.title}</h3>
                  <p className="text-sm sm:text-base text-ink/80 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Six Departure Cities Strip */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta-hover">
                {aboutEd.citiesSection?.eyebrow ?? messages.nav.departureCities}
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-ink">
                {aboutEd.citiesSection?.title ?? messages.about.hubsTitle}
              </h2>
            </div>
            <LocaleLink
              href="/destinations"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {aboutEd.citiesSection?.ctaLabel ??
                (isPl
                  ? "Zobacz przewodniki po miastach"
                  : "View Destination Guides")}
            </LocaleLink>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hubs.map((city) => (
              <LocaleLink
                key={city.slug}
                href={`/destinations/${city.slug}`}
                className="group rounded-[3px] border border-sand bg-linen/35 p-5 transition-colors hover:border-petrol hover:bg-linen/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-petrol">
                    {city.regionLabel}
                  </span>
                  {city.isPrimary && (
                    <Badge tone="terracotta">
                      {aboutEd.citiesSection?.primaryBadge ??
                        messages.nav.primaryCity}
                    </Badge>
                  )}
                </div>
                <h3 className="mt-2 font-serif text-2xl text-ink group-hover:text-terracotta-hover">
                  {city.name}
                </h3>
                <p className="mt-1.5 text-sm sm:text-xs text-slate leading-relaxed">
                  {city.shortDescription}
                </p>
              </LocaleLink>
            ))}
          </div>

          {/* Deep Petrol Closing Band */}
          <div className="mt-12 rounded-[3px] border border-petrol-deep bg-petrol p-6 sm:p-10 text-ivory flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-aqua">
                <Anchor className="h-4 w-4" />
                <span>
                  {aboutEd.ctaSection?.eyebrow ??
                    messages.home.finalCta.eyebrow}
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl leading-tight text-ivory">
                {aboutEd.ctaSection?.title ??
                  "Explore Excursions or Build a Custom Itinerary"}
              </h2>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0">
              <LocaleLink
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                {aboutEd.ctaSection?.primaryLabel ??
                  messages.about.ctaPrimary}
              </LocaleLink>
              <LocaleLink
                href="/contact"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-[2px] border border-aqua/40 px-5 py-3 text-sm font-semibold text-ivory hover:bg-petrol-deep"
              >
                {aboutEd.ctaSection?.secondaryLabel ??
                  messages.nav.contact}
              </LocaleLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
