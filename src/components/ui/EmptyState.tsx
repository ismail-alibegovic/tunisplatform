"use client";

import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  /** The page's own heading when nothing else on it carries one. */
  as?: "h1" | "h3";
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
}

export function EmptyState({
  as: Title = "h3",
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
        "flex flex-col items-center justify-center rounded-[1.75rem] bg-linen/70 px-6 py-8 text-center sm:py-12",
        className,
      )}
    >
      <div className="rounded-2xl mb-6 flex h-20 w-14 items-center justify-center bg-aqua text-petrol-deep">
        {icon ?? <Compass className="h-6 w-6" strokeWidth={1.75} />}
      </div>
      <Title className="max-w-xl text-balance text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.05] text-ink">
        {title}
      </Title>
      <p className="mt-3 max-w-md text-[17px] leading-relaxed text-slate">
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
