"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";

function MapLoadingFallback() {
  const { locale } = useLocale();
  return (
    <div className="flex h-full w-full items-center justify-center rounded-[1.5rem] bg-linen px-4 text-center text-[15px] text-slate">
      {tx(locale, "Loading the map…", "Ładowanie mapy…")}
    </div>
  );
}

const DestinationMapInner = dynamic(
  () => import("@/components/destinations/DestinationMapInner"),
  {
    ssr: false,
    loading: () => <MapLoadingFallback />,
  },
);

export interface DestinationMapProps {
  center: [number, number];
  zoom?: number;
  markers: DestinationMapMarker[];
  heightClassName?: string;
}

export function DestinationMap({
  heightClassName = "h-[300px] sm:h-[420px]",
  ...rest
}: DestinationMapProps) {
  const { locale } = useLocale();
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el || shouldMount || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div className="space-y-3">
      <div ref={hostRef} className={`w-full ${heightClassName}`}>
        {shouldMount ? (
          <DestinationMapInner {...rest} heightClassName="h-full" />
        ) : (
          <MapLoadingFallback />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 shrink-0 rounded-full bg-terracotta" />
          {tx(locale, "Departure town", "Miasto wyjazdu")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 shrink-0 rounded-full bg-petrol" />
          {tx(locale, "Hotel pickup area", "Strefa odbioru z hotelu")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 shrink-0 rounded-full border-2 border-petrol bg-ivory" />
          {tx(locale, "Place nearby", "Miejsce w pobliżu")}
        </span>
        <span className="basis-full leading-snug">
          {tx(locale, "Positions are approximate.", "Położenie jest przybliżone.")}
        </span>
      </div>
    </div>
  );
}
