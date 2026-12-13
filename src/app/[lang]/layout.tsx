import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { brandConfig } from "@/config/brand";
import {
  ACTIVE_LOCALES,
  isActiveLocale,
  LOCALE_REGISTRY,
} from "@/config/locales";
import { LocaleProvider } from "@/context/LocaleContext";
import { TravelPreferencesProvider } from "@/context/TravelPreferencesContext";
import { getMessages } from "@/lib/i18n";
import "../globals.css";

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F3EB",
};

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
  const messages = getMessages(activeLocale);
  const localeDef = LOCALE_REGISTRY[activeLocale];

  return {
    metadataBase: new URL(`https://${brandConfig.domain}`),
    title: {
      default: messages.meta.defaultTitle,
      template: messages.meta.titleTemplate,
    },
    description: messages.meta.defaultDescription,
    alternates: {
      canonical: `/${activeLocale}`,
      languages: {
        en: "/en",
        pl: "/pl",
      },
    },
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
    openGraph: {
      type: "website",
      locale: localeDef.ogLocale,
      siteName: brandConfig.name,
      title: messages.meta.defaultTitle,
      description: messages.meta.defaultDescription,
    },
  };
}

export default async function LocaleRootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }

  const messages = getMessages(lang);

  return (
    <html
      lang={lang}
      className={`${fraunces.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-charcoal font-sans antialiased">
        <LocaleProvider locale={lang}>
          <TravelPreferencesProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[3px] focus:border focus:border-sand focus:bg-ivory focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-charcoal"
            >
              {messages.meta.skipToContent}
            </a>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
          </TravelPreferencesProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
