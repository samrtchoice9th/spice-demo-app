import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardEvent } from 'react';
import { formatReceiptQuantity, lineAmount, parsePOSQuantity, parseSalesQuantity } from '@/lib/pos-pricing';
import { usePOSData } from '@/hooks/usePOSData';
import { SalesRowComponent } from '@/components/sales/SalesRow';
import { PaymentSection } from '@/components/sales/PaymentSection';

const { addReceipt, products } = vi.hoisted(() => ({
  addReceipt: vi.fn(),
  products: [{ id: 'chilli', name: 'Chilli Pieces', price: 2400 }],
}));
vi.mock('@/contexts/ReceiptsContext', () => ({ useReceipts: () => ({ addReceipt }) }));
vi.mock('@/contexts/ProductsContext', () => ({ useProducts: () => ({ refreshProducts: vi.fn(), products }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

beforeEach(() => {
  localStorage.clear();
  addReceipt.mockReset();
});
describe('POS prices', () => {
  it('keeps counted products in whole units even for large sales', () => {
    for (const unit of ['Bottle', 'Pieces', 'Can', 'Tin'] as const) {
      expect(parseSalesQuantity('500', unit)).toBe(500);
      expect(parsePOSQuantity('500g', unit)).toBe(0);
      expect(parseSalesQuantity('0.5', unit)).toBe(0);
    }
    expect(formatReceiptQuantity(3, 'Bottle')).toBe('3btl');
    expect(formatReceiptQuantity(500, 'Pieces')).toBe('500pcs');
  });

  it('accepts whole gram shorthand on Sales and keeps explicit units and decimal kilos', () => {
    expect(parseSalesQuantity('500')).toBe(0.5);
    expect(parseSalesQuantity('500g')).toBe(0.5);
    expect(parseSalesQuantity('0.5')).toBe(0.5);
    expect(parseSalesQuantity('2')).toBe(2);
    expect(parseSalesQuantity('100kg')).toBe(100);
    expect(parsePOSQuantity('500')).toBe(500);
  });

  it('keeps the weight-adjusted rate and shows amount reductions in the summary', () => {
    function SaleForm() {
      const pos = usePOSData('sales');
      const row = pos.rows[0];
      if (!row) throw new Error('Missing sale row');
      return (
        <>
          <table><tbody>
            <SalesRowComponent row={row} onUpdate={pos.updateRow} onDelete={pos.deleteRow}
              onKeyDown={pos.handleKeyDown} inputRefs={pos.inputRefs} />
          </tbody></table>
          <PaymentSection grandTotal={pos.grandTotal} discount={pos.discount} paidAmount={pos.paidAmount}
            onPaidAmountChange={pos.setPaidAmount} dueDate={pos.dueDate} onDueDateChange={pos.setDueDate} />
        </>
      );
    }

    render(<SaleForm />);
    vi.useFakeTimers();
    try {
      fireEvent.change(screen.getByPlaceholderText('Search item...'), { target: { value: 'Chilli' } });
      act(() => { vi.advanceTimersByTime(300); });
    } finally {
      vi.useRealTimers();
    }
    const item = screen.getByRole('button', { name: /Chilli Pieces.*2400\.00\/kg/ });
    fireEvent.mouseDown(item);

    const qty = screen.getByRole('textbox', { name: 'Quantity' });
    fireEvent.change(qty, { target: { value: '500' } });
    fireEvent.blur(qty);
    expect(qty).toHaveValue('500g');
    const rate = screen.getByRole('spinbutton', { name: 'Rate for quantity' });
    const amount = screen.getByRole('spinbutton', { name: 'Amount' });
    expect(screen.queryByRole('spinbutton', { name: 'Discount' })).not.toBeInTheDocument();
    expect(rate).toHaveValue(1200);
    expect(amount).toHaveValue(1200);

    fireEvent.change(amount, { target: { value: '1100' } });
    fireEvent.blur(amount);
    expect(rate).toHaveValue(1200);
    expect(amount).toHaveValue(1100);
    expect(screen.getByText('Discount −Rs. 100.00')).toBeInTheDocument();
    expect(screen.getAllByText('Rs. 1100.00')).toHaveLength(2);

    fireEvent.change(amount, { target: { value: '1150' } });
    expect(rate).toHaveValue(1200);
    expect(screen.getByText('Discount −Rs. 50.00')).toBeInTheDocument();
  });

  it('calculates Rs.500 for 500g at Rs.1000 per kg', () => {
    expect(lineAmount(parsePOSQuantity('500g'), 1000)).toBe(500);
  });
  it('accepts 0.5kg as the same half-kilogram quantity', () => {
    expect(lineAmount(parsePOSQuantity('0.5kg'), 1000)).toBe(500);
  });
  it('keeps a typed purchase unit cost unchanged at quantity 2', () => {
    const { result } = renderHook(() => usePOSData('purchase'));
    const id = result.current.rows[0]?.id;
    if (!id) throw new Error('Missing initial row');
    act(() => {
      result.current.updateRow(id, 'qty', 2);
      result.current.updateRow(id, 'price', 1000);
      result.current.updateRow(id, 'salePrice', 1250.75);
    });
    expect(result.current.rows[0]?.price).toBe(1000);
    expect(result.current.rows[0]?.salePrice).toBe(1250.75);
    expect(result.current.grandTotal).toBe(2000);
  });
  it('sums sales discounts and saves the original rate with each net amount', async () => {
    const { result } = renderHook(() => usePOSData('sales'));
    act(() => {
      result.current.loadItems([
        { name: 'Chilli powder', qty: 0.5, price: 2600 },
        { name: 'Curry powder', qty: 0.5, price: 1200 },
        { name: 'Turmeric', qty: 0.25, price: 4000 },
      ]);
      result.current.setSelectedContactId('customer-1');
      result.current.setPaidAmount(1000);
    });
    const [chilli, curry] = result.current.rows;
    if (!chilli || !curry) throw new Error('Missing sale items');
    expect(result.current.grandTotal).toBe(2900);

    act(() => result.current.updateRow(chilli.id, 'total', 1200));
    expect(result.current.rows[0]?.price).toBe(2600);
    expect(result.current.discount).toBe(100);
    expect(result.current.grandTotal).toBe(2800);

    act(() => result.current.updateRow(curry.id, 'total', 575));
    expect(result.current.discount).toBe(125);
    expect(result.current.grandTotal).toBe(2775);
    await act(async () => { await result.current.handleSave(); });

    expect(addReceipt).toHaveBeenCalledWith(expect.objectContaining({
      totalAmount: 2775,
      paid_amount: 1000,
      due_amount: 1775,
      items: [
        expect.objectContaining({ itemName: 'Chilli powder', qty: 0.5, price: 2600, total: 1200 }),
        expect.objectContaining({ itemName: 'Curry powder', qty: 0.5, price: 1200, total: 575 }),
        expect.objectContaining({ itemName: 'Turmeric', qty: 0.25, price: 4000, total: 1000 }),
      ],
    }));
  });
  it('restores the saved discount for a repeat order and recalculates when quantity changes', () => {
    const { result } = renderHook(() => usePOSData('sales'));
    act(() => result.current.loadItems([{ name: 'Chilli', qty: 0.5, price: 2600, total: 1200 }]));
    const row = result.current.rows[0];
    if (!row) throw new Error('Missing sale item');
    expect(result.current.discount).toBe(100);

    act(() => result.current.updateRow(row.id, 'qty', 1));
    expect(result.current.rows[0]?.price).toBe(2600);
    expect(result.current.grandTotal).toBe(2600);
    expect(result.current.discount).toBe(0);
  });
  it('asks for a corrected payment when a discount drops the total below the paid amount', async () => {
    const { result } = renderHook(() => usePOSData('sales'));
    act(() => {
      result.current.loadItems([{ name: 'Chilli', qty: 0.5, price: 2600, total: 1200 }]);
      result.current.setSelectedContactId('customer-1');
      result.current.setPaidAmount(1300);
    });
    await act(async () => { await result.current.handleSave(); });
    expect(addReceipt).not.toHaveBeenCalled();
    expect(result.current.paidAmount).toBe(1300);
  });
  it('Enter after sales amount adds the next row', () => {
    const { result } = renderHook(() => usePOSData('sales'));
    const id = result.current.rows[0]?.id;
    if (!id) throw new Error('Missing initial row');
    act(() => {
      result.current.updateRow(id, 'name', 'Clove');
      result.current.updateRow(id, 'qty', 0.5);
      result.current.updateRow(id, 'price', 1000);
    });
    act(() => result.current.handleKeyDown({ key: 'Enter', preventDefault: vi.fn() } as unknown as KeyboardEvent, id, 'price'));
    expect(result.current.rows).toHaveLength(2);
    expect(result.current.rows[1]?.name).toBe('');
  });
});
