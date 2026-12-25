export const productUnits = ['kg', 'Bottle', 'Pieces', 'Can', 'Tin', 'Packet', 'Box'] as const;
export type ProductUnit = typeof productUnits[number];

export const shortUnit: Record<ProductUnit, string> = {
  kg: 'kg', Bottle: 'btl', Pieces: 'pcs', Can: 'can', Tin: 'tin', Packet: 'pkt', Box: 'box',
};
