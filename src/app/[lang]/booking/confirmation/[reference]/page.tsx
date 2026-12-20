import type { Metadata } from "next";
import { BookingVoucher } from "@/components/booking/BookingVoucher";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import {
  getLocalizedDestinations,
  getLocalizedTours,
} from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; reference: string }>;
}): Promise<Metadata> {
  const { lang, reference } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);
  const decodedRef = decodeURIComponent(reference).toUpperCase();

  return {
    alternates: localeAlternates(lang, `/booking/confirmation/${reference}`),
    title: `${messages.booking.voucher.htmlTitlePrefix} ${decodedRef}`,
    description: messages.booking.voucher.descConfirmed,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ lang: string; reference: string }>;
}) {
  const { lang, reference } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";

  const [tours, destinations] = await Promise.all([
    getLocalizedTours(locale),
    getLocalizedDestinations(locale),
  ]);
  const pickupLocations = destinations.flatMap((dest) => dest.pickupZones);

  return (
    <BookingVoucher
      reference={decodeURIComponent(reference)}
      tours={tours}
      pickupLocations={pickupLocations}
    />
  );
}
