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
  title: `About ${brandConfig.name} — Local Tunisia Operations`,
  description: `Learn about ${brandConfig.name}, our Monastir and Sahel operational roots, our six-hub departure network across Tunisia, and our transparent booking model.`,
  robots: { index: false, follow: false },
};

const OPERATIONAL_PRINCIPLES = [
  {
    icon: MapPin,
    title: "Six Verified Departure Hubs",
    body: "Rather than claiming vague nationwide pickups that mask three-hour shuttle detours, every itinerary lists exact hotel, riad, and marina pickup windows across Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.",
  },
  {
    icon: Compass,
    title: "Strictly 1-Day & 2-Day Journeys",
    body: "Built around real coastal holiday stays in Tunisia: crisp half-day and full-day cultural, maritime, and adventure routes plus focused 2-day / 1-night Sahara circuits — never multi-week marathons.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Pricing & Verification",
    body: "Per-person shared departures, flat-rate private vehicle/yacht charters, and custom-quoted private camps are separated cleanly. Every itinerary displays source-verified highlights alongside honest demo policy markers.",
  },
  {
    icon: Users,
    title: "Licensed Tunisian Guides & Skippers",
    body: "Cultural itineraries work with ONTT-licensed heritage guides fluent in English and European languages, while Kuriat marine routes board directly at Monastir Cap Marina and Port El Kantaoui.",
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
                <Badge tone="terracotta">About &amp; Operations</Badge>
                <Badge tone="mediterranean">Monastir &amp; Sahel Roots</Badge>
              </div>
              <h1 className="font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
                Grounded in the Tunisian Sahel. Built for Effortless Discovery.
              </h1>
              <p className="max-w-[65ch] text-base sm:text-lg text-charcoal/85 leading-[1.65]">
                {brandConfig.name} connects coastal and capital travellers with
                curated cultural day journeys, Kuriat marine escapes, and 2-day
                Sahara crossings — anchored from our primary operational base in{" "}
                <strong className="font-semibold text-charcoal">Monastir</strong>.
              </p>

              {/* Configurable Working Brand Notice */}
              <div className="rounded-[4px] border border-sand bg-ivory p-4 text-sm sm:text-xs text-charcoal/85 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-mediterranean" />
                  <div className="space-y-1">
                    <p>
                      <strong className="text-charcoal">
                        Configurable Brand Architecture:
                      </strong>{" "}
                      {brandConfig.workingBrandNote}
                    </p>
                    <p className="text-slate">{brandConfig.demoDisclaimer}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-sand bg-linen">
                <Image
                  src="/images/hero/hero-monastir-ribat.webp"
                  alt="Monastir Ribat and Mediterranean seafront, anchor of Tunaya operations"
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
                Most generic Tunisia booking marketplaces treat the Sahel coast
                as an afterthought, routing guests through confusing third-party
                resellers with unclear hotel pickup times. {brandConfig.name}{" "}
                was designed from the ground up around Monastir&apos;s natural
                geographic advantage: an 8th-century fortress harbour less than
                an hour from El Jem&apos;s Roman Colosseum and Kairouan&apos;s
                Great Mosque, and an effortless maritime launchpad to the
                protected Kuriat Islands.
              </p>
              <p>
                From Monastir, our coordinated network extends across five
                companion hubs — Sousse, Port El Kantaoui, Mahdia, Hammamet, and
                Tunis — ensuring travellers staying anywhere along Tunisia&apos;s
                eastern or northern coast receive accurate, city-specific
                pricing and realistic pickup schedules.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Operational Model Cards */}
      <section className="border-y border-sand bg-linen/55 py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              Operational Model
            </p>
            <h2 className="mt-1 font-serif text-[clamp(1.625rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
              How {brandConfig.name} Structures Every Departure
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

      {/* Six-Hub Network Strip */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Six-Hub Network
              </p>
              <h2 className="mt-1 font-serif text-[clamp(1.625rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
                Direct Pickups Across Six Tunisian Cities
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
              View Hub Guides
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTURE_HUBS.map((hub) => (
              <Link
                key={hub.slug}
                href={`/destinations/${hub.slug}`}
                className="group rounded-[4px] border border-sand bg-linen/50 p-5 transition-colors hover:border-charcoal/40 hover:bg-linen"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-mediterranean">
                    {hub.regionLabel}
                  </span>
                  {hub.isPrimary && <Badge tone="terracotta">Primary</Badge>}
                </div>
                <h3 className="mt-2 font-serif text-xl font-medium text-charcoal group-hover:text-terracotta">
                  {hub.name}
                </h3>
                <p className="mt-1.5 text-sm sm:text-xs text-slate leading-relaxed">
                  {hub.shortDescription}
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
                Explore Scheduled Excursions or Build a Custom Itinerary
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
                Contact Concierge
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
