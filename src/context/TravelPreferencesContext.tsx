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
  EMPTY_STAY,
  getCheckoutDraft,
  getCompareCircuitSlugs,
  getCompareTourSlugs,
  getPreferredCountry,
  getPreferredDepartureCity,
  getRecentTourSlugs,
  getSavedCollectionSlugs,
  getSavedPlans,
  getSavedTourSlugs,
  getStay,
  getTripDraft,
  MAX_COMPARE_TOURS,
  saveCheckoutDraft,
  saveTripDraft,
  setCompareCircuitSlugs,
  setCompareTourSlugs,
  setPreferredCountry as persistCountry,
  setPreferredDepartureCity as persistDepartureCity,
  setRecentTourSlugs,
  setSavedPlans,
  setSavedTourSlugs,
  setStay as persistStay,
  toggleSavedCollectionSlug,
  toggleSavedTourSlug,
  type Stay,
} from "@/lib/storage";
import {
  encodePlan,
  isPlanEmpty,
  type SavedPlan,
  type TripPlan,
} from "@/lib/tripPlan";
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
  clearSavedTours: () => void;
  /** Newest first. */
  recentTourSlugs: string[];
  recordTourView: (slug: string) => void;
  removeRecentTour: (slug: string) => void;
  clearRecentTours: () => void;
  compareTourSlugs: string[];
  setCompareTours: (slugs: string[]) => void;
  /** False when the shortlist is already full. */
  toggleCompareTour: (slug: string) => boolean;
  /** Circuits have a shortlist of their own. */
  compareCircuitSlugs: string[];
  setCompareCircuits: (slugs: string[]) => void;
  toggleCompareCircuit: (slug: string) => boolean;
  stay: Stay;
  setStay: (stay: Stay) => void;
  tripDraft: TripPlan | null;
  setTripDraft: (plan: TripPlan) => void;
  savedPlans: SavedPlan[];
  savePlan: (plan: SavedPlan) => void;
  /** Moves the plan in progress to the saved plans, unless it is there already. */
  keepDraft: (name: string) => void;
  removePlan: (id: string) => void;
  isHydrated: boolean;
}

interface PreferencesSnapshot {
  preferredCountry: string;
  preferredDepartureCity: DepartureHubSlug;
  savedTourSlugs: string[];
  savedCollectionSlugs: string[];
  checkoutDraft: CheckoutDraft | null;
  recentTourSlugs: string[];
  compareTourSlugs: string[];
  compareCircuitSlugs: string[];
  stay: Stay;
  tripDraft: TripPlan | null;
  savedPlans: SavedPlan[];
  isHydrated: boolean;
}

const SERVER_SNAPSHOT: PreferencesSnapshot = {
  preferredCountry: DEFAULT_COUNTRY_SLUG,
  preferredDepartureCity: brandConfig.primaryHubSlug,
  savedTourSlugs: [],
  savedCollectionSlugs: [],
  checkoutDraft: null,
  recentTourSlugs: [],
  compareTourSlugs: [],
  compareCircuitSlugs: [],
  stay: EMPTY_STAY,
  tripDraft: null,
  savedPlans: [],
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
    recentTourSlugs: getRecentTourSlugs(),
    compareTourSlugs: getCompareTourSlugs(),
    compareCircuitSlugs: getCompareCircuitSlugs(),
    stay: getStay(),
    tripDraft: getTripDraft(),
    savedPlans: getSavedPlans(),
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

/** Writes one thing to storage, then tells every component that reads it. */
function change<Args extends unknown[]>(write: (...args: Args) => void) {
  return (...args: Args) => {
    write(...args);
    notifyPreferencesChanged();
  };
}

/** Adds or removes one entry; false when the shortlist is already full. */
function toggleIn(
  read: () => string[],
  write: (slugs: string[]) => void,
  slug: string,
): boolean {
  const current = read();
  const listed = current.includes(slug);
  if (!listed && current.length >= MAX_COMPARE_TOURS) return false;
  write(listed ? current.filter((s) => s !== slug) : [...current, slug]);
  notifyPreferencesChanged();
  return true;
}

// None of these depend on props or state, so they never change identity.
const ACTIONS = {
  clearSavedTours: change(() => setSavedTourSlugs([])),
  recordTourView: change((slug: string) =>
    setRecentTourSlugs([slug, ...getRecentTourSlugs()]),
  ),
  removeRecentTour: change((slug: string) =>
    setRecentTourSlugs(getRecentTourSlugs().filter((s) => s !== slug)),
  ),
  clearRecentTours: change(() => setRecentTourSlugs([])),
  setCompareTours: change(setCompareTourSlugs),
  toggleCompareTour: (slug: string) =>
    toggleIn(getCompareTourSlugs, setCompareTourSlugs, slug),
  setCompareCircuits: change(setCompareCircuitSlugs),
  toggleCompareCircuit: (slug: string) =>
    toggleIn(getCompareCircuitSlugs, setCompareCircuitSlugs, slug),
  setStay: change(persistStay),
  setTripDraft: change(saveTripDraft),
  savePlan: change((plan: SavedPlan) =>
    setSavedPlans([plan, ...getSavedPlans().filter((p) => p.id !== plan.id)]),
  ),
  keepDraft: change((name: string) => {
    const draft = getTripDraft();
    if (!draft || isPlanEmpty(draft)) return;
    const key = encodePlan(draft).toString();
    const saved = getSavedPlans();
    if (saved.some((plan) => encodePlan(plan).toString() === key)) return;
    const savedAt = new Date().toISOString();
    setSavedPlans([{ ...draft, id: `kept-${savedAt}`, name, savedAt }, ...saved]);
  }),
  removePlan: change((id: string) =>
    setSavedPlans(getSavedPlans().filter((p) => p.id !== id)),
  ),
};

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
      ...ACTIONS,
      recentTourSlugs: snapshot.recentTourSlugs,
      compareTourSlugs: snapshot.compareTourSlugs,
      compareCircuitSlugs: snapshot.compareCircuitSlugs,
      stay: snapshot.stay,
      tripDraft: snapshot.tripDraft,
      savedPlans: snapshot.savedPlans,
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
