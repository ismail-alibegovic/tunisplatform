"use client";

import { useState } from "react";
import { Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { DepartureHubSlug } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface SetActiveHubButtonProps {
  citySlug: DepartureHubSlug;
  cityName: string;
  variant?: "primary" | "outline" | "mediterranean";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function SetActiveHubButton({
  citySlug,
  cityName,
  variant = "mediterranean",
  size = "md",
  className,
}: SetActiveHubButtonProps) {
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
          "border-olive bg-olive/10 text-olive hover:bg-olive/15 hover:border-olive",
        className,
      )}
    >
      {isActive ? (
        <>
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>
            {justSelected
              ? `${cityName} set as departure city`
              : `Departure City: ${cityName}`}
          </span>
        </>
      ) : (
        <>
          <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Set {cityName} as Departure City</span>
        </>
      )}
    </Button>
  );
}
