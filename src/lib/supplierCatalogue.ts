import inventory from "../../data/supplier-inventory.json";
import type { ActiveLocale } from "@/config/locales";

export function getSupplierCards() {
  return inventory.listings.flatMap((listing) =>
    Array.from({ length: listing.cards }, (_, index) => ({
      ...listing,
      cardId: `${listing.id}-${index + 1}`,
    })),
  );
}

export const supplierCardCount = getSupplierCards().length;

// Interface copy is localized; listing titles and duration stay in their source language.
export const supplierCatalogueCopy = {
  en: ["Supplier catalogue", "View all {n} supplier listings", "Source listings from Tours Sans Soucis. These are not all confirmed Adaymore offers. Availability, price and inclusions require confirmation.", "On request", "View Adaymore tour", "View original listing", "Back to Djerba", "Listing details", "Departure", "Duration", "Category"],
  pl: ["Katalog dostawcy", "Zobacz wszystkie oferty dostawcy ({n})", "Oferty źródłowe Tours Sans Soucis. Nie wszystkie są potwierdzonymi ofertami Adaymore. Dostępność, cena i zakres usług wymagają potwierdzenia.", "Na zapytanie", "Zobacz wycieczkę Adaymore", "Zobacz oryginalną ofertę", "Wróć na Dżerbę", "Szczegóły oferty", "Wyjazd z", "Czas trwania", "Kategoria"],
  fr: ["Catalogue du prestataire", "Voir toutes les offres du prestataire ({n})", "Offres de référence de Tours Sans Soucis. Toutes ne sont pas des offres Adaymore confirmées. La disponibilité, le prix et les prestations restent à confirmer.", "Sur demande", "Voir l’excursion Adaymore", "Voir l’annonce d’origine", "Retour à Djerba", "Détails de l’offre", "Départ", "Durée", "Catégorie"],
  de: ["Anbieterkatalog", "Alle Angebote des Anbieters ansehen ({n})", "Referenzangebote von Tours Sans Soucis. Nicht alle sind bestätigte Angebote von Adaymore. Verfügbarkeit, Preis und Leistungen müssen bestätigt werden.", "Auf Anfrage", "Adaymore-Ausflug ansehen", "Originalangebot ansehen", "Zurück nach Djerba", "Angebotsdetails", "Abfahrt", "Dauer", "Kategorie"],
  it: ["Catalogo del fornitore", "Vedi tutte le offerte del fornitore ({n})", "Offerte di riferimento di Tours Sans Soucis. Non tutte sono offerte confermate di Adaymore. Disponibilità, prezzo e servizi inclusi sono da confermare.", "Su richiesta", "Vedi l’escursione Adaymore", "Vedi l’offerta originale", "Torna a Djerba", "Dettagli dell’offerta", "Partenza", "Durata", "Categoria"],
  bs: ["Katalog dobavljača", "Pogledaj svih {n} oglasa dobavljača", "Referentni oglasi Tours Sans Soucis. Nisu svi potvrđena ponuda Adaymorea. Dostupnost, cijenu i uključene usluge potrebno je potvrditi.", "Na upit", "Pogledaj izlet na Adaymoreu", "Pogledaj originalni oglas", "Nazad na Džerbu", "Detalji oglasa", "Polazak", "Trajanje", "Kategorija"],
} as const satisfies Record<ActiveLocale, readonly string[]>;

export interface SupplierReferenceCardData {
  cardId: string;
  sourceId: string;
  title: string;
  duration: string;
  departure: string;
  group: "island" | "days" | "journeys";
  sourceUrl: string;
  href?: string;
  requestLabel: string;
  detailsLabel: string;
  sourceLabel: string;
  departureLabel: string;
}

export interface DestinationSupplierCards {
  primary: Record<string, { id: string; cardId: string }>;
  extra: SupplierReferenceCardData[];
}
