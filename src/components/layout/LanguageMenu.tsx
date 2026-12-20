"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { ACTIVE_LOCALES, LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";

/**
 * The header's language choice: a globe, the current code and a small
 * chevron. The menu lists every language in its own name, marks the current
 * one, and switches to the same page with its query and anchor kept (saved
 * trips, comparisons and the planner live in the browser and stay as they are).
 *
 * Keyboard: Enter, Space or the arrow keys open it on the current language;
 * the arrows, Home and End move; a letter jumps to the language it starts;
 * Escape closes and returns to the button; Tab closes and moves on.
 */
export function LanguageMenu({
  testId,
  className,
}: {
  testId: string;
  className?: string;
}) {
  const { locale, messages, switchLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const label = messages.nav.switchLanguageLabel;
  const current = LOCALE_REGISTRY[locale];

  const focusItem = (index: number) => {
    const count = ACTIVE_LOCALES.length;
    itemRefs.current[((index % count) + count) % count]?.focus();
  };

  const openMenu = (index = ACTIVE_LOCALES.indexOf(locale)) => {
    setOpen(true);
    // The items exist after this render.
    requestAnimationFrame(() => focusItem(index));
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const choose = (code: ActiveLocale) => {
    close(true);
    switchLocale(code);
  };

  const onButtonKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    // Tab before focus has moved into the menu still closes it.
    if (event.key === "Tab" && open) setOpen(false);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(
        event.key === "ArrowUp" ? ACTIVE_LOCALES.length - 1 : ACTIVE_LOCALES.indexOf(locale),
      );
    }
  };

  const onMenuKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const index = itemRefs.current.findIndex((el) => el === document.activeElement);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusItem(index + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusItem(index - 1);
        break;
      case "Home":
        event.preventDefault();
        focusItem(0);
        break;
      case "End":
        event.preventDefault();
        focusItem(ACTIVE_LOCALES.length - 1);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (event.key.length === 1 && /\p{L}/u.test(event.key)) {
          const letter = event.key.toLocaleLowerCase();
          const order = ACTIVE_LOCALES.map((_, i) => (index + 1 + i) % ACTIVE_LOCALES.length);
          const hit = order.find((i) =>
            LOCALE_REGISTRY[ACTIVE_LOCALES[i]].nativeName.toLocaleLowerCase().startsWith(letter),
          );
          if (hit !== undefined) focusItem(hit);
        }
    }
  };

  return (
    <div
      ref={rootRef}
      data-testid={testId}
      className={cn("relative", className)}
      // Whatever moves focus out of the button and its menu closes the menu.
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        data-testid={`${testId}-button`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${label}: ${current.nativeName}`}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onButtonKey}
        className={cn(
          "inline-flex h-11 cursor-pointer items-center gap-1 rounded-full px-1.5 text-sm min-[25rem]:px-2.5 font-bold text-ink transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrol lg:h-9",
          open && "bg-linen",
        )}
      >
        <Globe className="h-4 w-4 shrink-0" aria-hidden />
        <span className="w-[2ch] text-center tabular-nums" aria-hidden>
          {current.shortLabel}
        </span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 shrink-0 text-slate transition-transform max-[25rem]:hidden", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full z-[70] mt-2 w-max min-w-[11.5rem] rounded-2xl border border-ink/10 bg-paper p-1.5 shadow-[0_18px_40px_-18px_rgba(20,30,40,0.45)]"
        >
          {ACTIVE_LOCALES.map((code, index) => {
            const entry = LOCALE_REGISTRY[code];
            const active = code === locale;
            return (
              <li key={code} role="none">
                <button
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  lang={code}
                  tabIndex={-1}
                  data-testid={`lang-option-${code}`}
                  onClick={() => choose(code)}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15px] transition-colors hover:bg-linen focus-visible:bg-linen focus-visible:outline-none lg:min-h-10",
                    active ? "font-bold text-ink" : "font-medium text-slate",
                  )}
                >
                  <span className="w-[2ch] text-[13px] font-bold tabular-nums text-slate" aria-hidden>
                    {entry.shortLabel}
                  </span>
                  <span className="flex-1">{entry.nativeName}</span>
                  <Check
                    className={cn("h-4 w-4 shrink-0 text-petrol", !active && "invisible")}
                    aria-hidden
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
