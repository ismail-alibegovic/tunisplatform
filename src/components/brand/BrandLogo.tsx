import { brandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";
import { LOGO_DISCOVER, LOGO_YOURTRIP } from "./logoPaths";

export type BrandLogoTone = "dark" | "light";

export interface BrandLogoProps {
  /** One line where there is room for it; two lines on a phone. */
  layout?: "line" | "stacked";
  tone?: BrandLogoTone;
  /** Sets the size: give a width (w-…) and the height follows. */
  className?: string;
}

/**
 * The discoveryourtrip wordmark, closed by a terracotta dot (the sun at the end
 * of the day). It is drawn, not typed, so it looks the same in every browser.
 */
export function BrandLogo({ layout = "line", tone = "dark", className }: BrandLogoProps) {
  const stacked = layout === "stacked";
  return (
    <svg
      role="img"
      aria-label={brandConfig.name}
      viewBox={stacked ? "0 0 818 388" : "0 0 1622 212"}
      fill="currentColor"
      className={cn("block h-auto", tone === "light" ? "text-ivory" : "text-petrol", className)}
    >
      <path d={LOGO_DISCOVER} />
      <g transform={stacked ? "translate(-994 176)" : "translate(-189 0)"}>
        <path d={LOGO_YOURTRIP} />
        <circle cx="1791" cy="140.5" r="19.8" className="fill-terracotta" />
      </g>
    </svg>
  );
}
