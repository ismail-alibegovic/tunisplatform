"use client";

import dynamic from "next/dynamic";
import type { DepartureCity } from "@/types/domain";

const HomeDiscoveryMapInner = dynamic(
  () =>
    import("@/components/home/HomeDiscoveryMapInner").then(
      (mod) => mod.HomeDiscoveryMapInner,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 h-[440px] rounded-[4px] border border-sand bg-ivory p-5 animate-pulse" />
        <div className="lg:col-span-7 h-[440px] rounded-[4px] border border-sand bg-linen animate-pulse" />
      </div>
    ),
  },
);

export interface HomeDiscoveryMapProps {
  cities: DepartureCity[];
  tourCountsByCity: Record<string, number>;
}

export function HomeDiscoveryMap(props: HomeDiscoveryMapProps) {
  return <HomeDiscoveryMapInner {...props} />;
}
