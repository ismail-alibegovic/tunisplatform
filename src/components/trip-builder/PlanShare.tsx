"use client";

import { useState } from "react";
import { Check, Copy, FileDown, Link2, Save } from "lucide-react";
import { SavedPlans } from "@/components/trip-builder/SavedPlans";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import {
  createPlanDocument,
  planToText,
} from "@/lib/planDocument";
import { encodePlan, type SavedPlan, type TripPlan } from "@/lib/tripPlan";
import { slugify, toIsoDateString } from "@/lib/utils";
import type { Tour } from "@/types/domain";

/** Save, copy, link or download the plan. Nothing here contacts anyone. */
export function PlanShare({
  plan,
  tours,
  placeNames,
  pickupName,
  packageDiscount,
  onOpen,
}: {
  plan: TripPlan;
  tours: readonly Tour[];
  placeNames: Readonly<Record<string, string>>;
  pickupName?: string;
  /** Euros off per adult when the plan's package qualifies. */
  packageDiscount: number;
  onOpen: (plan: SavedPlan) => void;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).plan;
  const { savePlan, savedPlans } = useTravelPreferences();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [manualText, setManualText] = useState("");
  const [busy, setBusy] = useState(false);
  const planName = name.trim() || copy.defaultName;

  const buildDocument = () =>
    createPlanDocument({
      plan,
      name: planName,
      tours,
      placeNames,
      pickupName,
      packageDiscount,
      locale,
      today: toIsoDateString(new Date()),
    });

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setManualText("");
      setStatus(copy.copied);
    } catch {
      setManualText(text);
      setStatus(copy.copyFailed);
    }
  };

  const download = async () => {
    if (busy) return;
    setBusy(true);
    setStatus(copy.pdfBusy);
    try {
      const { createPlanPdf } = await import("@/lib/planPdf");
      const pdf = await createPlanPdf(buildDocument());
      pdf.save(`discover-your-trip-${slugify(planName) || "plan"}.pdf`);
      setStatus("");
    } catch {
      setStatus(copy.pdfFailed);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    // The same name updates the same plan instead of piling up copies.
    const same = savedPlans.find((saved) => saved.name === planName);
    savePlan({
      ...plan,
      id: same?.id ?? `plan-${Date.now().toString(36)}`,
      name: planName,
      savedAt: new Date().toISOString(),
    });
    setStatus(copy.saved);
  };

  return (
    <section
      data-testid="plan-share"
      aria-labelledby="plan-share-title"
      className="no-print rounded-[1.75rem] bg-aqua/60 p-5 sm:p-8"
    >
      <h2 id="plan-share-title" className="text-2xl leading-tight">
        {copy.saveTitle}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed">{copy.saveBody}</p>
          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <label className="text-sm font-semibold" htmlFor="plan-name">
              {copy.name}
            </label>
            <div className="mt-1 flex max-w-xl gap-2">
              <input
                id="plan-name"
                data-testid="plan-name"
                value={name}
                maxLength={80}
                placeholder={copy.defaultName}
                onChange={(event) => setName(event.target.value)}
                className="field sm:flex-1"
              />
              <Button type="submit" variant="petrol" data-testid="plan-save">
                <Save className="h-4 w-4" aria-hidden="true" />
                {copy.save}
              </Button>
            </div>
          </form>
          <div className="mt-2 flex flex-wrap gap-x-7">
            {(
              [
                ["plan-copy", Copy, copy.copySummary, () => copyText(planToText(buildDocument()))],
                [
                  "plan-link",
                  Link2,
                  copy.shareLink,
                  () =>
                    copyText(
                      `${window.location.origin}/${locale}/build-your-trip?${encodePlan(plan)}`,
                    ),
                ],
                ["plan-pdf", FileDown, copy.pdf, download],
              ] as const
            ).map(([testId, Icon, label, onClick]) => (
              <button
                key={testId}
                type="button"
                data-testid={testId}
                onClick={onClick}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-left text-[15px] font-bold hover:text-accent"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
      <p
        role="status"
        data-testid="plan-status"
        className="flex min-h-6 items-center gap-1.5 text-sm font-semibold"
      >
        {status === copy.copied || status === copy.saved ? (
          <Check className="h-4 w-4 text-olive" aria-hidden="true" />
        ) : null}
        {status}
      </p>
      {manualText && (
        <textarea
          readOnly
          rows={6}
          value={manualText}
          aria-label={copy.copySummary}
          onFocus={(event) => event.target.select()}
          className="field mt-2 text-sm"
        />
      )}
      {savedPlans.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-2 text-base font-extrabold">{copy.savedPlans}</h3>
          <SavedPlans
            onOpen={(saved) => {
              setName(saved.name);
              setStatus("");
              onOpen(saved);
            }}
          />
        </div>
      )}
    </section>
  );
}
