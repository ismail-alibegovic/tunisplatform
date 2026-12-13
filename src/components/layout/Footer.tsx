"use client";

import { useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { WordmarkReveal } from "@/components/motion";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig, getBrandCopy } from "@/config/brand";
import {
  isActiveLocale,
  LOCALE_REGISTRY,
  SUPPORTED_LOCALES,
} from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";

export function Footer() {
  const { locale, messages, switchLocale } = useLocale();
  const [openSections, setOpenSections] = useState<string[]>(["explore"]);

  const brandCopy = getBrandCopy(locale);
  const localizedHubs = getLocalizedDepartureHubs(locale);

  const toggleSection = (id: string) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const footerSections = [
    {
      id: "explore",
      title: messages.footer.exploreTitle,
      links: [
        { label: messages.footer.links.allTours, href: "/tours" },
        { label: messages.footer.links.saharaDesert, href: "/sahara" },
        { label: messages.footer.links.experiences, href: "/experiences" },
        { label: messages.footer.links.vipExperiences, href: "/vip" },
        { label: messages.footer.links.buildYourTrip, href: "/build-your-trip" },
        { label: messages.footer.links.vipCustomQuotes, href: "/vip#vip-enquiry" },
      ],
    },
    {
      id: "cities",
      title: messages.footer.citiesTitle,
      links: localizedHubs.map((city) => ({
        label: `${messages.footer.fromCityPrefix} ${city.name}`,
        href: `/destinations/${city.slug}`,
      })),
    },
    {
      id: "collections",
      title: messages.footer.collectionsTitle,
      links: [
        { label: messages.footer.links.allCollections, href: "/collections" },
        {
          label: messages.footer.links.vipCollection,
          href: "/collections/the-vip-collection",
        },
        {
          label: messages.footer.links.perfectHotelHoliday,
          href: "/collections/perfect-for-your-hotel-holiday",
        },
        {
          label: messages.footer.links.summerInTunisia,
          href: "/tours?season=summer",
        },
        {
          label: messages.footer.links.beyondSummer,
          href: "/collections/tunisia-beyond-summer",
        },
        {
          label: messages.footer.links.culturalHistorical,
          href: "/tours?category=cultural-historical",
        },
        {
          label: messages.footer.links.mediterraneanCoastal,
          href: "/tours?category=mediterranean-coastal",
        },
        {
          label: messages.footer.links.familyExcursions,
          href: "/tours?category=family",
        },
      ],
    },
    {
      id: "support",
      title: messages.footer.supportTitle,
      links: [
        { label: messages.footer.links.manageBookings, href: "/booking/manage" },
        { label: messages.footer.links.savedWishlist, href: "/saved" },
        { label: messages.footer.links.allDepartureCities, href: "/destinations" },
        { label: messages.footer.links.aboutOperations, href: "/about" },
        { label: messages.footer.links.contactInquiries, href: "/contact" },
        { label: messages.footer.links.faq, href: "/faq" },
        { label: messages.footer.links.terms, href: "/terms" },
      ],
    },
  ] as const;

  return (
    <footer className="border-t border-petrol-deep bg-petrol text-ivory no-print overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-16 lg:px-8">
        {/* Top Architectural Split: Manifesto + 4 Link Columns */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Brand Manifesto & Preview Notice */}
          <div className="lg:col-span-4 space-y-5">
            <LocaleLink href="/" className="inline-flex min-h-11 items-center">
              <BrandLogo variant="horizontal" tone="light" />
            </LocaleLink>
            <p className="font-serif text-2xl leading-snug text-ivory">
              {brandCopy.tagline}
            </p>
            <p className="text-sm text-ivory/80 leading-relaxed max-w-sm">
              {messages.footer.manifesto} {messages.footer.descriptionSuffix}
            </p>
            <div className="border-l-2 border-aqua/45 pl-3.5 text-xs text-ivory/75 leading-relaxed space-y-1.5">
              <p>{brandCopy.workingBrandNote}</p>
              <p className="text-aqua/90">{brandCopy.demoDisclaimer}</p>
            </div>
          </div>

          {/* Route Groups — Accordion on mobile (<sm), 4-column grid on sm+ */}
          <div className="divide-y divide-aqua/20 border-y border-aqua/20 sm:border-y-0 sm:divide-y-0 sm:grid sm:grid-cols-2 sm:gap-8 md:grid-cols-4 lg:col-span-8">
            {footerSections.map((section) => {
              const isOpen = openSections.includes(section.id);
              const panelId = `footer-section-${section.id}`;

              return (
                <div key={section.id} className="py-1 sm:py-0">
                  {/* Mobile Accordion Trigger */}
                  <h2 className="sm:hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleSection(section.id)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-aqua cursor-pointer"
                    >
                      <span>{section.title}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-aqua/80 transition-transform duration-200",
                          isOpen && "rotate-180",
                        )}
                        strokeWidth={1.75}
                      />
                    </button>
                  </h2>

                  {/* Desktop Static Heading */}
                  <h2 className="hidden sm:block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-aqua">
                    {section.title}
                  </h2>

                  <div
                    id={panelId}
                    className={cn(
                      "pb-3 sm:pb-0",
                      isOpen ? "block" : "hidden sm:block",
                    )}
                  >
                    <ul className="mt-1 sm:mt-4 space-y-0.5 sm:space-y-2 text-sm">
                      {section.links.map((link) => (
                        <li key={`${section.id}-${link.label}`}>
                          <LocaleLink
                            href={link.href}
                            className="flex min-h-11 items-center sm:inline-flex sm:min-h-0 text-ivory/80 transition-colors hover:text-aqua"
                          >
                            {link.label}
                          </LocaleLink>
                        </li>
                      ))}
                    </ul>

                    {section.id === "support" && (
                      <div className="mt-3 sm:mt-4 pt-3 border-t border-aqua/20 text-xs text-ivory/75 space-y-1.5">
                        {brandConfig.hasConfiguredContact ? (
                          <>
                            {brandConfig.supportPhone && (
                              <p>
                                <a
                                  href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                                  className="font-mono hover:text-aqua transition-colors"
                                >
                                  {brandConfig.supportPhone}
                                </a>
                              </p>
                            )}
                            {brandConfig.supportEmail && (
                              <p className="break-all sm:break-normal">
                                <a
                                  href={`mailto:${brandConfig.supportEmail}`}
                                  className="hover:text-aqua transition-colors"
                                >
                                  {brandConfig.supportEmail}
                                </a>
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="leading-relaxed">
                            {messages.footer.contactPending}{" "}
                            <LocaleLink
                              href="/contact"
                              className="text-aqua underline underline-offset-2 hover:text-ivory transition-colors"
                            >
                              {messages.footer.previewInquiryLink}
                            </LocaleLink>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Middle Hairline Bar: Active Country + Language Roadmap + Copyright */}
        <div className="mt-10 sm:mt-14 flex flex-col gap-5 border-t border-aqua/20 pt-6 sm:pt-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
            {/* Active Country Indicator */}
            <div className="inline-flex items-center gap-2 text-xs text-ivory/85">
              <Globe className="h-3.5 w-3.5 text-aqua shrink-0" strokeWidth={1.75} />
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                {messages.country.label}:
              </span>
              <span className="font-semibold text-ivory">
                {messages.country.tunisia}
              </span>
              <span className="text-ivory/60 hidden sm:inline">
                · {messages.country.comingSoon}
              </span>
            </div>

            <span aria-hidden="true" className="hidden sm:inline text-aqua/30">
              |
            </span>

            {/* Language Indicators & Switcher */}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                {messages.footer.languagesTitle}
              </span>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1 text-xs">
                {SUPPORTED_LOCALES.map((code) => {
                  const localeDef = LOCALE_REGISTRY[code];
                  const isCurrent = localeDef.code === locale;
                  const canSwitch = localeDef.enabled && isActiveLocale(code);
                  const title = localeDef.enabled
                    ? locale === "pl"
                      ? `${localeDef.nativeName} (Aktywny)`
                      : `${localeDef.englishName} (Active)`
                    : locale === "pl"
                      ? `${localeDef.nativeName} — wkrótce`
                      : `${localeDef.englishName} — coming soon`;

                  return (
                    <li
                      key={code}
                      title={title}
                      className={cn(
                        "inline-flex items-baseline gap-1.5",
                        localeDef.enabled
                          ? "font-semibold text-ivory"
                          : "text-ivory/50",
                      )}
                    >
                      {canSwitch ? (
                        <button
                          type="button"
                          onClick={() => switchLocale(code)}
                          aria-current={isCurrent ? "true" : undefined}
                          className={cn(
                            "inline-flex items-baseline gap-1.5 text-left transition-colors cursor-pointer",
                            isCurrent
                              ? "text-aqua underline decoration-aqua/60 underline-offset-4"
                              : "text-ivory/85 hover:text-aqua",
                          )}
                        >
                          <span className="font-mono text-[11px]">
                            {localeDef.shortLabel}
                          </span>
                          <span>{localeDef.nativeName}</span>
                          <span className="text-[10px] opacity-80">
                            {messages.footer.activeStatus}
                          </span>
                        </button>
                      ) : (
                        <>
                          <span className="font-mono text-[11px]">
                            {localeDef.shortLabel}
                          </span>
                          <span>{localeDef.nativeName}</span>
                          <span className="text-[10px] opacity-80">
                            {messages.footer.soonStatus}
                          </span>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <p className="text-xs text-ivory/65 leading-relaxed">
            © {new Date().getFullYear()} {brandConfig.legalName}.{" "}
            {messages.footer.copyrightSuffix}
          </p>
        </div>

        {/* Bottom Showpiece: Monumental Full-Width adaymore Editorial Wordmark */}
        <div className="mt-10 sm:mt-12 border-t border-aqua/15 pt-6 sm:pt-8 pb-2 overflow-hidden">
          <WordmarkReveal className="w-full overflow-hidden">
            <p
              aria-hidden="true"
              className="w-full text-center font-serif font-normal lowercase text-ivory/95 select-none leading-[0.84] tracking-[-0.035em] text-[clamp(3.75rem,20.5vw,17.5rem)]"
            >
              {brandConfig.name}
            </p>
          </WordmarkReveal>
        </div>
      </div>
    </footer>
  );
}
