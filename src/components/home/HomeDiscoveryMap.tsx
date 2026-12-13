"use client";

import {
  TunisiaDiscoveryMap,
  type TunisiaDiscoveryMapProps,
} from "@/components/home/TunisiaDiscoveryMap";

export type HomeDiscoveryMapProps = TunisiaDiscoveryMapProps;

export function HomeDiscoveryMap(props: HomeDiscoveryMapProps) {
  return <TunisiaDiscoveryMap {...props} />;
}
