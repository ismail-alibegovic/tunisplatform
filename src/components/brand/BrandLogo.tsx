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
  label?: string;
}

const TONE_PALETTE: Record<
  BrandLogoTone,
  {
    strokeMain: string;
    meridianAccent: string;
    sunFill: string;
    textClass: string;
    subTextClass: string;
    ruleClass: string;
  }
> = {
  dark: {
    strokeMain: "#202521",
    meridianAccent: "#073D45",
    sunFill: "#E16B42",
    textClass: "text-ink",
    subTextClass: "text-slate",
    ruleClass: "bg-terracotta",
  },
  light: {
    strokeMain: "#F5F0E6",
    meridianAccent: "#82BFC0",
    sunFill: "#E16B42",
    textClass: "text-ivory",
    subTextClass: "text-aqua/85",
    ruleClass: "bg-terracotta",
  },
  petrol: {
    strokeMain: "#073D45",
    meridianAccent: "#82BFC0",
    sunFill: "#E16B42",
    textClass: "text-petrol",
    subTextClass: "text-petrol/75",
    ruleClass: "bg-terracotta",
  },
};

function MeridianHorizonMark({
  tone,
  monochrome = false,
  className,
}: {
  tone: BrandLogoTone;
  monochrome?: boolean;
  className?: string;
}) {
  const palette = TONE_PALETTE[tone];
  const strokeMain = palette.strokeMain;
  const meridianAccent = monochrome ? strokeMain : palette.meridianAccent;
  const sunFill = monochrome ? strokeMain : palette.sunFill;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Zenith meridian axis */}
      <path
        d="M18 4.5V8.5"
        stroke={meridianAccent}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Horizon arch */}
      <path
        d="M6.5 23.5C6.5 17.15 11.65 12 18 12C24.35 12 29.5 17.15 29.5 23.5"
        stroke={strokeMain}
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      {/* Meridian sun orb */}
      <circle cx="18" cy="18" r="2.8" fill={sunFill} />
      {/* Coastal horizon line */}
      <path
        d="M4.5 23.5H31.5"
        stroke={strokeMain}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Quiet sea reflection line */}
      <path
        d="M11 27.75H25"
        stroke={meridianAccent}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Editorial adaymore brand mark: Meridian Sun & Horizon Arch paired with
 * lowercase Instrument Serif wordmark.
 */
export function BrandLogo({
  variant = "horizontal",
  tone = "dark",
  className,
  showSubtitle = false,
  label,
}: BrandLogoProps) {
  const brandName = brandConfig.name;
  const palette = TONE_PALETTE[tone];
  const isMonochrome = variant === "monochrome";

  if (variant === "symbol") {
    return (
      <span
        className={cn("inline-flex items-center justify-center", className)}
        role="img"
        aria-label={label ?? brandName}
      >
        <MeridianHorizonMark tone={tone} className="h-8 w-8" />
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
            "font-serif text-[1.65rem] font-normal lowercase tracking-[-0.025em] leading-none",
            palette.textClass,
          )}
        >
          {brandName}
        </span>
        <span className={cn("mt-1.5 h-[1.5px] w-7", palette.ruleClass)} />
      </span>
    );
  }

  if (variant === "compact") {
    return (
      <span
        className={cn("inline-flex items-center gap-2", className)}
        aria-label={label ?? brandName}
      >
        <MeridianHorizonMark tone={tone} className="h-7 w-7" />
        <span
          className={cn(
            "font-serif text-[1.4rem] font-normal lowercase tracking-[-0.02em] leading-none",
            palette.textClass,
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
      <MeridianHorizonMark
        tone={tone}
        monochrome={isMonochrome}
        className="h-8 w-8"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[1.65rem] font-normal lowercase tracking-[-0.025em] leading-none",
            palette.textClass,
          )}
        >
          {brandName}
        </span>
        {showSubtitle && (
          <span
            className={cn(
              "mt-1 font-mono text-[9px] font-medium uppercase tracking-[0.2em] leading-none",
              palette.subTextClass,
            )}
          >
            {brandConfig.operatorRegion}
          </span>
        )}
      </span>
    </span>
  );
}
