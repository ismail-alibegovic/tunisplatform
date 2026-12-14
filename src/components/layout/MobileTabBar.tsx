"use client";

import { usePathname } from "next/navigation";
import { Compass, Heart, House, Map as MapIcon, Route } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";

/** Which tab a page belongs to. Pages outside all five light up none. */
const TABS = [
  { key: "home", href: "/", Icon: House, paths: [] },
  {
    key: "explore",
    href: "/tours",
    Icon: Compass,
    paths: ["/tours", "/experiences", "/collections", "/destinations", "/sahara", "/summer", "/vip", "/compare", "/guide"],
  },
  { key: "map", href: "/map", Icon: MapIcon, paths: ["/map"] },
  { key: "saved", href: "/saved", Icon: Heart, paths: ["/saved"] },
  {
    key: "trip",
    href: "/build-your-trip",
    Icon: Route,
    paths: ["/build-your-trip"],
  },
] as const;

/** Checkout keeps one clear way forward, so it has no tabs. */
const HIDDEN_ON = ["/checkout"];

export function MobileTabBar() {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).tabs;
  const { savedTourSlugs, savedCollectionSlugs, tripDraft, isHydrated } =
    useTravelPreferences();
  const path = usePathname().replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const within = (base: string) => path === base || path.startsWith(`${base}/`);

  if (HIDDEN_ON.some(within)) return null;

  const counts: Partial<Record<(typeof TABS)[number]["key"], number>> =
    isHydrated
      ? {
          saved: savedTourSlugs.length + savedCollectionSlugs.length,
          trip: (tripDraft?.trips.length ?? 0) + (tripDraft?.places.length ?? 0),
        }
      : {};

  return (
    <nav
      aria-label={copy.label}
      data-tab-bar
      data-testid="mobile-tab-bar"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
    >
      <ul className="mx-auto grid h-14 max-w-xl grid-cols-5 px-1">
        {TABS.map(({ key, href, Icon, paths }) => {
          const active = key === "home" ? path === "/" : paths.some(within);
          const count = counts[key] ?? 0;
          return (
            <li key={key} className="min-w-0">
              <LocaleLink
                href={href}
                data-testid={`tab-${key}`}
                aria-current={active ? "page" : undefined}
                aria-label={
                  count > 0
                    ? fill(copy.count, { label: copy[key], count })
                    : undefined
                }
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold leading-none transition-colors",
                  active ? "text-petrol" : "text-slate",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-[26%] top-0 h-[3px] rounded-b-full",
                    active && "bg-terracotta",
                  )}
                />
                <span className="relative">
                  <Icon
                    className="h-[1.35rem] w-[1.35rem]"
                    strokeWidth={active ? 2.4 : 1.9}
                    aria-hidden="true"
                  />
                  {count > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-petrol px-1 text-center text-[10px] font-bold leading-4 text-ivory">
                      {count}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{copy[key]}</span>
              </LocaleLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
