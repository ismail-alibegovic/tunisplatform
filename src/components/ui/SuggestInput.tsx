"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import { cn } from "@/lib/utils";

/**
 * A text field that shows its suggestions as soon as it is touched and narrows
 * them with every letter. Whatever the guest types is taken as it is, so a
 * name missing from the list never stops them.
 */
export function SuggestInput({
  id,
  testId,
  value,
  onChange,
  search,
  disabled = false,
  placeholder,
  describedBy,
}: {
  id: string;
  testId: string;
  value: string;
  onChange: (value: string) => void;
  /** Suggestions for what is typed; every one of them for an empty text. */
  search: (query: string) => string[];
  disabled?: boolean;
  placeholder?: string;
  describedBy?: string;
}) {
  const { locale } = useLocale();
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const all = open ? search("") : [];
  // A name already picked opens the whole list again, to change it.
  const options = open ? (all.includes(value) ? all : search(value)) : [];
  const showList = open && options.length > 0;

  const openList = () => {
    if (open) return;
    setOpen(true);
    setActive(-1);
    // On a phone the keyboard takes half of the screen: the field goes to the
    // top, so that the list under it stays in sight.
    if (window.matchMedia("(max-width: 639px)").matches) {
      requestAnimationFrame(() => inputRef.current?.scrollIntoView({ block: "start" }));
    }
  };
  const pick = (option: string) => {
    onChange(option);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return openList();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = Math.min(Math.max(active + step, 0), options.length - 1);
      setActive(next);
      document.getElementById(`${uid}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && showList && active >= 0) {
      event.preventDefault();
      pick(options[active]);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        data-testid={testId}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${uid}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${uid}-${active}` : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={openList}
        onClick={openList}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="field mt-1.5 scroll-mt-28 pr-10"
      />
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-3.5 top-[1.4rem] h-4 w-4 text-accent transition-transform",
          open && "rotate-180",
          disabled && "opacity-40",
        )}
      />
      {showList && (
        <ul
          id={`${uid}-list`}
          role="listbox"
          className="absolute inset-x-0 z-20 mt-1 max-h-72 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl border border-ink/15 bg-paper py-1 shadow-lg"
        >
          {options.map((option, i) => (
            <li
              key={option}
              id={`${uid}-${i}`}
              role="option"
              aria-selected={option === value}
              data-testid={`${testId}-option`}
              // The field keeps the focus, so its blur does not close the list first.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(option)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center px-3.5 py-2 text-[15px] leading-snug",
                i === active && "bg-ink/5",
                option === value && "font-bold",
              )}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">
        {open ? tx(locale, "{0} hotels found", "Znaleziono hoteli: {0}", options.length) : ""}
      </p>
    </div>
  );
}
