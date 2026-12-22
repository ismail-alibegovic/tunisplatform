import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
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
    alternates: localeAlternates(lang, "/checkout"),
    title: messages.checkout.title,
    description: messages.checkout.subtitle,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";

  return <CheckoutFlow tours={await getLocalizedTours(locale)} />;
}
