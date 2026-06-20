export const CURRENCIES = [
  { code: "NGN", name: "Nigerian Naira",      symbol: "₦",   fractionDigits: 0 },
  { code: "GHS", name: "Ghanaian Cedi",       symbol: "GH₵", fractionDigits: 0 },
  { code: "ZAR", name: "South African Rand",  symbol: "R",   fractionDigits: 2 },
  { code: "KES", name: "Kenyan Shilling",     symbol: "KSh", fractionDigits: 0 },
  { code: "UGX", name: "Ugandan Shilling",    symbol: "USh", fractionDigits: 0 },
  { code: "TZS", name: "Tanzanian Shilling",  symbol: "TSh", fractionDigits: 0 },
  { code: "USD", name: "US Dollar",           symbol: "$",   fractionDigits: 2 },
  { code: "EUR", name: "Euro",                symbol: "€",   fractionDigits: 2 },
  { code: "GBP", name: "British Pound",       symbol: "£",   fractionDigits: 2 },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code);

export function getCurrencyInfo(code: string) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function getCurrencySymbol(code: string): string {
  return getCurrencyInfo(code).symbol;
}

export function getCurrencyFractionDigits(code: string): number {
  return getCurrencyInfo(code).fractionDigits;
}
