import { notFound } from "next/navigation";
import { CircuitDetail } from "@/components/journeys/CircuitDetail";
import type { ActiveLocale } from "@/config/locales";
import { getCircuitPlan } from "@/lib/circuitPlan";
import { toCircuitSummary } from "@/lib/circuitView";
import { getRoadRoutes } from "@/lib/data";
import { toVipFaqs, toVipTours } from "@/lib/inclusions";
import {
  getLocalizedCircuits,
  getLocalizedDestinations,
  getLocalizedTourFaqs,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

/** One circuit page; the VIP section shows it with VIP packages only. */
export async function CircuitPage({
  lang,
  slug,
  vip = false,
}: {
  lang: ActiveLocale;
  slug: string;
  vip?: boolean;
}) {
  const [all, roads, cities, faqs, photo] = await Promise.all([
    getLocalizedCircuits(lang),
    getRoadRoutes(slug),
    getLocalizedDestinations(lang),
    getLocalizedTourFaqs(slug, lang),
    getPhotoLookup(lang),
  ]);
  const circuits = vip ? toVipTours(all) : all;
  const tour = circuits.find((circuit) => circuit.slug === slug);
  if (!tour) notFound();

  // The three routes closest in length, so the next idea fits the same holiday.
  const others = circuits
    .filter((circuit) => circuit.slug !== slug)
    .sort(
      (a, b) =>
        Math.abs(a.durationDays - tour.durationDays) -
        Math.abs(b.durationDays - tour.durationDays),
    )
    .slice(0, 3)
    .map(toCircuitSummary);

  const safePhoto = (id: string) => {
    try {
      return photo(id);
    } catch {
      return null;
    }
  };
  const plan = getCircuitPlan(tour, lang, safePhoto);

  return (
    <CircuitDetail
      tour={tour}
      plan={plan}
      roads={roads}
      cities={cities}
      photos={Object.fromEntries(
        tour.checkpoints.flatMap(({ imageId }) =>
          imageId ? [[imageId, photo(imageId)]] : [],
        ),
      )}
      faqs={vip ? toVipFaqs(faqs) : faqs}
      others={others}
      vip={vip}
    />
  );
}
