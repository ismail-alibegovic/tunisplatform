"use client";

import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig } from "@/config/brand";
import { getActiveCountries, getLocalizedCountryCopy } from "@/config/countries";
import {
  isActiveLocale,
  LOCALE_REGISTRY,
  SUPPORTED_LOCALES,
} from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getSiteCopy } from "@/lib/i18n/site";
import { cn } from "@/lib/utils";

export function Footer() {
  const { locale, messages, switchLocale } = useLocale();
  const { footer, nav } = getSiteCopy(locale);

  const columns = [
    {
      title: footer.explore,
      links: [
        { label: nav.all, href: "/tours" },
        { label: nav.halfDay, href: "/tours?duration=half-day" },
        { label: nav.summer, href: "/summer" },
        { label: nav.sahara, href: "/sahara" },
        { label: nav.culture, href: "/experiences/cultural-historical" },
        { label: nav.sea, href: "/experiences/mediterranean-coastal" },
        { label: nav.adventure, href: "/experiences/adventure-outdoor" },
        { label: nav.family, href: "/experiences/family" },
      ],
    },
    {
      title: footer.towns,
      links: getLocalizedDepartureHubs(locale).map((hub) => ({
        label: hub.name,
        href: `/destinations/${hub.slug}`,
      })),
    },
    {
      title: footer.more,
      links: [
        { label: messages.footer.links.vipExperiences, href: "/vip" },
        {
          label: messages.footer.links.vipCustomQuotes,
          href: "/vip#vip-enquiry",
        },
        { label: nav.plan, href: "/build-your-trip" },
        { label: nav.collections, href: "/collections" },
        { label: getDiscoverCopy(locale).mapPage.metaTitle, href: "/map" },
        { label: getDiscoverCopy(locale).guide.nav, href: "/guide" },
        {
          label: messages.footer.links.beyondSummer,
          href: "/collections/tunisia-beyond-summer",
        },
      ],
    },
    {
      title: footer.help,
      links: [
        { label: nav.bookings, href: "/booking/manage" },
        { label: nav.saved, href: "/saved" },
        { label: nav.about, href: "/about" },
        { label: messages.nav.contact, href: "/contact" },
        { label: messages.footer.links.faq, href: "/faq" },
        { label: messages.footer.links.terms, href: "/terms" },
      ],
    },
  ];

  return (
    <footer className="no-print on-dark overflow-hidden bg-petrol-deep text-ivory">
      <div className="page-shell pt-16 sm:pt-24">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="type-display-section">
              <SplitTitle parts={footer.line} />
            </h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ivory/80">
              {footer.body}
            </p>
          </div>
          <LocaleLink
            href="/tours"
            className={buttonVariants({
              size: "lg",
              className: "self-start text-base md:self-auto",
            })}
          >
            {footer.cta}
            <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-ivory/20 pt-10 sm:mt-20 lg:grid-cols-4">
          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="font-sans text-[15px] font-medium tracking-normal text-aqua">
                {column.title}
              </h3>
              <ul className="mt-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <LocaleLink
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-[15px] font-medium leading-snug text-ivory/90 transition-colors hover:text-accent sm:min-h-9"
                    >
                      {link.label}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-ivory/20 pt-6 text-sm text-ivory/75 lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-2xl leading-relaxed">{footer.preview}</p>
          <div className="space-y-2">
            <ul
              aria-label={footer.language}
              className="flex flex-wrap items-center gap-x-4 gap-y-1"
            >
              {SUPPORTED_LOCALES.map((code) => {
                const def = LOCALE_REGISTRY[code];
                if (!def.enabled || !isActiveLocale(code)) {
                  return (
                    <li key={code}>
                      {def.nativeName} ({footer.soon})
                    </li>
                  );
                }
                return (
                  <li key={code}>
                    <button
                      type="button"
                      onClick={() => switchLocale(code)}
                      aria-current={code === locale ? "true" : undefined}
                      className={cn(
                        "min-h-9 cursor-pointer font-semibold text-ivory hover:text-accent",
                        code === locale &&
                          "underline decoration-terracotta decoration-2 underline-offset-4",
                      )}
                    >
                      {def.nativeName}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p>
              {footer.country}:{" "}
              {getActiveCountries()
                .map((c) => getLocalizedCountryCopy(c, locale).name)
                .join(", ")}
            </p>
            <p>
              © {new Date().getFullYear()} {brandConfig.name}. {footer.rights}
            </p>
          </div>
        </div>
      </div>

      {/* The wordmark runs off the bottom edge, like a sun going down */}
      <div aria-hidden="true" className="mt-12 select-none sm:mt-16">
        <BrandLogo
          tone="light"
          className="-mb-[0.06em] ml-[-0.01em] flex items-center text-[clamp(4.4rem,21.4vw,27rem)]"
        />
      </div>
    </footer>
  );
}
