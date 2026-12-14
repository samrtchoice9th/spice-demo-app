// Bare quantities are kilograms; an explicit g suffix converts grams to kg.
export function parsePOSQuantity(text: string): number {
  const match = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(kg|g)?$/i.exec(text.trim());
  if (!match?.[1]) return 0;
  return Number(match[1]) / (match[2]?.toLowerCase() === 'g' ? 1000 : 1);
}

const receiptWeight = new Intl.NumberFormat('en', {
  useGrouping: false,
  maximumFractionDigits: 9,
});

export function formatReceiptQuantity(kg: number): string {
  if (kg !== 0 && Math.abs(kg) < 1) return `${receiptWeight.format(kg * 1000)}g`;
  return `${receiptWeight.format(kg)}kg`;
}

export function lineAmount(qty: number, rate: number): number {
  return Math.round((qty * rate + Number.EPSILON) * 100) / 100;
}

export function rateFromAmount(qty: number, amount: number): number {
  return qty > 0 ? amount / qty : 0;
}
