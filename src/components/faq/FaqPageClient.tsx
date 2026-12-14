"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Accordion } from "@/components/ui/Accordion";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLocale } from "@/context/LocaleContext";
import { cn } from "@/lib/utils";

export interface FaqCategoryGroup {
  id: string;
  title: string;
  description: string;
  items: { question: string; answer: string }[];
}

export function FaqPageClient({ groups }: { groups: FaqCategoryGroup[] }) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const [activeGroupId, setActiveGroupId] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .filter((g) => activeGroupId === "all" || g.id === activeGroupId)
      .map((g) => ({
        ...g,
        items: q
          ? g.items.filter(
              (item) =>
                item.question.toLowerCase().includes(q) ||
                item.answer.toLowerCase().includes(q),
            )
          : g.items,
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, activeGroupId, query]);

  return (
    <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[18rem_1fr]">
      {/* Category Chips & Search */}
      <div className="min-w-0 space-y-4 lg:sticky lg:top-28">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={messages.faq.searchPlaceholder}
            aria-label={messages.faq.searchPlaceholder}
            className="field !pl-10 !pr-11"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isPl ? "Wyczyść wyszukiwanie" : "Clear search query"}
              className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-[44px] w-[44px] items-center justify-center text-slate hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          className="rail-bleed flex snap-x gap-2 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:items-start lg:gap-1 lg:overflow-visible lg:px-0"
          role="group"
          aria-label={
            isPl ? "Filtruj pytania według tematu" : "Filter FAQ by topic"
          }
        >
          <button
            type="button"
            aria-pressed={activeGroupId === "all"}
            onClick={() => setActiveGroupId("all")}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 text-[15px] font-semibold transition-colors cursor-pointer",
              activeGroupId === "all"
                ? "border-petrol bg-petrol text-ivory"
                : "border-ink/20 text-ink hover:border-petrol lg:border-transparent lg:hover:bg-linen",
            )}
          >
            {messages.faq.allCategories}
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={activeGroupId === g.id}
              onClick={() => setActiveGroupId(g.id)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 text-[15px] font-semibold transition-colors cursor-pointer",
                activeGroupId === g.id
                  ? "border-petrol bg-petrol text-ivory"
                  : "border-ink/20 text-ink hover:border-petrol lg:border-transparent lg:hover:bg-linen",
              )}
            >
              {g.title}
            </button>
          ))}
        </div>
      </div>

      {/* FAQ Sections */}
      {visibleGroups.length === 0 ? (
        <EmptyState
          title={messages.faq.noMatches}
          description={
            isPl
              ? "Spróbuj wyczyścić wyszukiwane słowo lub wrócić do wszystkich tematów."
              : "Try clearing your search term or switching back to All Topics."
          }
          actionLabel={isPl ? "Wyczyść filtr FAQ" : "Reset FAQ Filter"}
          onAction={() => {
            setQuery("");
            setActiveGroupId("all");
          }}
        />
      ) : (
        <div className="min-w-0 space-y-12">
          {visibleGroups.map((group) => (
            <section key={group.id} id={group.id} className="scroll-mt-28 space-y-4">
              <div>
                <h2 className="text-2xl leading-tight sm:text-3xl">
                  {group.title}
                </h2>
                <p className="mt-1 max-w-[65ch] leading-relaxed text-slate">
                  {group.description}
                </p>
              </div>
              <Accordion
                items={group.items.map((item, idx) => ({
                  id: `${group.id}-${idx}`,
                  title: item.question,
                  content: (
                    <p className="max-w-[65ch] leading-relaxed text-ink/85">
                      {item.answer}
                    </p>
                  ),
                }))}
              />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
