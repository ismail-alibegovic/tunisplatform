import { Check, Minus, Ticket, Utensils, X } from "lucide-react";
import type { ActiveLocale } from "@/config/locales";
import {
  inclusionLabel,
  inclusionsFor,
  type Inclusions,
  type PackageTier,
} from "@/lib/inclusions";
import { cn } from "@/lib/utils";

/**
 * Lunch and entrance tickets of one package, each with a clear yes or no.
 * Made of spans, since it also sits inside the package buttons.
 */
export function InclusionList({
  slug,
  tier,
  value,
  locale,
  size = "md",
  dark = false,
  className,
}: {
  slug: string;
  tier: PackageTier;
  /** What a booking was sold with; otherwise the current rule applies. */
  value?: Inclusions;
  locale: ActiveLocale;
  size?: "sm" | "md";
  dark?: boolean;
  className?: string;
}) {
  const inclusions = value ?? inclusionsFor(slug, tier);
  return (
    <span
      data-testid={`inclusions-${tier}`}
      data-lunch={inclusions.lunch}
      data-tickets={inclusions.tickets}
      className={cn(
        size === "sm" ? "space-y-0.5 text-[13px]" : "space-y-1.5 text-[15px]",
        "block font-semibold leading-snug",
        className,
      )}
    >
      {(["lunch", "tickets"] as const).map((what) => {
        const status = inclusions[what];
        const Icon = what === "lunch" ? Utensils : Ticket;
        const Mark = status === "included" ? Check : status === "not-included" ? X : Minus;
        return (
          <span
            key={what}
            className={cn(
              "flex items-start gap-2",
              status !== "included" && (dark ? "text-ivory/80" : "text-slate"),
            )}
          >
            <Icon
              className={cn("shrink-0", size === "sm" ? "mt-px h-4 w-4" : "mt-0.5 h-[18px] w-[18px]")}
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span className="min-w-0">
              {inclusionLabel(what, status, locale)}
              <Mark
                className={cn(
                  "ml-1.5 inline-block h-4 w-4 align-[-0.15em]",
                  status === "included" && (dark ? "text-aqua" : "text-olive"),
                  status === "not-included" && (dark ? "text-ivory/80" : "text-accent"),
                )}
                strokeWidth={3}
                aria-hidden="true"
              />
            </span>
          </span>
        );
      })}
    </span>
  );
}
