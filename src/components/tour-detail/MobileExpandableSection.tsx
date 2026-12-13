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
 * Renders an open architectural section on >=768px (md+) by default and an
 * expandable disclosure on mobile (<768px), or a hairline disclosure on all
 * viewports when `collapsibleOnDesktop` is true.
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
          "border-t border-sand bg-transparent transition-colors",
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((prev) => !prev)}
          className="group flex min-h-[60px] w-full items-center justify-between gap-4 py-4 sm:py-5 text-left cursor-pointer transition-colors"
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
              {eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-[1.4rem] sm:text-[1.65rem] font-normal text-ink leading-snug break-words group-hover:text-terracotta transition-colors">
              {title}
            </h2>
            {!isOpen && summary && (
              <p className="mt-1 text-xs sm:text-[13px] text-slate line-clamp-1">
                {summary}
              </p>
            )}
          </div>
          <span
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border transition-colors",
              isOpen
                ? "border-petrol bg-petrol text-ivory"
                : "border-sand bg-limestone/70 text-ink group-hover:border-petrol/40",
            )}
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                isOpen && "rotate-180",
              )}
              strokeWidth={1.75}
            />
          </span>
        </button>

        {isOpen && (
          <div id={panelId} className="pb-6 pt-1 space-y-4">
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
      className={cn("space-y-5", className)}
    >
      {/* Mobile (<768px) expandable trigger header */}
      <div className="md:hidden border-b border-sand pb-1">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2.5 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
              {eyebrow}
            </p>
            <h2 className="mt-0.5 font-serif text-[1.4rem] font-normal text-ink leading-snug break-words">
              {title}
            </h2>
            {!isOpen && summary && (
              <p className="mt-0.5 text-xs text-slate line-clamp-1">{summary}</p>
            )}
          </div>
          <span
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border transition-colors",
              isOpen
                ? "border-petrol bg-petrol text-ivory"
                : "border-sand bg-limestone/70 text-ink",
            )}
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                isOpen && "rotate-180",
              )}
              strokeWidth={1.75}
            />
          </span>
        </button>
      </div>

      {/* Desktop (>=768px) editorial header */}
      <div className="hidden md:flex flex-wrap items-end justify-between gap-3 border-b border-sand pb-3.5">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
            {eyebrow}
          </p>
          <h2 className="mt-1 font-serif text-[1.85rem] font-normal text-ink leading-tight">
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
