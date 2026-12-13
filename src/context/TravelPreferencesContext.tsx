"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { brandConfig } from "@/config/brand";
import { DEFAULT_COUNTRY_SLUG } from "@/config/countries";
import {
  clearCheckoutDraft,
  getCheckoutDraft,
  getPreferredCountry,
  getPreferredDepartureCity,
  getSavedCollectionSlugs,
  getSavedTourSlugs,
  saveCheckoutDraft,
  setPreferredCountry as persistCountry,
  setPreferredDepartureCity as persistDepartureCity,
  toggleSavedCollectionSlug,
  toggleSavedTourSlug,
} from "@/lib/storage";
import type { CheckoutDraft, DepartureHubSlug } from "@/types/domain";

export interface TravelPreferencesContextValue {
  preferredCountry: string;
  setPreferredCountry: (countrySlug: string) => void;
  preferredDepartureCity: DepartureHubSlug;
  setPreferredDepartureCity: (citySlug: DepartureHubSlug) => void;
  savedTourSlugs: string[];
  toggleSaveTour: (slug: string) => boolean;
  isTourSaved: (slug: string) => boolean;
  savedCollectionSlugs: string[];
  toggleSaveCollection: (slug: string) => boolean;
  isCollectionSaved: (slug: string) => boolean;
  checkoutDraft: CheckoutDraft | null;
  setCheckoutDraft: (draft: CheckoutDraft | null) => void;
  isHydrated: boolean;
}

interface PreferencesSnapshot {
  preferredCountry: string;
  preferredDepartureCity: DepartureHubSlug;
  savedTourSlugs: string[];
  savedCollectionSlugs: string[];
  checkoutDraft: CheckoutDraft | null;
  isHydrated: boolean;
}

const SERVER_SNAPSHOT: PreferencesSnapshot = {
  preferredCountry: DEFAULT_COUNTRY_SLUG,
  preferredDepartureCity: brandConfig.primaryHubSlug,
  savedTourSlugs: [],
  savedCollectionSlugs: [],
  checkoutDraft: null,
  isHydrated: false,
};

let clientSnapshot: PreferencesSnapshot | null = null;
const listeners = new Set<() => void>();

function readClientSnapshot(): PreferencesSnapshot {
  return {
    preferredCountry: getPreferredCountry(),
    preferredDepartureCity: getPreferredDepartureCity(),
    savedTourSlugs: getSavedTourSlugs(),
    savedCollectionSlugs: getSavedCollectionSlugs(),
    checkoutDraft: getCheckoutDraft(),
    isHydrated: true,
  };
}

function getClientSnapshot(): PreferencesSnapshot {
  if (!clientSnapshot) {
    clientSnapshot = readClientSnapshot();
  }
  return clientSnapshot;
}

function getServerSnapshot(): PreferencesSnapshot {
  return SERVER_SNAPSHOT;
}

function notifyPreferencesChanged(): void {
  clientSnapshot = readClientSnapshot();
  for (const listener of listeners) {
    listener();
  }
}

function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = () => {
    clientSnapshot = readClientSnapshot();
    listener();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

const TravelPreferencesContext =
  createContext<TravelPreferencesContextValue | null>(null);

export function TravelPreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const snapshot = useSyncExternalStore(
    subscribePreferences,
    getClientSnapshot,
    getServerSnapshot,
  );

  const setPreferredCountry = useCallback((countrySlug: string) => {
    persistCountry(countrySlug);
    notifyPreferencesChanged();
  }, []);

  const setPreferredDepartureCity = useCallback(
    (citySlug: DepartureHubSlug) => {
      persistDepartureCity(citySlug);
      notifyPreferencesChanged();
    },
    [],
  );

  const toggleSaveTour = useCallback((slug: string): boolean => {
    const result = toggleSavedTourSlug(slug);
    notifyPreferencesChanged();
    return result.saved;
  }, []);

  const isTourSaved = useCallback(
    (slug: string): boolean => snapshot.savedTourSlugs.includes(slug),
    [snapshot.savedTourSlugs],
  );

  const toggleSaveCollection = useCallback((slug: string): boolean => {
    const result = toggleSavedCollectionSlug(slug);
    notifyPreferencesChanged();
    return result.saved;
  }, []);

  const isCollectionSaved = useCallback(
    (slug: string): boolean => snapshot.savedCollectionSlugs.includes(slug),
    [snapshot.savedCollectionSlugs],
  );

  const setCheckoutDraft = useCallback((draft: CheckoutDraft | null) => {
    if (draft === null) {
      clearCheckoutDraft();
    } else {
      saveCheckoutDraft(draft);
    }
    notifyPreferencesChanged();
  }, []);

  const value = useMemo<TravelPreferencesContextValue>(
    () => ({
      preferredCountry: snapshot.preferredCountry,
      setPreferredCountry,
      preferredDepartureCity: snapshot.preferredDepartureCity,
      setPreferredDepartureCity,
      savedTourSlugs: snapshot.savedTourSlugs,
      toggleSaveTour,
      isTourSaved,
      savedCollectionSlugs: snapshot.savedCollectionSlugs,
      toggleSaveCollection,
      isCollectionSaved,
      checkoutDraft: snapshot.checkoutDraft,
      setCheckoutDraft,
      isHydrated: snapshot.isHydrated,
    }),
    [
      snapshot,
      setPreferredCountry,
      setPreferredDepartureCity,
      toggleSaveTour,
      isTourSaved,
      toggleSaveCollection,
      isCollectionSaved,
      setCheckoutDraft,
    ],
  );

  return (
    <TravelPreferencesContext.Provider value={value}>
      {children}
    </TravelPreferencesContext.Provider>
  );
}

export function useTravelPreferences(): TravelPreferencesContextValue {
  const ctx = useContext(TravelPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useTravelPreferences must be used within a TravelPreferencesProvider.",
    );
  }
  return ctx;
}
