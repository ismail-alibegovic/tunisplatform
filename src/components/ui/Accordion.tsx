"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccordionItem {
  id: string;
  title: string;
  meta?: string;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}

export function Accordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className,
}: AccordionProps) {
  const baseId = useId();
  const [openIds, setOpenIds] = useState<string[]>(defaultOpenIds);

  const toggleItem = (id: string) => {
    setOpenIds((current) => {
      const isOpen = current.includes(id);
      if (isOpen) {
        return current.filter((item) => item !== id);
      }
      return allowMultiple ? [...current, id] : [id];
    });
  };

  return (
    <div
      className={cn(
        "divide-y divide-sand border-b border-t-2 border-b-sand border-t-ink",
        className,
      )}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-accent cursor-pointer"
              >
                <span className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3.5">
                  {item.meta && (
                    <span className="tabular-nums text-[13px] text-petrol">
                      {item.meta}
                    </span>
                  )}
                  <span className="text-[17px] font-bold leading-snug tracking-[-0.02em] text-ink">
                    {item.title}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-slate transition-transform duration-200",
                    isOpen && "rotate-180 text-accent",
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="max-w-[40rem] pb-5 leading-relaxed text-slate"
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
