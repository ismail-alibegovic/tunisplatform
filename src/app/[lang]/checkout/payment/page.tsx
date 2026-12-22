import type { Metadata } from "next";
import { SimulatedPayment } from "@/components/checkout/SimulatedPayment";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { getLocalizedTours } from "@/lib/localizeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    alternates: localeAlternates(lang, "/checkout/payment"),
    title: messages.checkout.paymentPage.title,
    description: messages.checkout.paymentPage.subtitle,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function SimulatedPaymentPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";

  return <SimulatedPayment tours={await getLocalizedTours(locale)} />;
}
