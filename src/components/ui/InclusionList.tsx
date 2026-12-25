import { Check, CircleHelp, Minus, Ticket, Utensils, X } from "lucide-react";
import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import {
  inclusionLabel,
  inclusionRows,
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
  line = false,
  icons = true,
  dark = false,
  className,
}: {
  slug: string;
  tier: PackageTier;
  /** What a booking was sold with; otherwise the current rule applies. */
  value?: Inclusions;
  locale: ActiveLocale;
  size?: "sm" | "md";
  /** One short line for cards: "Lunch ✕ Tickets ✕"; screen readers get the full words. */
  line?: boolean;
  /** Off where two packages stand side by side in a narrow panel. */
  icons?: boolean;
  dark?: boolean;
  className?: string;
}) {
  const inclusions = value ?? inclusionsFor(slug, tier);
  const rows = inclusionRows(inclusions);
  if (rows.length === 0) return null;
  const shortLabel = {
    lunch: tx(locale, "Lunch", "Obiad"),
    tickets: tx(locale, "Tickets", "Bilety"),
  };
  return (
    <span
      data-testid={`inclusions-${tier}`}
      data-lunch={inclusions.lunch}
      data-tickets={inclusions.tickets}
      className={cn(
        line
          ? "flex flex-wrap gap-x-3 text-[13px]"
          : cn("block", size === "sm" ? "space-y-0.5 text-[13px]" : "space-y-1.5 text-[15px]"),
        "font-semibold leading-snug",
        className,
      )}
    >
      {rows.map((what) => {
        const status = inclusions[what];
        const label = inclusionLabel(what, status, locale);
        const words = (line ? shortLabel[what] : label).split(" ");
        const lastWord = words.pop();
        const Icon = what === "lunch" ? Utensils : Ticket;
        const Mark =
          status === "included" ? Check : status === "not-included" ? X : status === "to-confirm" ? CircleHelp : Minus;
        return (
          <span
            key={what}
            title={line ? label : undefined}
            className={cn(
              "flex items-start",
              line ? "gap-1.5" : "gap-2",
              status !== "included" && (dark ? "text-ivory/80" : "text-slate"),
            )}
          >
            {icons && <Icon
              className={cn("shrink-0", line || size === "sm" ? "mt-px h-4 w-4" : "mt-0.5 h-[18px] w-[18px]")}
              strokeWidth={1.9}
              aria-hidden="true"
            />}
            {line && <span className="sr-only">{label}</span>}
            <span className="min-w-0" aria-hidden={line || undefined}>
              {words.join(" ")}{" "}
              {/* The mark stays with the last word instead of dropping to a line of its own. */}
              <span className="whitespace-nowrap">
                {lastWord}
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
          </span>
        );
      })}
    </span>
  );
}
