import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import Sales from '@/screens/Sales';
import type { Customer } from '@/services/customerService';

const { addReceipt, printReceipt, customer } = vi.hoisted(() => ({
  addReceipt: vi.fn(),
  printReceipt: vi.fn(),
  customer: { id: 'customer-1', name: 'Mafaz Hotel' },
}));
vi.mock('@/contexts/CustomersContext', () => ({ useCustomers: () => ({ customers: [customer] }) }));
vi.mock('@/contexts/ReceiptsContext', () => ({ useReceipts: () => ({ addReceipt }) }));
vi.mock('@/contexts/ProductsContext', () => {
  const products: never[] = [];
  return { useProducts: () => ({ products, refreshProducts: vi.fn() }) };
});
vi.mock('@/components/ReceiptPrintHandler', () => ({ useReceiptPrintHandler: () => ({ printReceipt }) }));
vi.mock('@/components/sales/ContactHistory', () => ({ ContactHistory: () => null }));
vi.mock('@/components/sales/CustomerSelect', () => ({
  CustomerSelect: ({ onSelect }: { onSelect: (selected: Partial<Customer>) => void }) =>
    <button onClick={() => onSelect(customer)}>Select Mafaz Hotel</button>,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      const query = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        maybeSingle: async () => ({ data: {
          date: '2026-12-14',
          receipt_items: [{ item_name: 'Clove', qty: 0.5, price: 1500, total: 650, created_at: '' }],
        } }),
      };
      return query;
    },
  },
}));

it('prints the selected customer and saved invoice after the sale form resets', async () => {
  localStorage.clear();
  addReceipt.mockImplementation(async receipt => ({
    ...receipt, id: 'saved-invoice-8436A1', date: '2026-12-14', time: '10:30 AM',
  }));
  render(<Sales />);
  fireEvent.click(screen.getByRole('button', { name: 'Select Mafaz Hotel' }));
  expect(await screen.findByDisplayValue('Clove')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Print' }));

  expect(addReceipt).toHaveBeenCalledWith(expect.objectContaining({ customer_id: 'customer-1' }));
  expect(printReceipt).toHaveBeenCalledWith(expect.objectContaining({
    id: 'saved-invoice-8436A1',
    customerName: 'Mafaz Hotel',
    totalAmount: 650,
  }));
});
