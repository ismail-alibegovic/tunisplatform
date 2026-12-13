import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Instrument_Serif,
  JetBrains_Mono,
  Manrope,
} from "next/font/google";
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

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F5F0E6",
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
      className={`${instrumentSerif.variable} ${cormorantGaramond.variable} ${manrope.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-ink font-sans antialiased">
        <LocaleProvider locale={lang}>
          <TravelPreferencesProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:border focus:border-sand focus:bg-ivory focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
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
