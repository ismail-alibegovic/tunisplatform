import {
  getStoredCustomTripQuotes,
  getTransferRequests,
  saveCustomTripQuote,
  saveTransferRequest,
} from "@/lib/storage";
import { generateBookingReference } from "@/lib/utils";
import {
  CustomTripRequestSchema,
  TransferRequestInputSchema,
  TransferRequestSchema,
  type CustomTripRequest,
  type TransferRequest,
  type TransferRequestInput,
} from "@/types/domain";

export interface QuoteService {
  listQuotes(): CustomTripRequest[];
  getQuoteByReference(reference: string): CustomTripRequest | undefined;
  submitCustomTripRequest(
    input: Omit<CustomTripRequest, "id" | "reference" | "status" | "createdAt">,
  ): CustomTripRequest;
  listTransferRequests(): TransferRequest[];
  getTransferRequestByReference(reference: string): TransferRequest | undefined;
  submitTransferRequest(input: TransferRequestInput): TransferRequest;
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
    const reference = generateBookingReference("DYQ");
    const created: CustomTripRequest = {
      ...validated,
      countrySlug: validated.countrySlug ?? "tunisia",
      id: `quote-${Date.now()}`,
      reference,
      status: "submitted",
      createdAt: new Date().toISOString(),
    };
    saveCustomTripQuote(created);
    return created;
  }

  listTransferRequests(): TransferRequest[] {
    return getTransferRequests();
  }

  getTransferRequestByReference(
    reference: string,
  ): TransferRequest | undefined {
    const normalized = reference.trim().toUpperCase();
    return getTransferRequests().find(
      (req) => req.reference.toUpperCase() === normalized,
    );
  }

  submitTransferRequest(input: TransferRequestInput): TransferRequest {
    const validated = TransferRequestInputSchema.parse(input);
    const reference = generateBookingReference("DYX");
    const created = TransferRequestSchema.parse({
      ...validated,
      id: `transfer-${Date.now()}`,
      reference,
      createdAt: new Date().toISOString(),
      demoOnly: true,
    });
    saveTransferRequest(created);
    return created;
  }
}

export const quoteService: QuoteService = new LocalQuoteService();
