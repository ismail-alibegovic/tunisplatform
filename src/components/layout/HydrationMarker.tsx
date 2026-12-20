"use client";

import { useEffect } from "react";

/**
 * Marks the document once the page is interactive (`<html data-hydrated="true">`).
 * Rendered last in the body, so its effect runs after the page's own effects.
 * Browser tests wait for it before touching controls that need JavaScript.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);
  return null;
}
