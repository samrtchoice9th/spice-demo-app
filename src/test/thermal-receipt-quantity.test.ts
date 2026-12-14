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
  expect(payload).toMatch(/Chilli\s+1kg\s+1400\.00\s+1400\.00/);
  expect(payload).toMatch(/Turmeric\s+500g\s+900\.00\s+450\.00/);
  expect(payload).toMatch(/Clove\s+1\.25kg\s+1000\.00\s+1250\.00/);
  expect(payload).toMatch(/Cumin\s+125\.5g\s+1000\.00\s+125\.50/);
});
