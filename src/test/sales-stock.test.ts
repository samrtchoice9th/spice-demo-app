import { expect, it, vi } from 'vitest';
import { handleManageReceipt } from '@/server/manage-receipt.server';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from, auth: { getUser: async () => ({ data: { user: { id: 'user' } } }) } },
}));

it('allows creating and editing sales without purchases but still checks stock reductions', async () => {
  const product = { id: 'p', name: 'Clove', current_stock: 0, avg_cost: 0 };
  const receipt = { id: 'r', shop_id: 'shop', type: 'sales', receipt_items: [] };
  from.mockImplementation((table: string) => {
    const row = table === 'products' ? product : receipt;
    return {
      data: [row],
      select() { return this; },
      eq() { return this; },
      order() { return this; },
      limit() { return this; },
      in() { return this; },
      single: async () => ({ data: row }),
      maybeSingle: async () => ({ data: row }),
      insert(values: object) {
        if (table === 'receipt_items') Object.assign(receipt, { receipt_items: values });
        else Object.assign(row, values);
        return this;
      },
      update(values: object) { Object.assign(row, values); return this; },
      delete() { return this; },
    };
  });
  const submit = (action: string, type: string, qty: number) =>
    handleManageReceipt(new Request('https://example.org/api/manage-receipt', {
      method: 'POST',
      headers: { Authorization: 'Bearer test' },
      body: JSON.stringify({
        action, type, receipt_id: 'r', totalAmount: qty * 100,
        items: [{ itemName: 'Clove', qty, price: 100, total: qty * 100 }],
      }),
    }));
  expect((await submit('create', 'reduce', 1)).status).toBe(400);
  expect((await submit('create', 'sales', 2)).status).toBe(200);
  expect((await submit('update', 'sales', 3)).status).toBe(200);
  expect(product.current_stock).toBe(-3);
});
