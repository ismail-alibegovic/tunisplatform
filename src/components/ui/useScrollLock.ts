"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedScrollY = 0;

/**
 * iOS Safari-safe body scroll lock with reference counting so nested
 * modals/drawers/sheets don't prematurely unlock scrolling.
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    const html = document.documentElement;
    const body = document.body;

    if (lockCount === 0) {
      savedScrollY = window.scrollY || window.pageYOffset || 0;
      const scrollbarWidth = window.innerWidth - html.clientWidth;

      html.classList.add("scroll-lock");
      body.classList.add("scroll-lock");
      body.style.top = `-${savedScrollY}px`;
      if (scrollbarWidth > 0) {
        body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        html.classList.remove("scroll-lock");
        body.classList.remove("scroll-lock");
        body.style.top = "";
        body.style.paddingRight = "";
        window.scrollTo({ top: savedScrollY, behavior: "instant" });
      }
    };
  }, [active]);
}
