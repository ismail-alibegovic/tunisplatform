import type { ActiveLocale } from "@/config/locales";
import type { DepartureHubSlug } from "@/types/domain";
import type { InitialCatalogueFilters } from "@/components/tours/catalogueFilters";

export const supplierCatalogueCopy = {
  en: ["Indicative price from", "View excursion", "Request this excursion", "Departure", "Duration", "Highlights", "Planned inclusions", "Not included", "Adaymore preview. Price, programme and availability are subject to operator confirmation before booking.", "per person", "per group (up to {n})", "Back to excursions", "Full itinerary and inclusions on request"],
  pl: ["Cena orientacyjna od", "Zobacz wycieczkę", "Zapytaj o wycieczkę", "Wyjazd z", "Czas trwania", "Najważniejsze punkty", "Planowane świadczenia", "Cena nie obejmuje", "Wersja demonstracyjna Adaymore. Cena, program i dostępność wymagają potwierdzenia przed rezerwacją.", "za osobę", "za grupę (do {n} osób)", "Wróć do wycieczek", "Pełny program i świadczenia na zapytanie"],
  fr: ["Tarif indicatif à partir de", "Voir l’excursion", "Demander cette excursion", "Départ", "Durée", "Temps forts", "Prestations prévues", "Non compris", "Aperçu Adaymore. Tarif, programme et disponibilité à confirmer avant la réservation.", "par personne", "par groupe (jusqu’à {n})", "Retour aux excursions", "Programme complet et prestations sur demande"],
  de: ["Richtpreis ab", "Ausflug ansehen", "Ausflug anfragen", "Abfahrt", "Dauer", "Höhepunkte", "Geplante Leistungen", "Nicht enthalten", "Adaymore-Vorschau. Preis, Programm und Verfügbarkeit müssen vor der Buchung bestätigt werden.", "pro Person", "pro Gruppe (bis {n} Personen)", "Zurück zu den Ausflügen", "Vollständiges Programm und Leistungen auf Anfrage"],
  it: ["Prezzo indicativo da", "Vedi l’escursione", "Richiedi questa escursione", "Partenza", "Durata", "Punti salienti", "Servizi previsti", "Non incluso", "Anteprima Adaymore. Prezzo, programma e disponibilità da confermare prima della prenotazione.", "a persona", "per gruppo (fino a {n} persone)", "Torna alle escursioni", "Programma completo e servizi su richiesta"],
  bs: ["Okvirno od", "Pogledaj izlet", "Pošalji upit za ovaj izlet", "Polazak", "Trajanje", "Najvažnije tačke", "Planirano u cijeni", "Nije uključeno", "Adaymore demo. Cijenu, program i dostupnost potvrđuje organizator prije rezervacije.", "po osobi", "po grupi (do {n} osoba)", "Nazad na izlete", "Cijeli program i uključene usluge na upit"],
} as const satisfies Record<ActiveLocale, readonly string[]>;

export interface SupplierReferenceCardData {
  cardId: string;
  sourceId: string;
  title: string;
  duration: string;
  departure: string;
  cities: DepartureHubSlug[];
  group: "island" | "days" | "journeys";
  href: string;
  price: string | null;
  amount: number | null;
  perPerson: boolean;
  hours: number | null;
  days: number | null;
  unit: string;
  cover?: { src: string; alt: string };
  legacySlug?: string;
}

export interface DestinationSupplierCards {
  extra: SupplierReferenceCardData[];
}


/** Filter on facts we have; don't infer confirmed availability or private status. */
export function filterOwnedCards(cards: SupplierReferenceCardData[], state: Omit<InitialCatalogueFilters, "sort" | "view">) {
  if (state.date || state.season !== "all" || state.returnBy !== "any" || state.tourType !== "all" ||
      state.category !== "all" || state.pick !== "all" || state.family || state.difficulty !== "all" ||
      state.language !== "all" || state.travellers || state.adults || state.children) return [];
  return cards.filter((card) => {
    if (state.city !== "all" && !card.cities.includes(state.city)) return false;
    if (state.q && !`${card.title} ${card.departure}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
      .includes(state.q.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase())) return false;
    if (state.maxPrice && (!card.perPerson || card.amount === null || card.amount > Number(state.maxPrice))) {
      if (!(state.includeOnRequest && card.amount === null)) return false;
    }
    switch (state.duration) {
      case "half-day": return card.hours !== null && card.hours <= 5;
      case "full-day": return card.days === 1 || (card.hours !== null && card.hours > 5);
      case "two-day": return card.days === 2;
      default: return true;
    }
  });
}
