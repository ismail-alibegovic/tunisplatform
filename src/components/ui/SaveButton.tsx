"use client";

import { Heart } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { cn } from "@/lib/utils";

export interface SaveButtonProps {
  slug: string;
  itemType?: "tour" | "collection";
  itemTitle?: string;
  showLabel?: boolean;
  variant?: "overlay" | "outline" | "ghost";
  className?: string;
}

export function SaveButton({
  slug,
  itemType = "tour",
  itemTitle,
  showLabel = false,
  variant = "overlay",
  className,
}: SaveButtonProps) {
  const { locale, messages } = useLocale();
  const {
    isTourSaved,
    toggleSaveTour,
    isCollectionSaved,
    toggleSaveCollection,
    isHydrated,
  } = useTravelPreferences();

  const saved = isHydrated
    ? itemType === "collection"
      ? isCollectionSaved(slug)
      : isTourSaved(slug)
    : false;

  const handleToggle = () => {
    if (itemType === "collection") {
      toggleSaveCollection(slug);
    } else {
      toggleSaveTour(slug);
    }
  };

  const fallbackTarget =
    locale === "pl"
      ? itemType === "collection"
        ? "tę kolekcję"
        : "tę wycieczkę"
      : `this ${itemType}`;
  const targetName = itemTitle ? itemTitle : fallbackTarget;
  const ariaLabel =
    locale === "pl"
      ? saved
        ? `Usuń ${targetName} z zapisanych`
        : `Zapisz ${targetName} na liście`
      : saved
        ? `Remove ${targetName} from saved list`
        : `Save ${targetName} to wishlist`;

  const variantClasses =
    variant === "overlay"
      ? "border border-sand/90 bg-ivory/95 text-charcoal hover:bg-ivory"
      : variant === "outline"
        ? "border border-sand bg-ivory text-charcoal hover:bg-linen"
        : "border border-transparent bg-transparent text-charcoal hover:bg-linen";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        handleToggle();
      }}
      aria-pressed={saved}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[3px] transition-colors cursor-pointer",
        showLabel
          ? "min-h-11 md:min-h-0 px-3.5 py-2 md:px-3 md:py-1.5 text-xs font-semibold"
          : "h-11 w-11 md:h-8 md:w-8",
        variantClasses,
        saved && "text-terracotta border-terracotta/40",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 shrink-0 transition-colors",
          saved ? "fill-terracotta text-terracotta" : "text-charcoal",
        )}
        strokeWidth={1.75}
      />
      {showLabel && (
        <span>{saved ? messages.common.saved : messages.common.save}</span>
      )}
    </button>
  );
}
