import { LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";

export const SUPPORTED_CURRENCIES = ["EUR", "PLN", "TND"] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: SupportedCurrency = "EUR";

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  rateFromEur: number;
  decimals: number;
}

/**
 * Display conversion factors relative to EUR.
 * Production settlement rates must come from Travline/payment provider configuration.
 */
export const CURRENCY_CONFIG: Record<SupportedCurrency, CurrencyConfig> = {
  EUR: {
    code: "EUR",
    symbol: "€",
    name: "Euro",
    rateFromEur: 1,
    decimals: 0,
  },
  PLN: {
    code: "PLN",
    symbol: "zł",
    name: "Polish Złoty",
    rateFromEur: 4.3,
    decimals: 0,
  },
  TND: {
    code: "TND",
    symbol: "TND",
    name: "Tunisian Dinar",
    rateFromEur: 3.35,
    decimals: 0,
  },
};

export function convertFromEur(
  amountInEur: number,
  targetCurrency: SupportedCurrency = DEFAULT_CURRENCY,
): number {
  const rate = CURRENCY_CONFIG[targetCurrency]?.rateFromEur ?? 1;
  return Math.round(amountInEur * rate * 100) / 100;
}

export function formatPrice(
  amount: number | null | undefined,
  currency: SupportedCurrency = DEFAULT_CURRENCY,
  options: {
    convertFromBaseEur?: boolean;
    showDecimals?: boolean;
    onRequestLabel?: string;
    locale?: ActiveLocale;
  } = {},
): string {
  const {
    convertFromBaseEur = false,
    showDecimals,
    locale = "en",
    onRequestLabel = tx(locale, "On request", "Cena na zapytanie"),
  } = options;

  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return onRequestLabel;
  }

  const converted = convertFromBaseEur
    ? convertFromEur(amount, currency)
    : amount;
  const hasFraction = Math.abs(converted % 1) > 0.001;
  const useDecimals = showDecimals ?? hasFraction;
  const intlLocale = locale === "en" ? "en-IE" : LOCALE_REGISTRY[locale].intlLocale;

  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: useDecimals ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0,
  }).format(converted);
}
