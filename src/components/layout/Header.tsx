"use client";

import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getPackagesCopy } from "@/lib/i18n/packages";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Heart, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useScrollLock } from "@/components/ui/useScrollLock";
import { getAllCountries, getLocalizedCountryCopy } from "@/config/countries";
import { ACTIVE_LOCALES, LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getSiteCopy, type SiteCopy } from "@/lib/i18n/site";
import { isPlanEmpty } from "@/lib/tripPlan";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";
import { tx } from "@/lib/i18n/catalog";
import { LanguageMenu } from "@/components/layout/LanguageMenu";

type PanelKey = "excursions" | "stay" | "journeys";

const LOCALE_NAMES = Object.fromEntries(
  ACTIVE_LOCALES.map((code) => [code, LOCALE_REGISTRY[code].nativeName]),
) as Record<ActiveLocale, string>;

function getExcursionGroups(nav: SiteCopy["nav"], locale: ActiveLocale) {
  return [
    {
      title: nav.byTime,
      links: [
        { label: nav.halfDay, href: "/tours?duration=half-day" },
        { label: nav.fullDay, href: "/tours?duration=full-day" },
        { label: nav.sahara, href: "/sahara" },
        { label: tx(locale, "Price list and weekly schedule", "Cennik i plan tygodnia"), href: "/price-list" },
      ],
    },
    {
      title: nav.byPlace,
      links: [
        { label: nav.culture, href: "/experiences/cultural-historical" },
        { label: nav.sea, href: "/experiences/mediterranean-coastal" },
        { label: nav.adventure, href: "/experiences/adventure-outdoor" },
        { label: nav.family, href: "/experiences/family" },
      ],
    },
  ];
}

