"use client";

import { useState } from "react";
import { Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { DepartureHubSlug } from "@/types/domain";
import { cn } from "@/lib/utils";
import { tx } from "@/lib/i18n/catalog";

export interface SetActiveHubButtonProps {
  citySlug: DepartureHubSlug;
  cityName: string;
  variant?: "primary" | "outline" | "mediterranean" | "petrol";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function SetActiveHubButton({
  citySlug,
  cityName,
  variant = "petrol",
  size = "md",
  className,
}: SetActiveHubButtonProps) {
  const { locale } = useLocale();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();
  const [justSelected, setJustSelected] = useState(false);

  const isActive = isHydrated && preferredDepartureCity === citySlug;

  const handleSelect = () => {
    setPreferredDepartureCity(citySlug);
    setJustSelected(true);
    window.setTimeout(() => setJustSelected(false), 2000);
  };

  return (
    <Button
      type="button"
      variant={isActive ? "outline" : variant}
      size={size}
      onClick={handleSelect}
      aria-pressed={isActive}
      data-testid={`set-active-hub-${citySlug}`}
      className={cn(
        "min-h-[44px] h-auto py-2.5 text-center leading-snug",
        isActive &&
          "border-transparent px-0 text-ink hover:border-transparent hover:bg-transparent",
        className,
      )}
    >
      {isActive ? (
        <>
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>
            {justSelected
              ? tx(locale, "{0} is now your departure town", "Ustawiono miasto wyjazdu: {0}", cityName)
              : tx(locale, "{0} is your departure town", "Twoje miasto wyjazdu: {0}", cityName)}
          </span>
        </>
      ) : (
        <>
          <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>
            {tx(locale, "I am staying near {0}", "Wyjeżdżam z miasta {0}", cityName)}
          </span>
        </>
      )}
    </Button>
  );
}
