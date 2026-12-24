import { afterEach, expect, it, vi } from 'vitest';
import { buildThermalHtml, printToRawBT } from '@/utils/printReceipt';

const items = [
  { id: 'whole', itemName: 'Chilli', qty: 1, price: 1400, total: 1400 },
  { id: 'half', itemName: 'Turmeric', qty: 0.5, price: 900, total: 450 },
  { id: 'mixed', itemName: 'Clove', qty: 1.25, price: 1000, total: 1250 },
  { id: 'fractional', itemName: 'Cumin', qty: 0.1255, price: 1000, total: 125.5 },
];
const receipt = { id: 'sample', date: '2026-12-14', time: '10:30 AM', items, totalAmount: 3225.5 };

afterEach(() => vi.unstubAllGlobals());

it('labels quantities in the thermal preview and desktop print HTML', () => {
  const doc = new DOMParser().parseFromString(buildThermalHtml(receipt), 'text/html');
  const quantities = [...doc.querySelectorAll('tbody tr > :nth-child(2)')].map(cell => cell.textContent);
  expect(quantities).toEqual(['1kg', '500g', '1.25kg', '125.5g']);
  expect(doc.body.textContent).toContain('TOTAL: Rs. 3225.50');
});

it('sends the same quantity units to RawBT', () => {
  const location = { href: '' };
  vi.stubGlobal('window', { location });
  vi.stubGlobal('navigator', { userAgent: 'Android' });

  expect(printToRawBT(receipt)).toBe(true);
  const encoded = location.href.split('#')[0]?.split('text=')[1] ?? '';
  const payload = decodeURIComponent(encoded);
  expect(payload).toMatch(/Chilli\s+1kg\s+1400\.0(?!\d)\s+1400\.0(?!\d)/);
  expect(payload).toMatch(/Turmeric\s+500g\s+900\.0(?!\d)\s+450\.0(?!\d)/);
  expect(payload).toMatch(/Clove\s+1\.25kg\s+1000\.0(?!\d)\s+1250\.0(?!\d)/);
  expect(payload).toMatch(/Cumin\s+125\.5g\s+1000\.0(?!\d)\s+125\.5(?!\d)/);
});

const discountedSale = {
  ...receipt,
  type: 'sales' as const,
  customerName: 'Mafaz & Sons',
  items: [
    { id: 'chilli', itemName: 'Chilli Pieces', qty: 0.5, price: 2400, total: 1100 },
    { id: 'turmeric', itemName: 'Turmeric', qty: 0.25, price: 4000, total: 980 },
    { id: 'curry', itemName: 'Curry', qty: 0.5, price: 1200, total: 600 },
  ],
  totalAmount: 2680,
  previousDue: 3000,
  due_amount: 680,
};

it('omits rates for customer sales and reconciles all discounts in the print summary', () => {
  const doc = new DOMParser().parseFromString(buildThermalHtml(discountedSale), 'text/html');
  const cells = [...doc.querySelectorAll('tbody tr:first-child td')].map(cell => cell.textContent);
  expect(doc.querySelector('.customer')?.textContent).toBe('Customer: Mafaz & Sons');
  expect(doc.querySelector('.receipt-meta')?.textContent).toContain('Date: 2026-12-14');
  expect(doc.body.textContent).not.toContain(receipt.time);
  expect([...doc.querySelectorAll('.receipt-footer > div')].slice(-2).map(line => line.textContent))
    .toEqual(['Software by Ihsan Ai solution', '0775925383']);
  expect([...doc.querySelectorAll('th')].map(cell => cell.textContent)).toEqual(['ITEM', 'QTY', 'AMT']);
  expect(doc.body.textContent).toContain('Due Amount: Rs. 3000.00');
  expect(doc.body.textContent).toContain('B/F: Rs. 3680.00');
  expect(cells).toEqual(['Chilli Pieces', '500g', '1100.0']);
  expect(doc.querySelectorAll('tbody tr')).toHaveLength(discountedSale.items.length);
  expect(doc.querySelector('tbody')?.textContent).not.toContain('Discount');
  expect(doc.body.textContent).not.toMatch(/Subtotal|Discount/);
  expect(doc.body.textContent).toContain('TOTAL: Rs. 2680.00');
});

it('keeps the discount summary on walk-in sales', () => {
  const html = buildThermalHtml({ ...discountedSale, customerName: null });
  expect(html).toContain('Subtotal');
  expect(html).toContain('Total Discount');
  expect(html).toContain('-Rs. 120.00');
});

it('prints customer sales without rates through RawBT', () => {
  const location = { href: '' };
  vi.stubGlobal('window', { location });
  vi.stubGlobal('navigator', { userAgent: 'Android' });

  expect(printToRawBT(discountedSale)).toBe(true);
  const payload = decodeURIComponent(location.href.split('#')[0]?.split('text=')[1] ?? '');
  expect(payload).toMatch(/Chilli Pieces\s+500g\s+1100\.0(?!\d)\nTurmeric/);
  expect(payload).toContain('Customer: Mafaz & Sons\n');
  expect(payload).toContain('Date: 2026-12-14\n');
  expect(payload).not.toContain(receipt.time);
  expect(payload).toContain('Software by Ihsan Ai solution\n0775925383');
  expect(payload).not.toMatch(/Subtotal|Discount/);
  expect(payload).toContain('\x1ba\x02TOTAL: Rs. 2680.00\nDue Amount: Rs. 3000.00');
  expect(payload).toContain('B/F: Rs. 3680.00');
});

it('keeps purchase prices per unit and only shows discounts when a sale has one', () => {
  const purchase = buildThermalHtml({ ...receipt, type: 'purchase' });
  expect(purchase).toContain('>PRICE</th>');
  expect(purchase).toContain('>900.0</td>');
  expect(purchase).not.toContain('Total Discount');

  const sale = buildThermalHtml({ ...receipt, type: 'sales' });
  expect(sale).toContain('>RATE</th>');
  expect(sale).toContain('>450.0</td>');
  expect(sale).not.toContain('Total Discount');
  expect(sale).not.toContain('Due Amount');
  expect(buildThermalHtml({ ...discountedSale, due_amount: 0 })).toContain('B/F: Rs. 3000.00');
});
