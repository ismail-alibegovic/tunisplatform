"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { brandConfig } from "@/config/brand";
import { LOCALE_REGISTRY, SUPPORTED_LOCALES } from "@/config/locales";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { cn } from "@/lib/utils";

const FOOTER_EXPLORE_LINKS = [
  { label: "All Excursions", href: "/tours" },
  { label: "Sahara & Desert", href: "/sahara" },
  { label: "Experiences", href: "/experiences" },
  { label: "Build Your Trip", href: "/build-your-trip" },
  { label: "Private & Custom Quotes", href: "/build-your-trip" },
];

const FOOTER_COLLECTION_LINKS = [
  { label: "All Curated Collections", href: "/collections" },
  { label: "Summer in Tunisia", href: "/tours?season=summer" },
  { label: "Tunisia Beyond Summer", href: "/collections/tunisia-beyond-summer" },
  { label: "Cultural & Historical", href: "/tours?category=cultural-historical" },
  { label: "Mediterranean & Coastal", href: "/tours?category=mediterranean-coastal" },
  { label: "Family Excursions", href: "/tours?category=family" },
];

const FOOTER_SUPPORT_LINKS = [
  { label: "Manage My Bookings", href: "/booking/manage" },
  { label: "Saved Wishlist", href: "/saved" },
  { label: "All Departure Cities", href: "/destinations" },
  { label: "About & Operations", href: "/about" },
  { label: "Contact & Inquiries", href: "/contact" },
];

const FOOTER_SECTIONS = [
  {
    id: "explore",
    title: "Explore",
    links: FOOTER_EXPLORE_LINKS,
  },
  {
    id: "cities",
    title: "Departure Cities",
    links: DEPARTURE_HUBS.map((city) => ({
      label: `From ${city.name}`,
      href: `/destinations/${city.slug}`,
    })),
  },
  {
    id: "collections",
    title: "Collections",
    links: FOOTER_COLLECTION_LINKS,
  },
  {
    id: "support",
    title: "Support & Booking",
    links: FOOTER_SUPPORT_LINKS,
  },
] as const;

export function Footer() {
  const [openSections, setOpenSections] = useState<string[]>(["explore"]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <footer className="border-t border-sand bg-charcoal text-ivory no-print">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-[max(2.5rem,calc(1.5rem+env(safe-area-inset-bottom)))] sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand & Transparency Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex min-h-11 items-center">
              <BrandLogo variant="horizontal" tone="light" />
            </Link>
            <p className="text-sm text-ivory/80 leading-relaxed max-w-sm">
              {brandConfig.tagline}. Direct local departures from Monastir,
              Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.
            </p>
            <div className="rounded-[3px] border border-sand/25 bg-ivory/5 p-3.5 text-xs text-ivory/75 leading-relaxed space-y-1.5">
              <p>{brandConfig.workingBrandNote}</p>
              <p className="text-sand/90">{brandConfig.demoDisclaimer}</p>
            </div>
          </div>

          {/* Route Groups — Accordion on mobile (<sm), 4-column grid on sm+ */}
          <div className="divide-y divide-sand/20 border-y border-sand/20 sm:border-y-0 sm:divide-y-0 sm:grid sm:grid-cols-2 sm:gap-8 md:grid-cols-4 lg:col-span-8">
            {FOOTER_SECTIONS.map((section) => {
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
                      className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand cursor-pointer"
                    >
                      <span>{section.title}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-sand/80 transition-transform duration-200",
                          isOpen && "rotate-180",
                        )}
                        strokeWidth={1.75}
                      />
                    </button>
                  </h2>

                  {/* Desktop Static Heading */}
                  <h2 className="hidden sm:block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand">
                    {section.title}
                  </h2>

                  <div
                    id={panelId}
                    className={cn(
                      "pb-3 sm:pb-0",
                      isOpen ? "block" : "hidden sm:block",
                    )}
                  >
                    <ul className="mt-1 sm:mt-3.5 space-y-0.5 sm:space-y-2 text-sm">
                      {section.links.map((link) => (
                        <li key={link.label}>
                          <Link
                            href={link.href}
                            className="flex min-h-11 items-center sm:inline-flex sm:min-h-0 text-ivory/80 transition-colors hover:text-sand"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>

                    {section.id === "support" && (
                      <div className="mt-3 sm:mt-4 pt-3 border-t border-sand/20 text-xs text-ivory/75 space-y-1.5">
                        {brandConfig.hasConfiguredContact ? (
                          <>
                            {brandConfig.supportPhone && (
                              <p>
                                <a
                                  href={`tel:${brandConfig.supportPhone.replace(/[^+\d]/g, "")}`}
                                  className="font-mono hover:text-sand transition-colors"
                                >
                                  {brandConfig.supportPhone}
                                </a>
                              </p>
                            )}
                            {brandConfig.supportEmail && (
                              <p className="break-all sm:break-normal">
                                <a
                                  href={`mailto:${brandConfig.supportEmail}`}
                                  className="hover:text-sand transition-colors"
                                >
                                  {brandConfig.supportEmail}
                                </a>
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="leading-relaxed">
                            Direct operator contact details pending
                            confirmation.{" "}
                            <Link
                              href="/contact"
                              className="text-sand underline underline-offset-2 hover:text-ivory transition-colors"
                            >
                              Preview inquiry form
                            </Link>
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

        {/* Language Roadmap & Legal Bar */}
        <div className="mt-8 sm:mt-12 flex flex-col gap-5 border-t border-sand/25 pt-6 sm:pt-7 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-sand">
              Languages
            </span>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1 text-xs">
              {SUPPORTED_LOCALES.map((code) => {
                const locale = LOCALE_REGISTRY[code];
                return (
                  <li
                    key={code}
                    title={
                      locale.enabled
                        ? `${locale.englishName} (Active)`
                        : `${locale.englishName} — coming soon`
                    }
                    className={cn(
                      "inline-flex items-baseline gap-1.5",
                      locale.enabled
                        ? "font-semibold text-ivory"
                        : "text-ivory/55",
                    )}
                  >
                    <span className="font-mono text-[11px]">
                      {locale.shortLabel}
                    </span>
                    <span>{locale.nativeName}</span>
                    <span className="text-[10px] opacity-80">
                      {locale.enabled ? "· Active" : "· Soon"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="text-xs text-ivory/65 leading-relaxed">
            © {new Date().getFullYear()} {brandConfig.legalName}. All rights
            reserved. Preview platform.
          </p>
        </div>
      </div>
    </footer>
  );
}
