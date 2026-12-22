import { HeartHandshake, Languages, MapPinned } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = [MapPinned, Languages, HeartHandshake];

/** What guests get from the team as a whole; no single person is named. */
export function TeamPoints({ points, className }: { points: string[][]; className?: string }) {
  return (
    <ul data-testid="team-points" className={cn("grid", className)}>
      {points.map(([title, text], i) => {
        const Icon = ICONS[i];
        return (
          <li key={title} className="flex gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-aqua text-petrol-deep">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="min-w-0 leading-snug text-slate">
              <strong className="mb-1 block text-lg font-extrabold leading-tight text-ink">{title}</strong>
              {text}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
