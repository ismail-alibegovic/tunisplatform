"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

/** The first few items of a list, and a button that opens the rest in place. */
export function RevealList({
  items,
  first,
  label,
  className,
  testId,
}: {
  items: { key: string; node: ReactNode }[];
  first: number;
  label: string;
  className?: string;
  testId: string;
}) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, first);
  return (
    <>
      <ul data-testid={`${testId}-list`} className={className}>
        {shown.map(({ key, node }) => (
          <li key={key} className="flex">
            {node}
          </li>
        ))}
      </ul>
      {shown.length < items.length && (
        <Button
          variant="petrol"
          size="lg"
          className="mt-9"
          data-testid={`${testId}-show-all`}
          onClick={() => setOpen(true)}
        >
          {label}
        </Button>
      )}
    </>
  );
}
