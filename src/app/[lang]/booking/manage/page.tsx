import type { Metadata } from "next";
import { ManageBookingClient } from "@/components/booking/ManageBookingClient";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import {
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
    alternates: localeAlternates(lang, "/booking/manage"),
    title: messages.booking.manage.title,
    description: messages.booking.manage.subtitle,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ManageBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { lang } = await params;
  const { ref } = await searchParams;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";

  const [tours, destinations] = await Promise.all([
    getLocalizedTours(locale),
    getLocalizedDestinations(locale),
  ]);
  const pickupLocations = destinations.flatMap((dest) => dest.pickupZones);

  return (
    <ManageBookingClient
      initialReference={ref}
      tours={tours}
      pickupLocations={pickupLocations}
    />
  );
}
