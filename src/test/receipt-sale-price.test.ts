import { beforeEach, describe, expect, it, vi } from 'vitest';
import { receiptService } from '@/services/receiptService';
import type { Receipt } from '@/contexts/ReceiptsContext';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/lib/manage-receipt-client', () => ({ invokeManageReceipt: invoke }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const purchase: Omit<Receipt, 'id' | 'date' | 'time'> = {
  type: 'purchase',
  items: [{ id: 'line-1', itemName: 'Clove', qty: 2, price: 800, total: 1600, salePrice: 1000 }],
  totalAmount: 1600,
};

beforeEach(() => {
  invoke.mockReset();
  invoke.mockResolvedValue({ data: { id: 'receipt-1' }, error: null });
});

describe('purchase selling price', () => {
  it('sends the entered Rs.1000 selling rate separately from Rs.800 purchase cost on create', async () => {
    await receiptService.createReceipt(purchase);
    expect(invoke).toHaveBeenCalledWith(expect.objectContaining({
      action: 'create',
      items: [expect.objectContaining({ price: 800, salePrice: 1000, total: 1600 })],
    }));
  });

  it('preserves the entered selling price when updating a purchase', async () => {
    await receiptService.updateReceipt('receipt-1', purchase);
    expect(invoke).toHaveBeenCalledWith(expect.objectContaining({
      action: 'update',
      items: [expect.objectContaining({ salePrice: 1000 })],
    }));
  });

  it('does not invent a selling price for lines without one', async () => {
    await receiptService.createReceipt({
      type: 'sales', totalAmount: 500,
      items: [{ id: 'sale-line', itemName: 'Clove', qty: 0.5, price: 1000, total: 500 }],
    });
    const payload = invoke.mock.calls[0]?.[0];
    expect(payload?.items[0]).not.toHaveProperty('salePrice');
  });
});