"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DepartureCity } from "@/types/domain";

function MapSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 h-[300px] sm:h-[400px] lg:h-[440px] rounded-[4px] border border-sand bg-ivory p-5 animate-pulse" />
      <div className="lg:col-span-7 h-[300px] sm:h-[400px] lg:h-[440px] rounded-[4px] border border-sand bg-linen animate-pulse" />
    </div>
  );
}

const HomeDiscoveryMapInner = dynamic(
  () =>
    import("@/components/home/HomeDiscoveryMapInner").then(
      (mod) => mod.HomeDiscoveryMapInner,
    ),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  },
);

export interface HomeDiscoveryMapProps {
  cities: DepartureCity[];
  tourCountsByCity: Record<string, number>;
}

export function HomeDiscoveryMap(props: HomeDiscoveryMapProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [shouldMount, setShouldMount] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const el = sentinelRef.current;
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
      { rootMargin: "250px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div ref={sentinelRef}>
      {shouldMount ? <HomeDiscoveryMapInner {...props} /> : <MapSkeleton />}
    </div>
  );
}
