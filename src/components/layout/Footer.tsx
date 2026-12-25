"use client";

import { useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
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
import { getPackagesCopy } from "@/lib/i18n/packages";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getSiteCopy } from "@/lib/i18n/site";
import { cn } from "@/lib/utils";
import { tx } from "@/lib/i18n/catalog";

export function Footer() {
  const { locale, messages, switchLocale } = useLocale();
  const { footer, nav } = getSiteCopy(locale);
  const journeys = getJourneysCopy(locale);

  // Phones open one group at a time; from 640 px every group is open.
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  const columns = [
    {
      title: footer.explore,
      links: [
        { label: nav.all, href: "/tours" },
        { label: tx(locale, "Price list", "Cennik"), href: "/price-list" },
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
        { label: journeys.nav.circuitsLong, href: "/circuits" },
        { label: journeys.nav.tailorMade, href: "/tailor-made" },
        { label: nav.plan, href: "/build-your-trip" },
        { label: nav.collections, href: "/collections" },
        { label: getPackagesCopy(locale).eyebrow, href: "/packages" },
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
      <div className="page-shell pt-14 sm:pt-20">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-[clamp(1.9rem,3.6vw,3.1rem)] leading-none">
              <SplitTitle parts={footer.line} />
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-ivory/80">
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

        <div className="mt-10 border-t border-ivory/20 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:pt-10 lg:grid-cols-4">
          {columns.map((column, i) => {
            const open = openGroup === column.title;
            return (
              <div key={column.title} className="max-sm:border-b max-sm:border-ivory/20">
                <h3 className="font-sans text-[15px] font-medium tracking-normal text-aqua max-sm:hidden">
                  {column.title}
                </h3>
                <h3 className="sm:hidden">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`footer-group-${i}`}
                    onClick={() => setOpenGroup(open ? null : column.title)}
                    className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 text-left text-lg font-bold tracking-[-0.02em]"
                  >
                    {column.title}
                    <Plus
                      aria-hidden="true"
                      className={cn("h-5 w-5 shrink-0 text-aqua transition-transform duration-200", open && "rotate-45")}
                    />
                  </button>
                </h3>
                <ul
                  id={`footer-group-${i}`}
                  className={cn("sm:mt-3 sm:block", open ? "pb-4" : "max-sm:hidden")}
                >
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
            );
          })}
        </div>

        <div className="mt-8 flex flex-col gap-6 pt-6 text-sm sm:mt-12 sm:border-t sm:border-ivory/20 text-ivory/75 lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-2xl leading-relaxed">{footer.preview}</p>
          <div className="space-y-2">
            <ul
              aria-label={footer.language}
              className="flex flex-wrap items-center gap-x-4 gap-y-1"
            >
              {SUPPORTED_LOCALES.map((code) => {
                const def = LOCALE_REGISTRY[code];
                // Languages that are not live yet are left out: a list of
                // "soon" entries gives visitors nothing to do.
                if (!def.enabled || !isActiveLocale(code)) return null;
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
            <OperatorCredentialsLine locale={locale} />
          </div>
        </div>
      </div>

      {/* The wordmark runs off the bottom edge, like a sun going down */}
      <div aria-hidden="true" className="mt-12 select-none sm:mt-16">
        <BrandLogo
          tone="light"
          className="-mb-[0.06em] ml-[-0.01em] max-lg:mb-0 max-lg:pb-[0.2em] flex items-center text-[clamp(1.9rem,10.6vw,13.4rem)]"
        />
      </div>
    </footer>
  );
}

/** Shown only for the facts the operator has supplied; nothing is assumed. */
function OperatorCredentialsLine({ locale }: { locale: string }) {
  const { legalEntity, licence, insurance } = brandConfig.operatorCredentials;
  const parts = [
    legalEntity && tx(locale, "Operated by: {0}", "Organizator: {0}", legalEntity),
    licence && tx(locale, "Licence: {0}", "Licencja: {0}", licence),
    insurance && tx(locale, "Liability insurance: {0}", "Ubezpieczenie OC: {0}", insurance),
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return <p data-testid="operator-credentials">{parts.join(" · ")}</p>;
}
