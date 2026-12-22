export const productUnits = ['kg', 'Bottle', 'Pieces', 'Can', 'Tin'] as const;
export type ProductUnit = typeof productUnits[number];

export const shortUnit: Record<ProductUnit, string> = {
  kg: 'kg', Bottle: 'btl', Pieces: 'pcs', Can: 'can', Tin: 'tin',
};
