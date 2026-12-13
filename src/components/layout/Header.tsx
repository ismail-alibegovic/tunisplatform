"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Globe,
  Heart,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useScrollLock } from "@/components/ui/useScrollLock";
import { ACTIVE_LOCALES, type ActiveLocale } from "@/config/locales";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { cn } from "@/lib/utils";

interface NavItemConfig {
  key: string;
  href: string;
  label: string;
  isVip?: boolean;
}

function LanguageSwitcher({
  locale,
  onSelect,
  testId,
  variant = "desktop",
  label,
}: {
  locale: ActiveLocale;
  onSelect: (next: ActiveLocale) => void;
  testId: string;
  variant?: "desktop" | "mobile";
  label: string;
}) {
  if (variant === "mobile") {
    return (
      <div
        data-testid={testId}
        role="group"
        aria-label={label}
        className="grid grid-cols-2 gap-1.5"
      >
        {ACTIVE_LOCALES.map((code) => {
          const active = locale === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => onSelect(code)}
              aria-pressed={active}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-[3px] border px-3 py-2 text-xs font-semibold tracking-[0.04em] transition-colors cursor-pointer",
                active
                  ? "border-mediterranean bg-mediterranean text-ivory"
                  : "border-sand bg-ivory text-charcoal hover:bg-linen",
              )}
            >
              <span className="font-mono uppercase">{code}</span>
              <span className="font-normal opacity-90">
                {code === "en" ? "English" : "Polski"}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      data-testid={testId}
      role="group"
      aria-label={label}
      className="hidden sm:inline-flex items-center rounded-[3px] border border-sand bg-linen/70 p-0.5"
    >
      {ACTIVE_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onSelect(code)}
            aria-pressed={active}
            aria-label={code === "en" ? "English" : "Polski"}
            className={cn(
              "inline-flex min-h-7 items-center justify-center rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer",
              active
                ? "bg-ivory text-charcoal shadow-[0_1px_1px_rgba(36,39,35,0.08)]"
                : "text-slate hover:text-charcoal",
            )}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

export function Header() {
  const pathname = usePathname() ?? "";
  const { locale, messages, switchLocale, buildLocalizedPath } = useLocale();
  const {
    preferredDepartureCity,
    setPreferredDepartureCity,
    savedTourSlugs,
    savedCollectionSlugs,
    isHydrated,
  } = useTravelPreferences();

  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [openDrawerPath, setOpenDrawerPath] = useState<string | null>(null);
  const [drawerEntered, setDrawerEntered] = useState(false);

  const cityMenuRef = useRef<HTMLDivElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const isCityMenuOpen = openMenuPath === pathname;
  const isDrawerOpen = openDrawerPath === pathname;

  const setIsCityMenuOpen = (
    next: boolean | ((prev: boolean) => boolean),
  ) => {
    setOpenMenuPath((prev) => {
      const currentlyOpen = prev === pathname;
      const shouldOpen =
        typeof next === "function" ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  };

  const setIsDrawerOpen = (
    next: boolean | ((prev: boolean) => boolean),
  ) => {
    setOpenDrawerPath((prev) => {
      const currentlyOpen = prev === pathname;
      const shouldOpen =
        typeof next === "function" ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  };

  const localizedHubs = getLocalizedDepartureHubs(locale);
  const activeCity =
    getDepartureHubMeta(preferredDepartureCity, locale) ?? localizedHubs[0];
  const savedCount = isHydrated
    ? savedTourSlugs.length + savedCollectionSlugs.length
    : 0;

  const headerNavLinks: NavItemConfig[] = [
    { key: "explore", href: "/tours", label: messages.nav.explore },
    {
      key: "destinations",
      href: "/destinations",
      label: messages.nav.destinations,
    },
    {
      key: "experiences",
      href: "/experiences",
      label: messages.nav.experiences,
    },
    { key: "sahara", href: "/sahara", label: messages.nav.sahara },
    { key: "vip", href: "/vip", label: messages.nav.vip, isVip: true },
    {
      key: "collections",
      href: "/collections",
      label: messages.nav.collections,
    },
    {
      key: "buildTrip",
      href: "/build-your-trip",
      label: messages.nav.buildTrip,
    },
  ];

  const mobilePrimaryLinks = [
    {
      href: "/tours",
      label: messages.nav.explore,
      hint: messages.nav.mobileHints.tours,
    },
    {
      href: "/experiences",
      label: messages.nav.experiences,
      hint: messages.nav.mobileHints.experiences,
    },
    {
      href: "/sahara",
      label: messages.nav.sahara,
      hint: messages.nav.mobileHints.sahara,
    },
    {
      href: "/vip",
      label: messages.nav.vip,
      hint: messages.nav.mobileHints.vip,
      isVip: true,
    },
    {
      href: "/collections",
      label: messages.nav.collections,
      hint: messages.nav.mobileHints.collections,
    },
    {
      href: "/build-your-trip",
      label: messages.nav.buildTrip,
      hint: messages.nav.mobileHints.buildTrip,
    },
  ];

  useScrollLock(isDrawerOpen);
  useFocusTrap(drawerPanelRef, isDrawerOpen, {
    onEscape: () => setOpenDrawerPath(null),
    initialFocusRef: drawerCloseRef,
  });

  useEffect(() => {
    if (!isDrawerOpen) return;
    const raf = window.requestAnimationFrame(() => {
      setDrawerEntered(true);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      setDrawerEntered(false);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isCityMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        cityMenuRef.current &&
        !cityMenuRef.current.contains(event.target as Node)
      ) {
        setOpenMenuPath(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuPath(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCityMenuOpen]);

  const checkIsActive = (href: string) => {
    const localizedBase = buildLocalizedPath(href.split("?")[0]);
    if (href === "/tours") {
      return (
        pathname === localizedBase || pathname.startsWith(`${localizedBase}/`)
      );
    }
    return (
      pathname === localizedBase || pathname.startsWith(`${localizedBase}/`)
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-xs pt-safe">
        <div className="mx-auto flex h-14 sm:h-16 lg:h-[72px] max-w-7xl items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 xl:px-8">
          {/* Brand */}
          <LocaleLink
            href="/"
            className="inline-flex min-h-11 items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span className="xl:hidden">
              <BrandLogo
                variant="compact"
                tone="dark"
                className="gap-1.5 sm:gap-2 [&>svg]:h-6 [&>svg]:w-6 sm:[&>svg]:h-7 sm:[&>svg]:w-7 [&>span]:text-base sm:[&>span]:text-lg"
              />
            </span>
            <span className="hidden xl:inline-flex">
              <BrandLogo variant="horizontal" tone="dark" />
            </span>
          </LocaleLink>

          {/* Desktop Primary Navigation */}
          <nav
            aria-label={
              locale === "pl" ? "Główna nawigacja" : "Primary navigation"
            }
            className="hidden lg:flex items-center gap-2 xl:gap-4"
          >
            {headerNavLinks.map((item) => {
              const isActive = checkIsActive(item.href);

              if (item.isVip) {
                return (
                  <LocaleLink
                    key={item.key}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border px-2 py-0.5 text-[12px] xl:text-[13px] font-semibold tracking-[0.02em] transition-colors",
                      isActive
                        ? "border-terracotta/50 bg-terracotta/10 text-terracotta"
                        : "border-mediterranean/25 bg-mediterranean/[0.06] text-mediterranean hover:border-terracotta/40 hover:text-terracotta",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isActive ? "bg-terracotta" : "bg-mediterranean",
                      )}
                    />
                    <span>{item.label}</span>
                  </LocaleLink>
                );
              }

              return (
                <LocaleLink
                  key={item.key}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap text-[12px] xl:text-[13px] font-medium tracking-[0.01em] transition-colors",
                    isActive
                      ? "text-terracotta underline decoration-terracotta/50 underline-offset-4"
                      : "text-charcoal/85 hover:text-terracotta",
                  )}
                >
                  {item.label}
                </LocaleLink>
              );
            })}
          </nav>

          {/* Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            {/* Departure City Quick Switcher (sm+ / desktop; mobile uses drawer) */}
            <div className="relative hidden sm:block" ref={cityMenuRef}>
              <button
                type="button"
                onClick={() => setIsCityMenuOpen((open) => !open)}
                aria-expanded={isCityMenuOpen}
                aria-haspopup="menu"
                aria-label={`${messages.nav.activeDepartureCity}: ${activeCity.name}. ${messages.nav.switchDepartureCity}.`}
                className="inline-flex min-h-11 lg:min-h-8 items-center gap-1.5 rounded-[3px] border border-sand bg-linen/70 px-2 xl:px-2.5 py-1 text-xs font-medium text-charcoal transition-colors hover:bg-linen cursor-pointer"
              >
                <MapPin
                  className="h-3.5 w-3.5 text-mediterranean shrink-0"
                  strokeWidth={1.75}
                />
                <span className="hidden sm:inline lg:hidden xl:inline text-slate">
                  {messages.nav.fromPrefix}
                </span>
                <span className="font-semibold text-charcoal max-w-[74px] xl:max-w-[100px] truncate">
                  {activeCity.name}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-slate transition-transform shrink-0",
                    isCityMenuOpen && "rotate-180",
                  )}
                  strokeWidth={1.75}
                />
              </button>

              {isCityMenuOpen && (
                <div
                  role="menu"
                  aria-label={messages.nav.switchDepartureCity}
                  className="absolute right-0 mt-2 w-72 rounded-[4px] border border-sand bg-ivory p-2 shadow-sm"
                >
                  <div className="border-b border-sand px-2.5 pb-2 pt-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                      {messages.nav.preferredDepartureCity}
                    </p>
                    <p className="mt-0.5 text-xs text-slate">
                      {messages.nav.preferredDepartureHint}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {localizedHubs.map((city) => {
                      const selected = city.slug === activeCity.slug;
                      return (
                        <button
                          key={city.slug}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setPreferredDepartureCity(city.slug);
                            setIsCityMenuOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-[3px] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                            selected
                              ? "bg-linen text-charcoal font-semibold"
                              : "text-charcoal/85 hover:bg-linen/70",
                          )}
                        >
                          <span>
                            <span className="block">{city.name}</span>
                            <span className="block text-[11px] font-normal text-slate">
                              {city.regionLabel}
                            </span>
                          </span>
                          {selected && (
                            <Check
                              className="h-3.5 w-3.5 text-terracotta shrink-0"
                              strokeWidth={2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 border-t border-sand pt-2 px-2.5 pb-1">
                    <LocaleLink
                      href={`/destinations/${activeCity.slug}`}
                      onClick={() => setIsCityMenuOpen(false)}
                      className="text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      {messages.nav.toursFromCity} {activeCity.name} →
                    </LocaleLink>
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Language Switcher */}
            <LanguageSwitcher
              locale={locale}
              onSelect={switchLocale}
              testId="lang-switcher-desktop"
              variant="desktop"
              label={messages.nav.switchLanguageLabel}
            />

            {/* Saved Wishlist Link — always reachable, 44px target on mobile */}
            <LocaleLink
              href="/saved"
              aria-label={`${messages.nav.saved} (${savedCount})`}
              className="inline-flex h-11 min-w-11 lg:h-8 lg:min-w-0 items-center justify-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-2.5 text-xs font-medium text-charcoal transition-colors hover:bg-linen"
            >
              <Heart
                className={cn(
                  "h-4 w-4 lg:h-3.5 lg:w-3.5",
                  savedCount > 0
                    ? "fill-terracotta text-terracotta"
                    : "text-charcoal",
                )}
                strokeWidth={1.75}
              />
              <span className="font-mono text-xs lg:text-[11px]">
                {savedCount}
              </span>
            </LocaleLink>

            {/* Manage Booking (Desktop) */}
            <LocaleLink
              href="/booking/manage"
              className="hidden sm:inline-flex whitespace-nowrap text-xs font-semibold text-charcoal/85 hover:text-terracotta px-1 py-1.5"
            >
              <span className="xl:hidden">{messages.nav.bookingsShort}</span>
              <span className="hidden xl:inline">
                {messages.nav.manageBooking}
              </span>
            </LocaleLink>

            {/* Book CTA (Desktop) */}
            <LocaleLink
              href="/tours"
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "hidden md:inline-flex px-3",
              )}
            >
              {messages.nav.book}
            </LocaleLink>

            {/* Mobile Drawer Trigger — guaranteed 44x44px target */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={messages.nav.openMenu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal transition-colors hover:bg-linen lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Mobile Navigation Drawer (rendered as sibling so header backdrop-filter never clips fixed positioning) */}
      {isDrawerOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={
            locale === "pl" ? "Menu nawigacji" : "Navigation menu"
          }
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
        >
          {/* Backdrop */}
          <div
            className={cn(
              "fixed inset-0 bg-charcoal/55 transition-opacity duration-200",
              drawerEntered ? "opacity-100" : "opacity-0",
            )}
            aria-hidden="true"
            onClick={() => setIsDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <div
            ref={drawerPanelRef}
            tabIndex={-1}
            className={cn(
              "relative z-10 flex h-[100dvh] w-full max-w-[390px] flex-col border-l border-sand bg-ivory text-charcoal focus:outline-none transition-transform duration-200 ease-out pt-safe",
              drawerEntered ? "translate-x-0" : "translate-x-full",
            )}
          >
            {/* Top Bar */}
            <div className="flex shrink-0 items-center justify-between border-b border-sand px-4 py-3">
              <LocaleLink
                href="/"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex min-h-11 items-center"
              >
                <BrandLogo
                  variant="compact"
                  tone="dark"
                  className="gap-2 [&>svg]:h-6 [&>svg]:w-6 [&>span]:text-base"
                />
              </LocaleLink>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label={messages.nav.closeMenu}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal transition-colors hover:bg-linen-deep cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Scrollable Editorial Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
              {/* Mobile Language Switcher */}
              <section
                aria-label={messages.nav.switchLanguageLabel}
                className="rounded-[4px] border border-sand bg-linen/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    <Globe
                      className="h-3.5 w-3.5 text-mediterranean"
                      strokeWidth={1.75}
                    />
                    {messages.nav.languageLabel}
                  </p>
                  <span className="font-mono text-[11px] font-semibold uppercase text-mediterranean">
                    {locale.toUpperCase()}
                  </span>
                </div>
                <LanguageSwitcher
                  locale={locale}
                  onSelect={(next) => {
                    switchLocale(next);
                    setIsDrawerOpen(false);
                  }}
                  testId="lang-switcher-mobile"
                  variant="mobile"
                  label={messages.nav.switchLanguageLabel}
                />
              </section>

              {/* Departure City Switcher */}
              <section
                aria-label={messages.nav.preferredDepartureCity}
                className="rounded-[4px] border border-sand bg-linen/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    <MapPin
                      className="h-3.5 w-3.5 text-mediterranean"
                      strokeWidth={1.75}
                    />
                    {messages.common.departureHub}
                  </p>
                  <span className="text-xs font-semibold text-charcoal truncate">
                    {activeCity.name}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {localizedHubs.map((city) => {
                    const selected = city.slug === activeCity.slug;
                    return (
                      <button
                        key={city.slug}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPreferredDepartureCity(city.slug)}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-1.5 rounded-[3px] border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                          selected
                            ? "border-terracotta bg-ivory font-semibold text-charcoal"
                            : "border-sand/80 bg-ivory/65 text-slate hover:text-charcoal",
                        )}
                      >
                        <span className="truncate">{city.name}</span>
                        {selected && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-terracotta"
                            strokeWidth={2}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Primary Editorial Navigation */}
              <nav
                aria-label={
                  locale === "pl" ? "Nawigacja mobilna" : "Mobile navigation"
                }
                className="space-y-5"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate px-1 mb-1.5">
                    {messages.nav.exploreTunisia}
                  </p>
                  <ul className="divide-y divide-sand border-y border-sand">
                    {mobilePrimaryLinks.map((item) => {
                      const isActive = checkIsActive(item.href);
                      return (
                        <li key={item.href}>
                          <LocaleLink
                            href={item.href}
                            onClick={() => setIsDrawerOpen(false)}
                            className={cn(
                              "flex min-h-12 items-center justify-between gap-3 py-2.5 px-1 transition-colors",
                              isActive
                                ? "text-terracotta"
                                : item.isVip
                                  ? "text-mediterranean hover:text-terracotta"
                                  : "text-charcoal hover:text-terracotta",
                            )}
                          >
                            <span className="inline-flex items-center gap-2 font-serif text-[1.0625rem] font-medium">
                              {item.isVip && (
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 rounded-full bg-terracotta"
                                />
                              )}
                              <span>{item.label}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate shrink-0">
                              <span>{item.hint}</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                strokeWidth={1.75}
                              />
                            </span>
                          </LocaleLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Destinations — 6 Departure Cities with Monastir First */}
                <div>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate">
                      {messages.nav.departureCities}
                    </p>
                    <LocaleLink
                      href="/destinations"
                      onClick={() => setIsDrawerOpen(false)}
                      className="inline-flex min-h-11 items-center text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      {messages.nav.allCities} →
                    </LocaleLink>
                  </div>
                  <ul className="grid grid-cols-2 gap-2">
                    {localizedHubs.map((city) => {
                      const href = `/destinations/${city.slug}`;
                      const isActive = checkIsActive(href);
                      return (
                        <li key={city.slug}>
                          <LocaleLink
                            href={href}
                            onClick={() => setIsDrawerOpen(false)}
                            className={cn(
                              "flex min-h-11 flex-col justify-center rounded-[3px] border px-3 py-2 transition-colors",
                              isActive
                                ? "border-terracotta bg-linen text-terracotta"
                                : "border-sand bg-ivory hover:bg-linen/70 text-charcoal",
                            )}
                          >
                            <span className="text-sm font-medium leading-tight">
                              {city.name}
                            </span>
                            {city.isPrimary && (
                              <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
                                {messages.nav.primaryCity}
                              </span>
                            )}
                          </LocaleLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Traveller Utilities */}
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate px-1 mb-1.5">
                    {messages.nav.yourJourney}
                  </p>
                  <ul className="divide-y divide-sand border-y border-sand">
                    <li>
                      <LocaleLink
                        href="/saved"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              savedCount > 0
                                ? "fill-terracotta text-terracotta"
                                : "text-slate",
                            )}
                            strokeWidth={1.75}
                          />
                          <span>{messages.nav.saved}</span>
                        </span>
                        <span className="font-mono text-xs font-semibold text-terracotta">
                          {savedCount}
                        </span>
                      </LocaleLink>
                    </li>
                    <li>
                      <LocaleLink
                        href="/booking/manage"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>{messages.nav.manageBooking}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </LocaleLink>
                    </li>
                    <li>
                      <LocaleLink
                        href="/contact"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>{messages.nav.contact}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </LocaleLink>
                    </li>
                    <li>
                      <LocaleLink
                        href="/about"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>{messages.nav.aboutOperations}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </LocaleLink>
                    </li>
                  </ul>
                </div>
              </nav>
            </div>

            {/* Sticky Bottom CTA respecting safe-area */}
            <div className="shrink-0 border-t border-sand bg-ivory px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <LocaleLink
                href="/tours"
                onClick={() => setIsDrawerOpen(false)}
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "w-full",
                })}
              >
                {messages.nav.bookExcursion}
              </LocaleLink>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