function LanguageSwitcher({
  testId,
  onDark = false,
  onSwitched,
  className,
}: {
  testId: string;
  onDark?: boolean;
  onSwitched?: () => void;
  className?: string;
}) {
  const { locale, messages, switchLocale } = useLocale();
  return (
    <div
      data-testid={testId}
      role="group"
      aria-label={messages.nav.switchLanguageLabel}
      className={cn("flex items-center gap-1", className)}
    >
      {ACTIVE_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            aria-label={LOCALE_NAMES[code]}
            onClick={() => {
              switchLocale(code);
              onSwitched?.();
            }}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-full text-sm font-bold transition-colors lg:min-h-9",
              onDark ? "px-4" : "px-2",
              active
                ? onDark
                  ? "bg-ivory text-petrol-deep"
                  : "text-ink underline decoration-terracotta decoration-[3px] underline-offset-[6px]"
                : onDark
                  ? "text-ivory/80 hover:text-ivory"
                  : "text-slate hover:text-ink",
            )}
          >
            {onDark ? LOCALE_NAMES[code] : code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

function NavTrigger({
  open,
  active,
  controls,
  onClick,
  children,
}: {
  open: boolean;
  active: boolean;
  controls: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors xl:px-3.5",
        open ? "bg-petrol text-ivory" : "text-ink hover:bg-linen",
        active && !open && "text-accent",
      )}
    >
      {children}
      <ChevronDown
        className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
        strokeWidth={2}
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * "Book my plan" is shown in full only on wide screens and only where it is
 * short enough (en, pl) to sit beside the navigation; longer translations and
 * narrower screens show "Book", with the full name kept for screen readers.
 */
const BOOK_PLAN_FITS = 14;

export function Header() {
  const pathname = usePathname() ?? "";
  const { locale, messages, buildLocalizedPath } = useLocale();
  const nav = getSiteCopy(locale).nav;
  const discover = getDiscoverCopy(locale);
  const journeys = getJourneysCopy(locale);
  const {
    preferredDepartureCity,
    setPreferredDepartureCity,
    savedTourSlugs,
    savedCollectionSlugs,
    tripDraft,
    isHydrated,
  } = useTravelPreferences();
  const today = useToday();
  // A plan in progress is what this visitor wants to book.
  const hasPlan =
    isHydrated &&
    today !== null &&
    tripDraft !== null &&
    !isPlanEmpty(tripDraft) &&
    tripDraft.end >= today;

  // Open state is tied to the path, so navigating always closes everything.
  const [panel, setPanel] = useState<{ key: PanelKey; path: string } | null>(
    null,
  );
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const openPanel = panel?.path === pathname ? panel.key : null;
  const isDrawerOpen = drawerPath === pathname;
  const closeDrawer = () => setDrawerPath(null);
  const closePanel = () => setPanel(null);
  const togglePanel = (key: PanelKey) =>
    setPanel(openPanel === key ? null : { key, path: pathname });

  const hubs = getLocalizedDepartureHubs(locale);
  const city = getDepartureHubMeta(preferredDepartureCity, locale) ?? hubs[0];
  const groups = getExcursionGroups(nav, locale);
  const savedCount = isHydrated
    ? savedTourSlugs.length + savedCollectionSlugs.length
    : 0;

  useScrollLock(isDrawerOpen);
  useFocusTrap(drawerRef, isDrawerOpen, {
    onEscape: closeDrawer,
    initialFocusRef: drawerCloseRef,
  });

  useEffect(() => {
    if (!openPanel) return;
    const onPointer = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setPanel(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [openPanel]);

  const isActive = (href: string) => {
    const base = buildLocalizedPath(href.split("?")[0]);
    return pathname === base || pathname.startsWith(`${base}/`);
  };

  const plainLinks = [
    { href: "/build-your-trip", label: nav.plan },
    { href: "/vip", label: nav.vip },
    { href: "/about", label: nav.about },
  ];

  return (
    <>
      <header
        ref={headerRef}
        className="no-print sticky top-0 z-40 bg-ivory pt-safe"
      >
        <div className="page-shell flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-3 lg:h-[4.75rem]">
          <LocaleLink
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center"
          >
            <BrandLogo stacked className="text-[1.2rem] min-[25rem]:text-[1.3rem] lg:text-[1.45rem]" />
          </LocaleLink>

          <nav
            aria-label={
              tx(locale, "Primary navigation", "Główna nawigacja")
            }
            className="hidden items-center gap-0.5 lg:flex"
          >
            <NavTrigger
              open={openPanel === "excursions"}
              active={isActive("/tours") || isActive("/experiences")}
              controls="nav-panel-excursions"
              onClick={() => togglePanel("excursions")}
            >
              {nav.excursions}
            </NavTrigger>
            <NavTrigger
              open={openPanel === "stay"}
              active={isActive("/destinations")}
              controls="nav-panel-stay"
              onClick={() => togglePanel("stay")}
            >
              {nav.stay}
            </NavTrigger>
            <NavTrigger
              open={openPanel === "journeys"}
              active={isActive("/circuits") || isActive("/tailor-made")}
              controls="nav-panel-journeys"
              onClick={() => togglePanel("journeys")}
            >
              {journeys.nav.circuits}
            </NavTrigger>
            {plainLinks.map((link) => (
              <LocaleLink
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors hover:bg-linen xl:px-3.5",
                  isActive(link.href) ? "text-accent" : "text-ink",
                  // The footer has it too; booking matters more at this width.
                  link.href === "/about" && "max-xl:hidden",
                )}
              >
                {link.label}
              </LocaleLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* On the narrowest phones the language list is in the menu drawer. */}
            <LanguageMenu testId="lang-switcher-desktop" className="max-[21.5rem]:hidden" />
            <LocaleLink
              href="/saved"
              aria-label={`${nav.saved} (${savedCount})`}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-linen max-[26.5rem]:hidden"
            >
              <Heart
                className={cn(
                  "h-5 w-5",
                  savedCount > 0 && "fill-terracotta text-terracotta",
                )}
                strokeWidth={2}
              />
              {savedCount > 0 && (
                <span className="absolute right-0 top-0.5 min-w-5 rounded-full bg-petrol px-1 text-center text-[11px] font-bold leading-5 text-ivory">
                  {savedCount}
                </span>
              )}
            </LocaleLink>
            <LocaleLink
              href="/booking/manage"
              className={cn(
                buttonVariants({ variant: "petrol", size: "sm" }),
                "hidden px-4 text-sm xl:inline-flex",
              )}
            >
              {nav.bookings}
            </LocaleLink>
            <LocaleLink
              href={hasPlan ? "/build-your-trip?request=1" : "/tours"}
              data-testid="header-book"
              // The short label is part of the full name, so speech input still finds it.
              aria-label={hasPlan ? nav.bookPlan : undefined}
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "min-h-11 whitespace-nowrap px-3 text-[15px] min-[25rem]:px-4 lg:min-h-10",
              )}
            >
              {hasPlan && nav.bookPlan.length <= BOOK_PLAN_FITS ? (
                <>
                  <span className="hidden xl:inline">{nav.bookPlan}</span>
                  <span className="xl:hidden">{nav.book}</span>
                </>
              ) : (
                nav.book
              )}
            </LocaleLink>
            <button
              type="button"
              onClick={() => setDrawerPath(pathname)}
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={messages.nav.openMenu}
              className="inline-flex h-11 w-11 -mr-2 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-linen lg:hidden"
            >
              <Menu className="h-6 w-6" strokeWidth={2} />
            </button>
          </div>
        </div>

        {openPanel && (
          <div className="absolute inset-x-0 top-full hidden lg:block">
            <div className="page-shell">
              <div className="on-dark rounded-b-[2rem] rounded-t-xl bg-petrol p-8 text-ivory shadow-[0_30px_60px_-30px_rgba(4,42,48,0.7)] xl:p-10">
                {openPanel === "excursions" ? (
                  <div
                    id="nav-panel-excursions"
                    className="grid grid-cols-[1fr_1fr_1.35fr] gap-10"
                  >
                    {groups.map((group) => (
                      <div key={group.title}>
                        <p className="text-sm text-aqua">{group.title}</p>
                        <ul className="mt-3 space-y-1">
                          {group.links.map((link) => (
                            <li key={link.href}>
                              <LocaleLink
                                href={link.href}
                                onClick={closePanel}
                                className="inline-block py-1 text-[1.35rem] font-bold leading-tight tracking-[-0.03em] transition-colors hover:text-accent"
                              >
                                {link.label}
                              </LocaleLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <LocaleLink
                      href="/summer"
                      onClick={closePanel}
                      className="group relative block min-h-60 overflow-hidden rounded-2xl"
                    >
                      <Image
                        src="/images/places/sidi-bou-said-door.webp"
                        alt=""
                        fill
                        sizes="480px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-petrol-deep/85 via-petrol-deep/10 to-transparent" />
                      <span className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-2xl font-extrabold leading-none tracking-[-0.04em]">
                        {nav.summer}
                        <ArrowRight className="h-6 w-6 shrink-0" />
                      </span>
                    </LocaleLink>
                    <div className="col-span-3 flex flex-wrap gap-x-8 gap-y-2 border-t border-ivory/20 pt-5 font-semibold">
                      <LocaleLink
                        href="/tours"
                        onClick={closePanel}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        {nav.all} <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                      <LocaleLink
                        href="/collections"
                        onClick={closePanel}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        {nav.collections} <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                      <LocaleLink
                        href="/packages"
                        onClick={closePanel}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        {getPackagesCopy(locale).eyebrow} <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                      <LocaleLink
                        href="/map"
                        onClick={closePanel}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        {discover.mapPage.metaTitle}{" "}
                        <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                      <LocaleLink
                        href="/guide"
                        onClick={closePanel}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        {discover.guide.nav} <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                    </div>
                  </div>
                ) : openPanel === "journeys" ? (
                  <div
                    id="nav-panel-journeys"
                    className="grid grid-cols-[1fr_1.5fr] gap-12"
                  >
                    <div>
                      <p className="max-w-sm text-lg leading-snug">
                        {journeys.split.journeyBody}
                      </p>
                      <ul className="mt-5 space-y-1">
                        {[
                          { href: "/circuits", label: journeys.nav.circuitsLong },
                          { href: "/tailor-made", label: journeys.nav.tailorMade },
                          { href: "/tailor-made?format=vip#request", label: journeys.nav.vip },
                          { href: "/sahara", label: nav.sahara },
                        ].map((link) => (
                          <li key={link.href}>
                            <LocaleLink
                              href={link.href}
                              onClick={closePanel}
                              className="inline-block py-1 text-[1.5rem] font-bold leading-tight tracking-[-0.03em] transition-colors hover:text-accent"
                            >
                              {link.label}
                            </LocaleLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <LocaleLink
                      href="/circuits"
                      onClick={closePanel}
                      className="group relative block min-h-64 overflow-hidden rounded-2xl"
                    >
                      <Image
                        src="/images/places/chenini-village.webp"
                        alt=""
                        fill
                        sizes="720px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-petrol-deep/85 via-petrol-deep/10 to-transparent" />
                      <span className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-2xl font-extrabold leading-none tracking-[-0.04em]">
                        {journeys.split.journeyCta}
                        <ArrowRight className="h-6 w-6 shrink-0" />
                      </span>
                    </LocaleLink>
                  </div>
                ) : (
                  <div
                    id="nav-panel-stay"
                    className="grid grid-cols-[0.9fr_2fr] gap-12"
                  >
                    <div className="flex flex-col justify-between gap-6">
                      <div>
                        <p className="text-lg leading-snug">{nav.stayHint}</p>
                        <CountryList className="mt-6" />
                      </div>
                      <LocaleLink
                        href={`/destinations/${city.slug}`}
                        onClick={closePanel}
                        className={buttonVariants({
                          variant: "primary",
                          className: "self-start",
                        })}
                      >
                        {nav.stayOpen} {city.name}
                        <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                    </div>
                    <div>
                      <ul className="grid grid-cols-2 gap-x-10">
                        {hubs.map((hub) => {
                          const selected = hub.slug === city.slug;
                          return (
                            <li
                              key={hub.slug}
                              className="border-b border-ivory/20"
                            >
                              <button
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                  setPreferredDepartureCity(hub.slug)
                                }
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between py-3 text-left text-[1.7rem] font-extrabold leading-tight tracking-[-0.04em] transition-colors hover:text-accent",
                                  selected && "text-accent",
                                )}
                              >
                                {hub.name}
                                {selected && (
                                  <Check className="h-5 w-5" strokeWidth={3} />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <LocaleLink
                        href="/destinations"
                        onClick={closePanel}
                        className="mt-5 inline-flex items-center gap-2 font-semibold hover:text-accent"
                      >
                        {nav.stayAll} <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {isDrawerOpen && (
        <div
          id="mobile-nav-drawer"
          data-testid="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={tx(locale, "Navigation menu", "Menu nawigacji")}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="on-dark flex h-[100dvh] w-full flex-col bg-petrol pt-safe text-ivory focus:outline-none"
          >
            <div className="page-shell flex h-14 shrink-0 sm:h-16 items-center justify-between">
              <LocaleLink
                href="/"
                onClick={closeDrawer}
                className="inline-flex min-h-11 items-center"
              >
                <BrandLogo tone="light" className="text-[1.65rem]" />
              </LocaleLink>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={closeDrawer}
                aria-label={messages.nav.closeMenu}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-ivory text-petrol-deep"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <div className="page-shell min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8">
              <nav
                aria-label={
                  tx(locale, "Mobile navigation", "Nawigacja mobilna")
                }
              >
                <ul className="pt-3">
                  {[
                    { href: "/tours", label: nav.all },
                    { href: "/price-list", label: tx(locale, "Price list", "Cennik") },
                    { href: "/circuits", label: journeys.nav.circuits },
                    { href: "/build-your-trip", label: nav.plan },
                    { href: "/tailor-made", label: journeys.nav.tailorMade },
                    { href: "/vip", label: nav.vip },
                    { href: "/sahara", label: nav.sahara },
                    { href: "/summer", label: nav.summer },
                  ].map((link) => (
                    <li key={link.href}>
                      <LocaleLink
                        href={link.href}
                        onClick={closeDrawer}
                        className="block py-1.5 text-[clamp(1.7rem,7.8vw,2.4rem)] font-extrabold leading-[1.08] tracking-[-0.05em] active:text-accent"
                      >
                        {link.label}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>

                <p className="mt-8 text-sm text-aqua">{nav.stay}</p>
                <ul className="mt-1 grid grid-cols-2 gap-x-6">
                  {hubs.map((hub) => (
                    <li key={hub.slug} className="border-b border-ivory/20">
                      <LocaleLink
                        href={`/destinations/${hub.slug}`}
                        onClick={() => {
                          setPreferredDepartureCity(hub.slug);
                          closeDrawer();
                        }}
                        className={cn(
                          "flex min-h-12 items-center text-[17px] font-semibold",
                          hub.slug === city.slug && "text-accent",
                        )}
                      >
                        {hub.name}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>

                <ul className="mt-6 grid grid-cols-2 gap-x-6 text-ivory/90">
                  {[
                    { href: "/experiences", label: messages.nav.experiences },
                    { href: "/collections", label: nav.collections },
                    { href: "/packages", label: getPackagesCopy(locale).eyebrow },
                    { href: "/map", label: discover.mapPage.metaTitle },
                    { href: "/guide", label: discover.guide.nav },
                    { href: "/about", label: nav.about },
                    { href: "/contact", label: messages.nav.contact },
                    { href: "/booking/manage", label: nav.bookings },
                    { href: "/saved", label: `${nav.saved} (${savedCount})` },
                  ].map((link) => (
                    <li key={link.href}>
                      <LocaleLink
                        href={link.href}
                        onClick={closeDrawer}
                        className="flex min-h-11 items-center font-medium"
                      >
                        {link.label}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="page-shell flex shrink-0 items-center justify-between gap-3 border-t border-ivory/20 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              <LanguageSwitcher
                testId="lang-switcher-mobile"
                onDark
                onSwitched={closeDrawer}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Countries from the registry: the active one is selectable, others are planned. */
function CountryList({ className }: { className?: string }) {
  const { locale } = useLocale();
  const { preferredCountry, setPreferredCountry } = useTravelPreferences();
  const nav = getSiteCopy(locale).nav;
  return (
    <div className={className}>
      <p className="text-sm text-aqua">{nav.country}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        {getAllCountries().map((country) => {
          const { name } = getLocalizedCountryCopy(country, locale);
          if (country.status !== "active") {
            return (
              <li key={country.slug} className="text-ivory/65">
                {name} <span className="text-[13px]">({nav.planned})</span>
              </li>
            );
          }
          return (
            <li key={country.slug}>
              <button
                type="button"
                aria-pressed={preferredCountry === country.slug}
                onClick={() => setPreferredCountry(country.slug)}
                className="cursor-pointer font-bold underline decoration-terracotta decoration-2 underline-offset-4"
              >
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
