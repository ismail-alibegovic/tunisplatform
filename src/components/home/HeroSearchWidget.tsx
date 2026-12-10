"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Compass, MapPin, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DEPARTURE_HUBS, EXPERIENCE_CATEGORIES } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { toIsoDateString } from "@/lib/utils";
import type { DepartureHubSlug, ExperienceCategorySlug } from "@/types/domain";

export function HeroSearchWidget() {
  const router = useRouter();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [cityOverride, setCityOverride] = useState<DepartureHubSlug | null>(
    null,
  );
  const [date, setDate] = useState<string>("");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">("all");
  const [travellers, setTravellers] = useState<string>("2");

  const city: DepartureHubSlug =
    cityOverride ?? (isHydrated ? preferredDepartureCity : "monastir");
  const minDate = toIsoDateString(new Date());

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPreferredDepartureCity(city);

    const params = new URLSearchParams();
    params.set("city", city);
    if (date) {
      params.set("date", date);
    }
    if (category && category !== "all") {
      params.set("category", category);
    }
    if (travellers) {
      params.set("travellers", travellers);
    }

    router.push(`/tours?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="hero-search-form"
      aria-label="Search Tunisia excursions by departure hub, date, and experience type"
      className="rounded-[4px] border border-sand bg-ivory p-3 sm:p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:gap-3">
        {/* Departure Hub */}
        <div className="lg:col-span-3">
          <label
            htmlFor="hero-city"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            <MapPin className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            <span>Departure Hub</span>
          </label>
          <select
            id="hero-city"
            data-testid="hero-city-select"
            value={city}
            onChange={(e) =>
              setCityOverride(e.target.value as DepartureHubSlug)
            }
            className="h-11 w-full rounded-[3px] border border-sand bg-linen/60 px-3 text-sm font-medium text-charcoal transition-colors hover:border-charcoal/40 focus:border-mediterranean focus:bg-ivory"
          >
            {DEPARTURE_HUBS.map((hub) => (
              <option key={hub.slug} value={hub.slug}>
                {hub.name}
                {hub.isPrimary ? " (Primary Hub)" : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div className="lg:col-span-3">
          <label
            htmlFor="hero-date"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            <Calendar className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
            <span>Preferred Date</span>
          </label>
          <input
            id="hero-date"
            type="date"
            min={minDate}
            data-testid="hero-date-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-full rounded-[3px] border border-sand bg-linen/60 px-3 text-sm font-medium text-charcoal transition-colors hover:border-charcoal/40 focus:border-mediterranean focus:bg-ivory"
          />
        </div>

        {/* Experience Type */}
        <div className="lg:col-span-3">
          <label
            htmlFor="hero-category"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            <Compass className="h-3.5 w-3.5 text-olive" strokeWidth={1.75} />
            <span>Experience Type</span>
          </label>
          <select
            id="hero-category"
            data-testid="hero-category-select"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ExperienceCategorySlug | "all")
            }
            className="h-11 w-full rounded-[3px] border border-sand bg-linen/60 px-3 text-sm font-medium text-charcoal transition-colors hover:border-charcoal/40 focus:border-mediterranean focus:bg-ivory"
          >
            <option value="all">All 5 Experience Styles</option>
            {EXPERIENCE_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Travellers */}
        <div className="sm:col-span-1 lg:col-span-1">
          <label
            htmlFor="hero-travellers"
            className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            <Users className="h-3.5 w-3.5 text-charcoal/70" strokeWidth={1.75} />
            <span>Guests</span>
          </label>
          <select
            id="hero-travellers"
            data-testid="hero-travellers-select"
            value={travellers}
            onChange={(e) => setTravellers(e.target.value)}
            className="h-11 w-full rounded-[3px] border border-sand bg-linen/60 px-2.5 text-sm font-medium text-charcoal transition-colors hover:border-charcoal/40 focus:border-mediterranean focus:bg-ivory"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((count) => (
              <option key={count} value={String(count)}>
                {count}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        <div className="sm:col-span-1 lg:col-span-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            data-testid="hero-search-submit"
            className="h-11 w-full"
          >
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Search</span>
          </Button>
        </div>
      </div>
    </form>
  );
}
