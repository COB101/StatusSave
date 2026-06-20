import { getCurrencySymbol, getCurrencyFractionDigits } from "./currencies";

export function formatCurrency(amount: number, currency: string = "NGN"): string {
  const symbol = getCurrencySymbol(currency);
  const fractionDigits = getCurrencyFractionDigits(currency);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
  return `${symbol}${formatted}`;
}
