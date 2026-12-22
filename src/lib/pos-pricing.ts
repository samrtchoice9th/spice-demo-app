import { shortUnit, type ProductUnit } from './product-units';

// Bare quantities are kilograms; an explicit g suffix converts grams to kg.
export function parsePOSQuantity(text: string, unit: ProductUnit = 'kg'): number {
  if (unit !== 'kg') {
    const count = Number(text);
    return /^\d+$/.test(text.trim()) && Number.isSafeInteger(count) ? count : 0;
  }
  const match = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(kg|g)?$/i.exec(text.trim());
  if (!match?.[1]) return 0;
  return Number(match[1]) / (match[2]?.toLowerCase() === 'g' ? 1000 : 1);
}

export function parseSalesQuantity(text: string, unit: ProductUnit = 'kg'): number {
  if (unit !== 'kg') return parsePOSQuantity(text, unit);
  const input = text.trim();
  const qty = parsePOSQuantity(input);
  // Sales accepts gram shorthand such as 500 alongside 500g and 0.5kg.
  return /^[+-]?\d+$/.test(input) && Math.abs(qty) >= 100 ? qty / 1000 : qty;
}

const receiptWeight = new Intl.NumberFormat('en', {
  useGrouping: false,
  maximumFractionDigits: 9,
});

export function formatReceiptQuantity(kg: number, unit: ProductUnit = 'kg'): string {
  if (unit !== 'kg') return `${kg}${shortUnit[unit]}`;
  if (kg !== 0 && Math.abs(kg) < 1) return `${receiptWeight.format(kg * 1000)}g`;
  return `${receiptWeight.format(kg)}kg`;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function lineAmount(qty: number, rate: number): number {
  return roundMoney(qty * rate);
}

export function salesLineAmount(qty: number, rate: number, amount: number): number {
  return Math.min(Math.max(0, lineAmount(qty, rate)), Math.max(0, roundMoney(amount)));
}

export function lineDiscount(qty: number, rate: number, amount: number): number {
  return Math.max(0, roundMoney(lineAmount(qty, rate) - amount));
}

export function rateFromAmount(qty: number, amount: number): number {
  return qty > 0 ? amount / qty : 0;
}
