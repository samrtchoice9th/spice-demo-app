import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardEvent } from 'react';
import { lineAmount, parsePOSQuantity, rateFromAmount } from '@/lib/pos-pricing';
import { usePOSData } from '@/hooks/usePOSData';

vi.mock('@/contexts/ReceiptsContext', () => ({ useReceipts: () => ({ addReceipt: vi.fn() }) }));
vi.mock('@/contexts/ProductsContext', () => ({ useProducts: () => ({ refreshProducts: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

beforeEach(() => localStorage.clear());
describe('POS prices', () => {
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
  it('updates rate and line total when the calculated sales amount is edited', () => {
    const { result } = renderHook(() => usePOSData('sales'));
    const id = result.current.rows[0]?.id;
    if (!id) throw new Error('Missing initial row');
    act(() => {
      result.current.updateRow(id, 'qty', 0.5);
      result.current.updateRow(id, 'price', 1000);
    });
    expect(result.current.grandTotal).toBe(500);
    act(() => result.current.updateRow(id, 'total', 450));
    expect(result.current.rows[0]?.price).toBe(rateFromAmount(0.5, 450));
    expect(result.current.rows[0]?.price).toBe(900);
    expect(result.current.grandTotal).toBe(450);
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
