"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A section that a phone keeps folded to its heading. From tablets up it is
 * always open and the heading is not a button.
 */
export function PhoneFold({
  title,
  testId,
  heading: Heading = "h2",
  headingClassName,
  children,
}: {
  title: ReactNode;
  testId: string;
  heading?: "h2" | "h3";
  headingClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Heading className={cn("max-sm:hidden", headingClassName)}>{title}</Heading>
      <Heading className={cn("sm:hidden", headingClassName)}>
        <button
          type="button"
          data-testid={`${testId}-toggle`}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 text-left"
        >
          <span>{title}</span>
          <ChevronDown
            className={cn("h-5 w-5 shrink-0 text-accent transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </Heading>
      <div id={id} className={cn(!open && "max-sm:hidden")}>
        {children}
      </div>
    </>
  );
}
