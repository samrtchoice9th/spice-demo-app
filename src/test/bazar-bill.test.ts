import { expect, it } from 'vitest';
import { summarizeBills } from '@/utils/bazarBill';

it('includes older balances and counts initial cash and later payments once on the Colombo date', () => {
  const old = {
    customer_id: 'a', id: 'old', time: null, date: '2026-11-01', due_date: null,
    total_amount: 1000, paid_amount: 500, due_amount: 500,
    payments: [
      { amount: 200, payment_method: 'bank', created_at: '2026-12-21T18:29:00Z' },
      { amount: 100, payment_method: 'cash', created_at: '2026-12-21T18:30:00Z' },
    ],
  };
  const sale = {
    ...old, id: 'new', date: '2026-12-22', total_amount: 350, paid_amount: 150, due_amount: 200,
    payments: [{ amount: 50, payment_method: 'cash', created_at: '2026-12-22T09:00:00Z' }],
  };
  const accounts = summarizeBills([old, sale], sale.date);
  expect(accounts.get('a')).toEqual({ paid: 25000, due: 70000, sales: 35000, open: [old, sale] });
});
