import { useCallback, useSyncExternalStore } from "react";

const CHANGED = "discoveryourtrip:history-sheet";
const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(CHANGED, notify);
  };
};

/**
 * A sheet that is a step in the browser's history: Back on a phone closes the
 * sheet instead of leaving the page, and coming back to it opens it again.
 */
export function useHistorySheet(name: string): { isOpen: boolean; open: () => void; close: () => void } {
  const isOpen = useSyncExternalStore(
    subscribe,
    () => window.history.state?.[name] === true,
    () => false,
  );
  const open = useCallback(() => {
    if (window.history.state?.[name]) return;
    window.history.pushState({ ...window.history.state, [name]: true }, "");
    window.dispatchEvent(new Event(CHANGED));
  }, [name]);
  const close = useCallback(() => {
    if (window.history.state?.[name]) window.history.back();
  }, [name]);
  return { isOpen, open, close };
}
