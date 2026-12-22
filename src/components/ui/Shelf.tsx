"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import { cn } from "@/lib/utils";

/**
 * A row of cards that slides on a phone and is a grid on a wide screen. On the
 * phone two arrows and a count say that there is more to see, so nobody has to
 * guess that the row can be swiped.
 */
export function Shelf({
  count,
  as: Tag = "ul",
  className,
  controlsClassName,
  children,
}: {
  count: number;
  as?: "ul" | "div";
  className?: string;
  /** Hides the arrows where the row turns into a grid, and places them. */
  controlsClassName?: string;
  children: ReactNode;
}) {
  const { locale } = useLocale();
  const ref = useRef<HTMLElement | null>(null);
  const [at, setAt] = useState(0);

  /** The card nearest to the left edge; the last one once the row ends. */
  const measure = () => {
    const row = ref.current;
    if (!row) return;
    const cards = [...row.children] as HTMLElement[];
    if (row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 && row.scrollLeft > 0) {
      setAt(cards.length - 1);
      return;
    }
    const start = cards[0]?.offsetLeft ?? 0;
    const distance = cards.map((card) => Math.abs(card.offsetLeft - start - row.scrollLeft));
    setAt(distance.indexOf(Math.min(...distance)));
  };

  // Another town brings other cards: the row starts again from the first.
  const [seen, setSeen] = useState(count);
  if (seen !== count) {
    setSeen(count);
    setAt(0);
  }
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = 0;
  }, [count]);

  const go = (to: number) => {
    const row = ref.current;
    const cards = row ? ([...row.children] as HTMLElement[]) : [];
    if (!row || !cards[to]) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: cards[to].offsetLeft - cards[0].offsetLeft, behavior: still ? "auto" : "smooth" });
    setAt(to);
  };

  const arrow =
    "grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-current/30 transition-opacity disabled:cursor-default disabled:opacity-35";

  return (
    <>
      <Tag
        // One element of the two, the same handle.
        ref={ref as never}
        onScroll={measure}
        className={className}
      >
        {children}
      </Tag>
      {count > 1 && (
        <div className={cn("mt-3 flex items-center justify-center gap-4 sm:hidden", controlsClassName)}>
          <button
            type="button"
            data-testid="shelf-prev"
            aria-label={tx(locale, "Previous", "Poprzedni")}
            disabled={at === 0}
            onClick={() => go(at - 1)}
            className={arrow}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <p data-testid="shelf-count" aria-live="polite" className="min-w-12 text-center font-bold tabular-nums">
            {at + 1} / {count}
          </p>
          <button
            type="button"
            data-testid="shelf-next"
            aria-label={tx(locale, "Next", "Następny")}
            disabled={at === count - 1}
            onClick={() => go(at + 1)}
            className={arrow}
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
