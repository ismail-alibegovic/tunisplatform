import type { ActiveLocale } from "@/config/locales";
import { pickCopy, tx } from "./catalog";

const en = {
  metaTitle: "Excursion packages",
  eyebrow: "Excursion packages",
  title: "Discover more. Pay less.",
  body: "Book several excursions together and the package costs less than booking them one by one.",
  homeTitle: "Discover more. Pay less.",
  homeBody: "Excursions that fit together in one holiday, for less than booking them one by one.",
  homeCta: "All packages",
  excursions: (n: number) => `${n} excursions`,
  days: (n: number) => `at least ${n} days`,
  from: "From",
  separately: "Separately",
  packagePrice: "Package",
  save: "You save",
  perPerson: "per person",
  view: "View package",
  book: "Book package",
  included: "Included excursions",
  cities: "Departure towns",
  season: "Runs",
  priceFrom: (city: string) => `Prices from ${city}`,
  byTown: "Price by town",
  town: "Town",
  proposed: "Proposed package and discount, pending operator approval. Prices are the current individual prices, per adult, Standard.",
  standardNote: "Standard excursions, per adult. VIP and options such as a camp night are chosen in the planner.",
  back: "All packages",
  // The planner
  planTitle: "Package",
  eligible: "Package discount applied",
  notEligible: "No package discount yet",
  issue: {
    missing: (title: string) => `${title} is not in the plan.`,
    city: (title: string) => `${title} does not leave from the town chosen for it.`,
    "on-request": (title: string) => `${title} is on request from this town.`,
    clash: (title: string) => `${title} clashes with another trip.`,
  },
  remove: "Remove package",
  restore: "Add the missing excursions",
  subtotal: "Excursions",
  supplements: "Options chosen",
  discount: "Package discount",
  total: "Per adult",
  party: (who: string) => `For ${who}`,
  option: "Option",
  planNote: "Proposed package discount, pending operator approval. It applies once, to the package's own excursions, not to options.",
};

const pl: typeof en = {
  metaTitle: "Pakiety wycieczek",
  eyebrow: "Pakiety wycieczek",
  title: "Zobacz więcej. Zapłać mniej.",
  body: "Zarezerwuj kilka wycieczek razem, a pakiet kosztuje mniej niż każda z nich osobno.",
  homeTitle: "Zobacz więcej. Zapłać mniej.",
  homeBody: "Wycieczki, które pasują do jednego urlopu, taniej niż rezerwowane osobno.",
  homeCta: "Wszystkie pakiety",
  excursions: (n: number) => `wycieczki: ${n}`,
  days: (n: number) => `co najmniej ${n} dni`,
  from: "Od",
  separately: "Osobno",
  packagePrice: "Pakiet",
  save: "Oszczędzasz",
  perPerson: "za osobę",
  view: "Zobacz pakiet",
  book: "Zarezerwuj pakiet",
  included: "Wycieczki w pakiecie",
  cities: "Miasta wyjazdu",
  season: "Termin",
  priceFrom: (city: string) => `Ceny z: ${city}`,
  byTown: "Cena według miasta",
  town: "Miasto",
  proposed: "Proponowany pakiet i rabat, czekają na akceptację organizatora. Ceny to aktualne ceny wycieczek, za osobę dorosłą, Standard.",
  standardNote: "Wycieczki Standard, za osobę dorosłą. VIP i opcje, np. nocleg w obozie, wybierasz w planerze.",
  back: "Wszystkie pakiety",
  planTitle: "Pakiet",
  eligible: "Rabat pakietowy naliczony",
  notEligible: "Rabat pakietowy jeszcze nie przysługuje",
  issue: {
    missing: (title: string) => `Brak w planie: ${title}.`,
    city: (title: string) => `${title}: brak wyjazdu z wybranego miasta.`,
    "on-request": (title: string) => `${title}: cena na zapytanie z tego miasta.`,
    clash: (title: string) => `${title}: koliduje z inną wycieczką.`,
  },
  remove: "Usuń pakiet",
  restore: "Dodaj brakujące wycieczki",
  subtotal: "Wycieczki",
  supplements: "Wybrane opcje",
  discount: "Rabat pakietowy",
  total: "Za osobę dorosłą",
  party: (who: string) => `Razem: ${who}`,
  option: "Opcja",
  planNote: "Proponowany rabat pakietowy, czeka na akceptację organizatora. Naliczany raz, tylko od wycieczek pakietu, nie od opcji.",
};

export type PackagesCopy = typeof en;

export function getPackagesCopy(locale: ActiveLocale): PackagesCopy {
  return pickCopy(locale, en, pl, "packages");
}

/** Shown beside a price: who set it. */
export function priceStatusLabel(
  status: string | undefined,
  locale: ActiveLocale,
): string | null {
  if (status !== "proposed") return null;
  return tx(
    locale,
    "Indicative price, pending operator approval.",
    "Cena orientacyjna, czeka na akceptację organizatora.",
  );
}
