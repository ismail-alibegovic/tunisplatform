import { useEffect, useRef } from "react";
import {
  LOCALE_SWITCH_EVENT,
  type LocaleSwitchDetail,
} from "@/context/LocaleContext";

/**
 * Keeps choices made on this page when the language changes: each value that
 * is not null is written to the next page's query, which the page reads back
 * as it does links from the homepage and the catalogue. An empty value takes
 * the key out, so a choice undone on the page does not come back.
 */
export function useLocaleSwitchCarry(values: Record<string, string | null>): void {
  const latest = useRef(values);
  useEffect(() => {
    latest.current = values;
  });
  useEffect(() => {
    const onSwitch = (event: Event) => {
      const { params } = (event as CustomEvent<LocaleSwitchDetail>).detail;
      for (const [key, value] of Object.entries(latest.current)) {
        if (value === "") params.delete(key);
        else if (value !== null) params.set(key, value);
      }
    };
    window.addEventListener(LOCALE_SWITCH_EVENT, onSwitch);
    return () => window.removeEventListener(LOCALE_SWITCH_EVENT, onSwitch);
  }, []);
}
