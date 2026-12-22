"use client";

import Image from "next/image";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig } from "@/config/brand";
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

/**
 * The page ends on the question every trip starts with: where the guest stays.
 * Below it, only the links people look for at the bottom of a page; the full
 * list of excursion kinds is in the menu.
 */
export function Footer() {
  const { locale, messages, switchLocale } = useLocale();
  const { footer, nav } = getSiteCopy(locale);
  const journeys = getJourneysCopy(locale);

  const groups = [
    {
      title: footer.more,
      links: [
        { label: nav.all, href: "/tours" },
        { label: getPackagesCopy(locale).eyebrow, href: "/packages" },
        { label: journeys.nav.circuitsLong, href: "/circuits" },
        { label: journeys.nav.tailorMade, href: "/tailor-made" },
        { label: nav.plan, href: "/build-your-trip" },
        { label: nav.vip, href: "/vip" },
      ],
    },
    {
      title: footer.help,
      links: [
        { label: nav.bookings, href: "/booking/manage" },
        { label: messages.nav.contact, href: "/contact" },
        { label: messages.footer.links.faq, href: "/faq" },
        { label: getDiscoverCopy(locale).guide.nav, href: "/guide" },
        { label: nav.about, href: "/about" },
        { label: messages.footer.links.terms, href: "/terms" },
      ],
    },
  ];

  return (
    <footer className="no-print bg-ivory pb-5 pt-6 text-ink sm:pt-10">
      <div className="px-2 sm:px-4">
        <div className="on-dark relative isolate overflow-hidden rounded-[2rem] bg-petrol-deep text-ivory sm:rounded-[2.5rem]">
          {/* Behind the words on a phone; from 1024 px beside them, sun and bay in full view. */}
          <div className="absolute inset-y-0 right-0 -z-10 w-full lg:w-[60%]">
            <Image
              src="/images/places/korbous-coast-sunset.webp"
              alt=""
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover object-[50%_62%]"
            />
            <div className="absolute inset-0 bg-petrol-deep/70 lg:bg-transparent lg:bg-gradient-to-r lg:from-petrol-deep lg:to-transparent lg:to-45%" />
          </div>
          <div className="page-shell py-7 sm:py-12">
            <h2 className="text-[clamp(1.9rem,3.6vw,3.1rem)] leading-none">
              <SplitTitle parts={footer.line} />
            </h2>
            <p className="mt-3 max-w-lg leading-snug text-ivory/85">{footer.body}</p>
            <ul
              data-testid="footer-towns"
              className="mt-3 flex flex-wrap gap-x-5 sm:mt-6 sm:max-w-2xl sm:gap-x-8 sm:gap-y-1"
            >
              {getLocalizedDepartureHubs(locale).map((hub) => (
                <li key={hub.slug}>
                  <LocaleLink
                    href={`/destinations/${hub.slug}`}
                    className="inline-flex min-h-11 items-center whitespace-nowrap text-[1.15rem] font-bold tracking-[-0.03em] underline decoration-ivory/35 decoration-1 underline-offset-[0.3em] transition-colors hover:decoration-terracotta hover:decoration-2 sm:min-h-12 sm:text-[clamp(1.5rem,2.3vw,2rem)]"
                  >
                    {hub.name}
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="page-shell pt-6 sm:pt-9">
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-[1fr_1.1fr_1.1fr] md:gap-x-10">
          <div className="max-md:order-last max-md:col-span-2">
            <BrandLogo className="w-52 max-md:hidden" />
            <p className="max-w-sm text-[13px] md:mt-3 leading-relaxed text-slate">{footer.preview}</p>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="font-sans text-[15px] font-bold tracking-normal">{group.title}</h3>
              <ul className="mt-1 lg:grid lg:grid-cols-2 lg:gap-x-6">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <LocaleLink
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-[15px] font-medium leading-snug text-ink/85 transition-colors hover:text-accent sm:min-h-9"
                    >
                      {link.label}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-x-8 gap-y-1 text-sm text-slate sm:mt-6 md:flex-row md:flex-wrap md:items-center md:justify-between">
          <ul aria-label={footer.language} className="flex flex-wrap items-center gap-x-3 text-[13px] sm:gap-x-4 sm:text-sm">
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
                      "min-h-10 cursor-pointer font-semibold text-ink hover:text-accent",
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
          <div>
            <p>
              © {new Date().getFullYear()} {brandConfig.name}. {footer.rights}
            </p>
            <OperatorCredentialsLine locale={locale} />
          </div>
        </div>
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
