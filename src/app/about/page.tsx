import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Anchor,
  Compass,
  Info,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS } from "@/config/navigation";

export const metadata: Metadata = {
  title: `About ${brandConfig.name} — Local Tunisia Excursions`,
  description: `Learn about ${brandConfig.name}, our focus on Monastir and Tunisia's six departure cities, and our 1-day and 2-day cultural, coastal, and Sahara itineraries.`,
  robots: { index: false, follow: false },
};

const OPERATIONAL_PRINCIPLES = [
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
    body: "Per-person shared departures, flat-rate private vehicle or boat charters, and on-request experiences are clearly distinguished, alongside seasonal availability guidance for summer sea trips and cooler off-season cultural or desert travel.",
  },
  {
    icon: Users,
    title: "Local Tunisian Guides & Skippers",
    body: "Itineraries are structured around local Tunisian heritage guides, licensed drivers, and marina crews departing from Monastir Cap Marina, Port El Kantaoui, and neighbouring coastal towns.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-ivory">
      {/* Editorial Header */}
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">About {brandConfig.name}</Badge>
                <Badge tone="mediterranean">Monastir &amp; Sahel Roots</Badge>
              </div>
              <h1 className="font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
                Grounded in the Tunisian Sahel. Built for Clear Discovery.
              </h1>
              <p className="max-w-[65ch] text-base sm:text-lg text-charcoal/85 leading-[1.65]">
                {brandConfig.name} brings together cultural day trips, coastal
                sailings, family outings, and 2-day Sahara crossings across
                Tunisia — anchored in{" "}
                <strong className="font-semibold text-charcoal">Monastir</strong>{" "}
                and five companion coastal and capital departure cities.
              </p>

              {/* Concise Preview Notice */}
              <div className="rounded-[4px] border border-sand bg-ivory p-4 text-sm sm:text-xs text-charcoal/85 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-mediterranean" />
                  <div className="space-y-1">
                    <p>{brandConfig.workingBrandNote}</p>
                    <p className="text-slate">{brandConfig.demoDisclaimer}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-sand bg-linen">
                <Image
                  src="/images/hero/hero-monastir-ribat.webp"
                  alt="Monastir Ribat and Mediterranean seafront in Tunisia"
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
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Why Monastir First
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.625rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
                From the Ribat Quayside to the Grand Erg Dunes
              </h2>
            </div>
            <div className="lg:col-span-7 max-w-[65ch] space-y-4 text-base text-charcoal/85 leading-[1.68]">
              <p>
                {brandConfig.name} is built around Monastir&apos;s natural
                position on Tunisia&apos;s central Sahel coast: an 8th-century
                fortress harbour within an hour of El Jem&apos;s Roman
                amphitheatre and Kairouan&apos;s Great Mosque, and a direct
                boarding point for warm-season sailings to the Kuriat Islands.
              </p>
              <p>
                From Monastir, the catalogue extends across five additional
                departure cities — Tunis, Hammamet, Mahdia, Sousse, and Port El
                Kantaoui — so travellers staying along Tunisia&apos;s northern
                or eastern coast can browse only excursions that genuinely
                depart from their city.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How Departures Work */}
      <section className="border-y border-sand bg-linen/55 py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              How It Works
            </p>
            <h2 className="mt-1 font-serif text-[clamp(1.625rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
              How {brandConfig.name} Organizes Every Excursion
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2">
            {OPERATIONAL_PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-sand bg-linen text-terracotta">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-serif text-xl font-medium text-charcoal">
                    {item.title}
                  </h3>
                  <p className="text-base sm:text-sm text-charcoal/85 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Six Departure Cities Strip */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Departure Cities
              </p>
              <h2 className="mt-1 font-serif text-[clamp(1.625rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
                Pickups Across Six Tunisian Cities
              </h2>
            </div>
            <Link
              href="/destinations"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              View Destination Guides
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTURE_HUBS.map((city) => (
              <Link
                key={city.slug}
                href={`/destinations/${city.slug}`}
                className="group rounded-[4px] border border-sand bg-linen/50 p-5 transition-colors hover:border-charcoal/40 hover:bg-linen"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-mediterranean">
                    {city.regionLabel}
                  </span>
                  {city.isPrimary && <Badge tone="terracotta">Primary</Badge>}
                </div>
                <h3 className="mt-2 font-serif text-xl font-medium text-charcoal group-hover:text-terracotta">
                  {city.name}
                </h3>
                <p className="mt-1.5 text-sm sm:text-xs text-slate leading-relaxed">
                  {city.shortDescription}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-10 sm:mt-12 rounded-[4px] border border-sand bg-charcoal p-6 sm:p-8 text-ivory flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-sand">
                <Anchor className="h-4 w-4" />
                <span>Ready to Plan?</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ivory">
                Explore Excursions or Build a Custom Itinerary
              </h2>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0">
              <Link
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                Explore Excursions
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-[3px] border border-sand/50 px-5 py-3 text-sm font-semibold text-ivory hover:bg-ivory/10"
              >
                Contact &amp; Inquiries
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
