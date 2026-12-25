import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AddItemDialog } from '@/components/AddItemDialog';
import { formatReceiptQuantity, parseSalesQuantity } from '@/lib/pos-pricing';

const { addProduct, updateProduct } = vi.hoisted(() => ({
  addProduct: vi.fn(), updateProduct: vi.fn(),
}));
vi.mock('@/contexts/ProductsContext', () => ({
  useProducts: () => ({ products: [], addProduct, updateProduct }),
}));

it('suggests a spelling and saves packets as whole units', async () => {
  render(<AddItemDialog isOpen onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/Item Name/), { target: { value: 'Chilli Powdr' } });
  fireEvent.click(screen.getByText('Chilli Powder'));
  fireEvent.change(screen.getByLabelText('Quantity unit'), { target: { value: 'Packet' } });
  fireEvent.click(screen.getByText('Add Item'));
  await waitFor(() => expect(addProduct).toHaveBeenCalledWith(expect.objectContaining({
    name: 'Chilli Powder', unit: 'Packet',
  })));
  expect(parseSalesQuantity('500', 'Packet')).toBe(500);
  expect(formatReceiptQuantity(2, 'Packet')).toBe('2pkt');
});

it('updates name, unit and selling price together without changing stock or cost', async () => {
  const product = {
    id: 'tea', name: 'Tea', price: 100, current_stock: -1, avg_cost: 50,
    created_at: '', updated_at: '', user_id: 'user',
  };
  render(<AddItemDialog isOpen product={product} onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/Item Name/), { target: { value: 'Tea Bags' } });
  fireEvent.change(screen.getByLabelText('Quantity unit'), { target: { value: 'Box' } });
  fireEvent.change(screen.getByLabelText(/Sales price/), { target: { value: '250.50' } });
  fireEvent.click(screen.getByText('Save Changes'));
  await waitFor(() => expect(updateProduct).toHaveBeenCalledWith('tea', {
    name: 'Tea Bags', unit: 'Box', price: 250.5,
  }));
  expect(formatReceiptQuantity(3, 'Box')).toBe('3box');
});
