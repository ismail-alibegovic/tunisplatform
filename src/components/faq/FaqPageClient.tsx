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
    <div className="space-y-8">
      {/* Category Chips & Search */}
      <div className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5 space-y-4">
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
            className="w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory pl-10 pr-11 py-2.5 text-base sm:text-sm text-charcoal focus:border-mediterranean"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isPl ? "Wyczyść wyszukiwanie" : "Clear search query"}
              className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-[44px] w-[44px] items-center justify-center text-slate hover:text-charcoal cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          className="flex flex-nowrap gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0"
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
              "inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-[3px] border px-3.5 py-2 text-sm sm:text-xs font-semibold transition-colors cursor-pointer",
              activeGroupId === "all"
                ? "border-terracotta bg-terracotta text-ivory"
                : "border-sand bg-ivory text-charcoal hover:bg-linen",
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
                "inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-[3px] border px-3.5 py-2 text-sm sm:text-xs font-semibold transition-colors cursor-pointer",
                activeGroupId === g.id
                  ? "border-terracotta bg-terracotta text-ivory"
                  : "border-sand bg-ivory text-charcoal hover:bg-linen",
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
        <div className="space-y-10">
          {visibleGroups.map((group) => (
            <section key={group.id} id={group.id} className="space-y-4">
              <div>
                <h2 className="font-serif text-[clamp(1.5rem,4.5vw,1.875rem)] leading-[1.2] sm:text-3xl font-medium text-charcoal">
                  {group.title}
                </h2>
                <p className="mt-1 max-w-[65ch] text-base sm:text-sm text-slate leading-relaxed">
                  {group.description}
                </p>
              </div>
              <Accordion
                items={group.items.map((item, idx) => ({
                  id: `${group.id}-${idx}`,
                  meta: String(idx + 1).padStart(2, "0"),
                  title: item.question,
                  content: (
                    <p className="max-w-[65ch] text-base sm:text-[15px] leading-[1.68] text-charcoal/85">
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
