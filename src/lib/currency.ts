export type CurrencyCode = "INR" | "USD" | "EUR";

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; rateFromInr: number; label: string }
> = {
  INR: { symbol: "₹", rateFromInr: 1, label: "₹ INR" },
  USD: { symbol: "$", rateFromInr: 0.0118, label: "$ USD" },
  EUR: { symbol: "€", rateFromInr: 0.0109, label: "€ EUR" },
};

export function formatMoney(amountInr: number, currency: string = "INR"): string {
  const code = (currency in CURRENCY_META ? currency : "INR") as CurrencyCode;
  const meta = CURRENCY_META[code];
  const converted = amountInr * meta.rateFromInr;
  return `${meta.symbol}${converted.toFixed(2)}`;
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}
