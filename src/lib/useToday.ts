import { useSyncExternalStore } from "react";
import { toIsoDateString } from "@/lib/utils";

const subscribe = () => () => {};

/** Today's ISO date, or null in the prerendered page, which may be days old. */
export function useToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => toIsoDateString(new Date()),
    () => null,
  );
}
