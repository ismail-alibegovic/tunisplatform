"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MobileExpandableSectionProps {
  eyebrow: string;
  title: string;
  summary?: string;
  ariaLabel: string;
  defaultOpenMobile?: boolean;
  /** When true, renders as a clean expandable disclosure on both mobile and desktop. */
  collapsibleOnDesktop?: boolean;
  defaultOpenDesktop?: boolean;
  dataTestId?: string;
  headerAction?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Progressive disclosure wrapper for tour detail sections.
 * By default, renders as an always-open editorial section on >=768px (md+)
 * and an expandable disclosure on mobile (<768px). When `collapsibleOnDesktop`
 * is true, uses a clean editorial disclosure on both desktop and mobile.
 */
export function MobileExpandableSection({
  eyebrow,
  title,
  summary,
  ariaLabel,
  defaultOpenMobile = false,
  collapsibleOnDesktop = false,
  defaultOpenDesktop = false,
  dataTestId,
  headerAction,
  className,
  children,
}: MobileExpandableSectionProps) {
  const [isOpen, setIsOpen] = useState(
    collapsibleOnDesktop ? defaultOpenDesktop : defaultOpenMobile,
  );
  const panelId = useId();

  if (collapsibleOnDesktop) {
    return (
      <section
        aria-label={ariaLabel}
        data-testid={dataTestId}
        className={cn(
          "rounded-[4px] border border-sand bg-ivory transition-colors",
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-4 px-4 py-3.5 sm:px-5 sm:py-4 text-left cursor-pointer hover:bg-linen/50 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
              {eyebrow}
            </p>
            <h2 className="mt-0.5 font-serif text-xl sm:text-[1.35rem] font-medium text-charcoal leading-snug break-words">
              {title}
            </h2>
            {!isOpen && summary && (
              <p className="mt-0.5 text-xs sm:text-[13px] text-slate line-clamp-1">
                {summary}
              </p>
            )}
          </div>
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal">
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                isOpen && "rotate-180 text-terracotta",
              )}
              strokeWidth={1.75}
            />
          </span>
        </button>

        {isOpen && (
          <div
            id={panelId}
            className="border-t border-sand px-4 py-4 sm:px-5 sm:py-5 space-y-4"
          >
            {headerAction && <div>{headerAction}</div>}
            {children}
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label={ariaLabel}
      data-testid={dataTestId}
      className={cn("space-y-4", className)}
    >
      {/* Mobile (<768px) expandable trigger header */}
      <div className="md:hidden border-b border-sand">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2.5 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
              {eyebrow}
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal leading-snug break-words">
              {title}
            </h2>
            {!isOpen && summary && (
              <p className="mt-0.5 text-xs text-slate line-clamp-1">{summary}</p>
            )}
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-linen/70 text-charcoal">
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                isOpen && "rotate-180 text-terracotta",
              )}
              strokeWidth={1.75}
            />
          </span>
        </button>
      </div>

      {/* Desktop (>=768px) static editorial header */}
      <div className="hidden md:flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-medium text-charcoal">
            {title}
          </h2>
        </div>
        {headerAction}
      </div>

      {/* Content: toggled on mobile, always visible on md+ */}
      <div
        id={panelId}
        className={cn(!isOpen && "hidden md:block", "space-y-4")}
      >
        {headerAction && <div className="md:hidden">{headerAction}</div>}
        {children}
      </div>
    </section>
  );
}
