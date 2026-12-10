"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/Button";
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
  const hubMenuRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const isHubMenuOpen = openMenuPath === pathname;
  const isDrawerOpen = openDrawerPath === pathname;

  const setIsHubMenuOpen = (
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

  const activeHub =
    getDepartureHubMeta(preferredDepartureCity) ?? DEPARTURE_HUBS[0];
  const savedCount = isHydrated
    ? savedTourSlugs.length + savedCollectionSlugs.length
    : 0;

  useEffect(() => {
    if (!isHubMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        hubMenuRef.current &&
        !hubMenuRef.current.contains(event.target as Node)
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
  }, [isHubMenuOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      drawerCloseRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDrawerPath(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isDrawerOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 sm:h-[72px] max-w-7xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 xl:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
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

        {/* Desktop & Tablet Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
          {/* Departure Hub Quick Switcher */}
          <div className="relative" ref={hubMenuRef}>
            <button
              type="button"
              onClick={() => setIsHubMenuOpen((open) => !open)}
              aria-expanded={isHubMenuOpen}
              aria-haspopup="menu"
              aria-label={`Active departure hub: ${activeHub.name}. Switch departure city.`}
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-[3px] border border-sand bg-linen/70 px-1.5 sm:px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:bg-linen cursor-pointer"
            >
              <MapPin
                className="h-3.5 w-3.5 text-mediterranean shrink-0"
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline lg:hidden xl:inline text-slate">From</span>
              <span className="font-semibold text-charcoal max-w-[60px] sm:max-w-[84px] xl:max-w-[100px] truncate">
                {activeHub.name}
              </span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-slate transition-transform shrink-0",
                  isHubMenuOpen && "rotate-180",
                )}
                strokeWidth={1.75}
              />
            </button>

            {isHubMenuOpen && (
              <div
                role="menu"
                aria-label="Select departure hub"
                className="absolute right-0 mt-2 w-72 rounded-[4px] border border-sand bg-ivory p-2 shadow-sm"
              >
                <div className="border-b border-sand px-2.5 pb-2 pt-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                    Preferred Departure Hub
                  </p>
                  <p className="mt-0.5 text-xs text-slate">
                    Updates starting prices and pickup schedules across tours.
                  </p>
                </div>
                <div className="mt-1.5 space-y-0.5">
                  {DEPARTURE_HUBS.map((hub) => {
                    const selected = hub.slug === activeHub.slug;
                    return (
                      <button
                        key={hub.slug}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          setPreferredDepartureCity(hub.slug);
                          setIsHubMenuOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-[3px] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                          selected
                            ? "bg-linen text-charcoal font-semibold"
                            : "text-charcoal/85 hover:bg-linen/70",
                        )}
                      >
                        <span>
                          <span className="block">{hub.name}</span>
                          <span className="block text-[11px] font-normal text-slate">
                            {hub.regionLabel}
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
                    href={`/destinations/${activeHub.slug}`}
                    onClick={() => setIsHubMenuOpen(false)}
                    className="text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    View {activeHub.name} hub guide →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Saved Wishlist Link */}
          <Link
            href="/saved"
            aria-label={`Saved excursions (${savedCount})`}
            className="inline-flex h-8 items-center gap-1 sm:gap-1.5 rounded-[3px] border border-sand bg-ivory px-2 sm:px-2.5 text-xs font-medium text-charcoal transition-colors hover:bg-linen"
          >
            <Heart
              className={cn(
                "h-3.5 w-3.5",
                savedCount > 0 ? "fill-terracotta text-terracotta" : "text-charcoal",
              )}
              strokeWidth={1.75}
            />
            <span className="font-mono text-[11px]">{savedCount}</span>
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

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal transition-colors hover:bg-linen lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {isDrawerOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
        >
          <div
            className="fixed inset-0 bg-charcoal/50"
            aria-hidden="true"
            onClick={() => setIsDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-[340px] flex-col overflow-y-auto border-l border-sand bg-ivory p-5 text-charcoal">
            <div className="flex items-center justify-between border-b border-sand pb-4">
              <Link href="/" onClick={() => setIsDrawerOpen(false)}>
                <BrandLogo variant="compact" tone="dark" />
              </Link>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Active Departure Hub inside Mobile Drawer */}
            <div className="mt-4 rounded-[4px] border border-sand bg-linen/70 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                Active Departure Hub
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {DEPARTURE_HUBS.map((hub) => {
                  const selected = hub.slug === activeHub.slug;
                  return (
                    <button
                      key={hub.slug}
                      type="button"
                      onClick={() => setPreferredDepartureCity(hub.slug)}
                      className={cn(
                        "rounded-[3px] border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                        selected
                          ? "border-terracotta bg-ivory font-semibold text-charcoal"
                          : "border-sand/80 bg-ivory/60 text-slate hover:text-charcoal",
                      )}
                    >
                      {hub.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Links */}
            <nav aria-label="Mobile navigation" className="mt-5 flex-1">
              <ul className="divide-y divide-sand border-y border-sand">
                {HEADER_NAV_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs text-slate">→</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/build-your-trip"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                  >
                    <span>Private & Custom Quote</span>
                    <span className="text-xs text-slate">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/booking/manage"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                  >
                    <span>Manage My Bookings</span>
                    <span className="text-xs text-slate">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/saved"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                  >
                    <span>Saved Wishlist</span>
                    <span className="font-mono text-xs text-terracotta">
                      {savedCount}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                  >
                    <span>About & Operations</span>
                    <span className="text-xs text-slate">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-charcoal hover:text-terracotta"
                  >
                    <span>Contact Concierge</span>
                    <span className="text-xs text-slate">→</span>
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="mt-5 pt-2">
              <Link
                href="/tours"
                onClick={() => setIsDrawerOpen(false)}
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "w-full",
                })}
              >
                Explore All Excursions
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
