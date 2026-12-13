import { Suspense } from "react";
import type { Metadata } from "next";
import { TripBuilderClient } from "@/components/trip-builder/TripBuilderClient";
import { Badge } from "@/components/ui/Badge";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import {
  getLocalizedCollections,
  getLocalizedDestinations,
  getLocalizedTours,
} from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.tripBuilder.title,
    description: messages.tripBuilder.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function BuildYourTripPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);

  const [tours, collections, destinations] = await Promise.all([
    getLocalizedTours(locale),
    getLocalizedCollections(locale),
    getLocalizedDestinations(locale),
  ]);

  const pickupLocations = destinations.flatMap((d) => d.pickupZones);

  return (
    <div className="bg-ivory">
      {/* Deep Petrol Editorial Header */}
      <section className="border-b border-petrol-deep bg-petrol text-ivory py-8 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone="aqua"
                className="bg-petrol-deep/70 text-aqua border-aqua/35"
              >
                {messages.nav.buildTrip}
              </Badge>
              <Badge
                tone="aqua"
                className="bg-ivory/10 text-ivory border-aqua/25"
              >
                {isPl
                  ? "Kontrola terminów (daty, sezony i dni tygodnia)"
                  : "Schedule check (dates, seasons & weekdays)"}
              </Badge>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl leading-[1.06] text-ivory">
              {messages.tripBuilder.title}
            </h1>
            <p className="text-base sm:text-lg text-ivory/80 leading-relaxed max-w-[62ch]">
              {messages.tripBuilder.subtitle}
            </p>
          </div>
        </div>
      </section>

      <section className="py-8 pb-28 sm:py-12 sm:pb-28 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-[3px] border border-sand bg-linen/60 p-8 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate">
                {messages.common.loading}
              </div>
            }
          >
            <TripBuilderClient
              tours={tours}
              collections={collections}
              departureCities={destinations}
              pickupLocations={pickupLocations}
            />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
