"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useScrollLock } from "@/components/ui/useScrollLock";
import {
  DEPARTURE_HUBS,
  getDepartureHubMeta,
} from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { cn } from "@/lib/utils";

const HEADER_NAV_LINKS = [
  { label: "Explore Tours", href: "/tours" },
  { label: "Destinations", href: "/destinations" },
  { label: "Experiences", href: "/experiences" },
  { label: "Sahara", href: "/sahara" },
  { label: "Collections", href: "/collections" },
  { label: "Build Your Trip", href: "/build-your-trip" },
] as const;

const MOBILE_PRIMARY_LINKS = [
  { label: "Explore Tours", href: "/tours", hint: "Full catalogue" },
  { label: "Experiences", href: "/experiences", hint: "By interest" },
  { label: "Sahara", href: "/sahara", hint: "Desert journeys" },
  { label: "Collections", href: "/collections", hint: "Curated edits" },
  { label: "Build Your Trip", href: "/build-your-trip", hint: "Private & custom" },
] as const;

export function Header() {
  const pathname = usePathname();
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

  const activeCity =
    getDepartureHubMeta(preferredDepartureCity) ?? DEPARTURE_HUBS[0];
  const savedCount = isHydrated
    ? savedTourSlugs.length + savedCollectionSlugs.length
    : 0;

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

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-xs pt-safe">
      <div className="mx-auto flex h-14 sm:h-16 lg:h-[72px] max-w-7xl items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 xl:px-8">
        {/* Brand */}
        <Link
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
        </Link>

        {/* Desktop Primary Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-2.5 xl:gap-5"
        >
          {HEADER_NAV_LINKS.map((item) => {
            const basePath = item.href.split("?")[0];
            const isActive =
              item.href === "/tours"
                ? pathname === "/tours"
                : pathname === basePath || pathname.startsWith(`${basePath}/`);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "whitespace-nowrap text-[12px] xl:text-[13px] font-medium tracking-[0.01em] transition-colors",
                  isActive
                    ? "text-terracotta underline decoration-terracotta/50 underline-offset-4"
                    : "text-charcoal/85 hover:text-terracotta",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Utility Controls */}
        <div className="flex items-center gap-2 xl:gap-2.5 shrink-0">
          {/* Departure City Quick Switcher (sm+ / desktop; mobile uses drawer) */}
          <div className="relative hidden sm:block" ref={cityMenuRef}>
            <button
              type="button"
              onClick={() => setIsCityMenuOpen((open) => !open)}
              aria-expanded={isCityMenuOpen}
              aria-haspopup="menu"
              aria-label={`Active departure city: ${activeCity.name}. Switch departure city.`}
              className="inline-flex min-h-11 lg:min-h-0 items-center gap-1.5 rounded-[3px] border border-sand bg-linen/70 px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:bg-linen cursor-pointer"
            >
              <MapPin
                className="h-3.5 w-3.5 text-mediterranean shrink-0"
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline lg:hidden xl:inline text-slate">
                From
              </span>
              <span className="font-semibold text-charcoal max-w-[84px] xl:max-w-[100px] truncate">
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
                aria-label="Select departure city"
                className="absolute right-0 mt-2 w-72 rounded-[4px] border border-sand bg-ivory p-2 shadow-sm"
              >
                <div className="border-b border-sand px-2.5 pb-2 pt-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    Preferred Departure City
                  </p>
                  <p className="mt-0.5 text-xs text-slate">
                    Updates starting prices and pickup schedules across tours.
                  </p>
                </div>
                <div className="mt-1.5 space-y-0.5">
                  {DEPARTURE_HUBS.map((city) => {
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
                  <Link
                    href={`/destinations/${activeCity.slug}`}
                    onClick={() => setIsCityMenuOpen(false)}
                    className="text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    Tours from {activeCity.name} →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Saved Wishlist Link — always reachable, 44px target on mobile */}
          <Link
            href="/saved"
            aria-label={`Saved excursions (${savedCount})`}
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
          </Link>

          {/* Manage Booking (Desktop) */}
          <Link
            href="/booking/manage"
            className="hidden sm:inline-flex whitespace-nowrap text-xs font-semibold text-charcoal/85 hover:text-terracotta px-1.5 py-1.5"
          >
            <span className="xl:hidden">Bookings</span>
            <span className="hidden xl:inline">Manage Booking</span>
          </Link>

          {/* Book CTA (Desktop) */}
          <Link
            href="/tours"
            className={cn(
              buttonVariants({ variant: "primary", size: "sm" }),
              "hidden md:inline-flex",
            )}
          >
            Book
          </Link>

          {/* Mobile Drawer Trigger — guaranteed 44x44px target */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Open navigation menu"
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
          aria-label="Navigation menu"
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
              <Link
                href="/"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex min-h-11 items-center"
              >
                <BrandLogo
                  variant="compact"
                  tone="dark"
                  className="gap-2 [&>svg]:h-6 [&>svg]:w-6 [&>span]:text-base"
                />
              </Link>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal transition-colors hover:bg-linen-deep cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Scrollable Editorial Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              {/* Departure City Switcher */}
              <section
                aria-label="Preferred departure city"
                className="rounded-[4px] border border-sand bg-linen/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    <MapPin
                      className="h-3.5 w-3.5 text-mediterranean"
                      strokeWidth={1.75}
                    />
                    Departure City
                  </p>
                  <span className="text-xs font-semibold text-charcoal">
                    {activeCity.name}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {DEPARTURE_HUBS.map((city) => {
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
              <nav aria-label="Mobile navigation" className="mt-5 space-y-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate px-1 mb-1.5">
                    Explore Tunisia
                  </p>
                  <ul className="divide-y divide-sand border-y border-sand">
                    {MOBILE_PRIMARY_LINKS.map((item) => {
                      const isActive =
                        item.href === "/tours"
                          ? pathname === "/tours"
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setIsDrawerOpen(false)}
                            className={cn(
                              "flex min-h-12 items-center justify-between gap-3 py-2.5 px-1 transition-colors",
                              isActive
                                ? "text-terracotta"
                                : "text-charcoal hover:text-terracotta",
                            )}
                          >
                            <span className="font-serif text-[1.0625rem] font-medium">
                              {item.label}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate">
                              <span>{item.hint}</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                strokeWidth={1.75}
                              />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Destinations — 6 Departure Cities with Monastir First */}
                <div>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate">
                      Departure Cities
                    </p>
                    <Link
                      href="/destinations"
                      onClick={() => setIsDrawerOpen(false)}
                      className="inline-flex min-h-11 items-center text-xs font-semibold text-mediterranean hover:text-terracotta"
                    >
                      All cities →
                    </Link>
                  </div>
                  <ul className="grid grid-cols-2 gap-2">
                    {DEPARTURE_HUBS.map((city) => {
                      const href = `/destinations/${city.slug}`;
                      const isActive = pathname === href;
                      return (
                        <li key={city.slug}>
                          <Link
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
                                Primary city
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Traveller Utilities */}
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate px-1 mb-1.5">
                    Your Journey
                  </p>
                  <ul className="divide-y divide-sand border-y border-sand">
                    <li>
                      <Link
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
                          <span>Saved</span>
                        </span>
                        <span className="font-mono text-xs font-semibold text-terracotta">
                          {savedCount}
                        </span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/booking/manage"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>Manage Booking</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/contact"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>Contact</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/about"
                        onClick={() => setIsDrawerOpen(false)}
                        className="flex min-h-12 items-center justify-between py-2.5 px-1 text-sm font-medium text-charcoal hover:text-terracotta"
                      >
                        <span>About & Operations</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-slate"
                          strokeWidth={1.75}
                        />
                      </Link>
                    </li>
                  </ul>
                </div>
              </nav>
            </div>

            {/* Sticky Bottom CTA respecting safe-area */}
            <div className="shrink-0 border-t border-sand bg-ivory px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <Link
                href="/tours"
                onClick={() => setIsDrawerOpen(false)}
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "w-full",
                })}
              >
                Book an Excursion
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
