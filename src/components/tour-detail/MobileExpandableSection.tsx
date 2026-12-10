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
  dataTestId?: string;
  headerAction?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Renders as a standard always-open editorial section on >=768px (md+),
 * and as a touch-friendly 44px-target expandable disclosure on mobile (<768px).
 */
export function MobileExpandableSection({
  eyebrow,
  title,
  summary,
  ariaLabel,
  defaultOpenMobile = false,
  dataTestId,
  headerAction,
  className,
  children,
}: MobileExpandableSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpenMobile);
  const panelId = useId();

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
            <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal leading-snug">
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
