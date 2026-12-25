import { brandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";

export type BrandLogoVariant =
  | "wordmark"
  | "symbol"
  | "horizontal"
  | "compact"
  | "monochrome";

export type BrandLogoTone = "dark" | "light" | "petrol";

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  className?: string;
  showSubtitle?: boolean;
  /** Two lines, for places too narrow for the whole name. */
  stacked?: boolean;
  label?: string;
}

const TONE_CLASS: Record<BrandLogoTone, string> = {
  dark: "text-petrol",
  light: "text-ivory",
  petrol: "text-petrol",
};

/**
 * The Discover Your Trip wordmark: tight, closed by a terracotta dot (the sun
 * at the end of the day). The symbol is the same "D" and dot on their own.
 * Size it with a font-size class; the dot scales with the letters.
 */
export function BrandLogo({
  variant = "wordmark",
  tone = "dark",
  className,
  showSubtitle = false,
  stacked = false,
  label,
}: BrandLogoProps) {
  const isSymbol = variant === "symbol";
  const text = isSymbol ? brandConfig.name.charAt(0) : brandConfig.name;
  const breakAt = stacked && !isSymbol ? text.indexOf(" ") : -1;

  return (
    <span
      role="img"
      aria-label={label ?? brandConfig.name}
      className={cn(
        "inline-flex flex-col items-start text-[1.6rem] leading-none",
        TONE_CLASS[tone],
        className,
      )}
    >
      {breakAt > 0 && (
        <span
          aria-hidden="true"
          className="whitespace-nowrap font-extrabold leading-[0.95] tracking-[-0.055em]"
        >
          {text.slice(0, breakAt)}
        </span>
      )}
      <span
        aria-hidden="true"
        className="inline-flex items-baseline whitespace-nowrap font-extrabold leading-none tracking-[-0.055em]"
      >
        {breakAt > 0 ? text.slice(breakAt + 1) : text}
        <span
          className={cn(
            "ml-[0.07em] inline-block h-[0.2em] w-[0.2em] rounded-full",
            variant === "monochrome" ? "bg-current" : "bg-terracotta",
          )}
        />
      </span>
      {showSubtitle && (
        <span
          aria-hidden="true"
          className="mt-1.5 text-[13px] font-medium leading-none opacity-75"
        >
          {brandConfig.operatorRegion}
        </span>
      )}
    </span>
  );
}
