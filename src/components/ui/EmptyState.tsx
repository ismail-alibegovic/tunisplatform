"use client";

import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[4px] border border-sand bg-linen/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[3px] border border-sand bg-ivory text-mediterranean">
        {icon ?? <Compass className="h-5 w-5" strokeWidth={1.5} />}
      </div>
      <h3 className="font-serif text-xl sm:text-2xl font-medium text-charcoal">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-slate leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && actionHref && (
            <LocaleLink
              href={actionHref}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              {actionLabel}
            </LocaleLink>
          )}
          {actionLabel && !actionHref && onAction && (
            <button
              type="button"
              onClick={onAction}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              {actionLabel}
            </button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
