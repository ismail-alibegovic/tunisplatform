import {
  getStoredCustomTripQuotes,
  saveCustomTripQuote,
} from "@/lib/storage";
import { generateBookingReference } from "@/lib/utils";
import {
  CustomTripRequestSchema,
  type CustomTripRequest,
} from "@/types/domain";

export interface QuoteService {
  listQuotes(): CustomTripRequest[];
  getQuoteByReference(reference: string): CustomTripRequest | undefined;
  submitCustomTripRequest(
    input: Omit<CustomTripRequest, "id" | "reference" | "status" | "createdAt">,
  ): CustomTripRequest;
}

export class LocalQuoteService implements QuoteService {
  listQuotes(): CustomTripRequest[] {
    return getStoredCustomTripQuotes();
  }

  getQuoteByReference(reference: string): CustomTripRequest | undefined {
    const normalized = reference.trim().toUpperCase();
    return getStoredCustomTripQuotes().find(
      (q) => q.reference?.toUpperCase() === normalized,
    );
  }

  submitCustomTripRequest(
    input: Omit<CustomTripRequest, "id" | "reference" | "status" | "createdAt">,
  ): CustomTripRequest {
    const validated = CustomTripRequestSchema.parse(input);
    const reference = generateBookingReference("TNQ");
    const created: CustomTripRequest = {
      ...validated,
      id: `quote-${Date.now()}`,
      reference,
      status: "submitted",
      createdAt: new Date().toISOString(),
    };
    saveCustomTripQuote(created);
    return created;
  }
}

export const quoteService: QuoteService = new LocalQuoteService();
