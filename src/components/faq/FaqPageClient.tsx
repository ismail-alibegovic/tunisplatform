"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Accordion } from "@/components/ui/Accordion";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

export interface FaqCategoryGroup {
  id: string;
  title: string;
  description: string;
  items: { question: string; answer: string }[];
}

export function FaqPageClient({ groups }: { groups: FaqCategoryGroup[] }) {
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
      {/* Category Pills & Search */}
      <div className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search FAQs (e.g. Kuriat weather, Skanes pickup, Sahara luggage, 30% deposit)…"
            aria-label="Search frequently asked questions"
            className="w-full rounded-[3px] border border-sand bg-ivory pl-9 pr-3 py-2 text-sm text-charcoal"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveGroupId("all")}
            className={cn(
              "rounded-[3px] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              activeGroupId === "all"
                ? "border-terracotta bg-terracotta text-ivory"
                : "border-sand bg-ivory text-charcoal hover:bg-linen",
            )}
          >
            All Topics
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGroupId(g.id)}
              className={cn(
                "rounded-[3px] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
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
          title="No matching questions found"
          description="Try clearing your search term or switching back to All Topics."
          actionLabel="Reset FAQ Filter"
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
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                  {group.title}
                </h2>
                <p className="mt-1 text-sm text-slate">{group.description}</p>
              </div>
              <Accordion
                items={group.items.map((item, idx) => ({
                  id: `${group.id}-${idx}`,
                  meta: String(idx + 1).padStart(2, "0"),
                  title: item.question,
                  content: <p>{item.answer}</p>,
                }))}
              />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
