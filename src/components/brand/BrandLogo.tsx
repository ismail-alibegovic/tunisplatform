import { brandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";

export type BrandLogoVariant =
  | "wordmark"
  | "symbol"
  | "horizontal"
  | "compact"
  | "monochrome";

export type BrandLogoTone = "dark" | "light";

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  className?: string;
  showSubtitle?: boolean;
  label?: string;
}

function RibatMeridianMark({
  tone,
  monochrome = false,
  className,
}: {
  tone: BrandLogoTone;
  monochrome?: boolean;
  className?: string;
}) {
  const strokeMain = tone === "light" ? "#F7F3EB" : "#242723";
  const accentColor = monochrome
    ? strokeMain
    : tone === "light"
      ? "#DCC9AA"
      : "#B85F41";
  const diamondFill = monochrome ? strokeMain : "#B85F41";

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M7.5 29.5V16.5C7.5 10.9 12.1 6.7 18 4.8C23.9 6.7 28.5 10.9 28.5 16.5V29.5"
        stroke={strokeMain}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 29.5H31"
        stroke={strokeMain}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M18 4.8V31.5"
        stroke={accentColor}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M10.5 18.5H25.5"
        stroke={strokeMain}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M18 15L20.6 18.5L18 22L15.4 18.5Z"
        fill={diamondFill}
        stroke={strokeMain}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Architectural Ribat-arch & compass meridian brand logo driven by brandConfig.
 */
export function BrandLogo({
  variant = "horizontal",
  tone = "dark",
  className,
  showSubtitle = false,
  label,
}: BrandLogoProps) {
  const brandName = brandConfig.name;
  const textColor = tone === "light" ? "text-ivory" : "text-charcoal";
  const subTextColor = tone === "light" ? "text-sand/80" : "text-slate";
  const ruleColor = tone === "light" ? "bg-sand/60" : "bg-terracotta";
  const isMonochrome = variant === "monochrome";

  if (variant === "symbol") {
    return (
      <span
        className={cn("inline-flex items-center justify-center", className)}
        role="img"
        aria-label={label ?? brandName}
      >
        <RibatMeridianMark tone={tone} className="h-8 w-8" />
      </span>
    );
  }

  if (variant === "wordmark") {
    return (
      <span
        className={cn("inline-flex flex-col items-start", className)}
        aria-label={label ?? brandName}
      >
        <span
          className={cn(
            "font-serif text-xl font-medium uppercase tracking-[0.14em] leading-none",
            textColor,
          )}
        >
          {brandName}
        </span>
        <span className={cn("mt-1.5 h-[1.5px] w-7", ruleColor)} />
      </span>
    );
  }

  if (variant === "compact") {
    return (
      <span
        className={cn("inline-flex items-center gap-2", className)}
        aria-label={label ?? brandName}
      >
        <RibatMeridianMark tone={tone} className="h-7 w-7" />
        <span
          className={cn(
            "font-serif text-lg font-medium uppercase tracking-[0.12em] leading-none",
            textColor,
          )}
        >
          {brandName}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label={label ?? `${brandName} — ${brandConfig.operatorRegion}`}
    >
      <RibatMeridianMark
        tone={tone}
        monochrome={isMonochrome}
        className="h-8 w-8"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[1.25rem] font-medium uppercase tracking-[0.14em] leading-none",
            textColor,
          )}
        >
          {brandName}
        </span>
        {(showSubtitle || variant === "horizontal") && (
          <span
            className={cn(
              "mt-1 font-sans text-[10px] font-medium uppercase tracking-[0.18em] leading-none",
              subTextColor,
            )}
          >
            {brandConfig.operatorRegion} Excursions
          </span>
        )}
      </span>
    </span>
  );
}
