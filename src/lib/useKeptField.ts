import { useCallback, useState } from "react";

// Lives only in this tab's memory: gone on reload, never stored or sent.
const kept = new Map<string, string>();

/** What the guest typed about themselves: still there when a form opens again on another page. */
export function getKeptField(name: string): string {
  return kept.get(name) ?? "";
}
export function keepField(name: string, value: string): void {
  kept.set(name, value);
}
export function useKeptField(name: string): [string, (value: string) => void] {
  const [value, setValue] = useState(() => getKeptField(name));
  const set = useCallback(
    (next: string) => {
      keepField(name, next);
      setValue(next);
    },
    [name],
  );
  return [value, set];
}
