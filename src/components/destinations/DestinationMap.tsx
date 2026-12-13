"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import { useLocale } from "@/context/LocaleContext";

function MapLoadingFallback() {
  const { locale } = useLocale();
  return (
    <div className="flex h-full w-full items-center justify-center rounded-[4px] border border-sand bg-linen px-4 text-center text-xs font-mono uppercase tracking-[0.1em] text-slate">
      {locale === "pl"
        ? "Ładowanie mapy wybrzeża Tunezji…"
        : "Loading Tunisia coastal map…"}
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
  const isPl = locale === "pl";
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px] bg-terracotta" />
          {isPl ? "Miasto wyjazdu" : "Departure City"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px] bg-mediterranean" />
          {isPl ? "Strefa odbioru z hotelu" : "Hotel Pickup Area"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px] bg-olive" />
          {isPl ? "Atrakcja / przystanek w pobliżu" : "Nearby Attraction / Stop"}
        </span>
        <span className="font-mono text-[11px] text-slate/85 leading-snug">
          {isPl
            ? "Współrzędne są orientacyjnymi punktami odniesienia dla odbioru."
            : "Coordinates are approximate reference points for pickup orientation."}
        </span>
      </div>
    </div>
  );
}
