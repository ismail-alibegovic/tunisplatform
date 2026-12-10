"use client";

import dynamic from "next/dynamic";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";

const DestinationMapInner = dynamic(
  () => import("@/components/destinations/DestinationMapInner"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] sm:h-[420px] w-full items-center justify-center rounded-[4px] border border-sand bg-linen text-xs font-mono uppercase tracking-[0.1em] text-slate">
        Loading Tunisia coastal map…
      </div>
    ),
  },
);

export interface DestinationMapProps {
  center: [number, number];
  zoom?: number;
  markers: DestinationMapMarker[];
  heightClassName?: string;
}

export function DestinationMap(props: DestinationMapProps) {
  return (
    <div className="space-y-3">
      <DestinationMapInner {...props} />
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-terracotta" />
          Departure Hub
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-mediterranean" />
          Hotel Pickup Zone
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-olive" />
          Nearby Landmark
        </span>
        <span className="font-mono text-[11px] text-slate/85">
          Coordinates are approximate reference points for pickup orientation.
        </span>
      </div>
    </div>
  );
}
