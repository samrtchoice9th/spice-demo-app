import React, { useCallback, useState } from 'react';
import type { POSRow, POSInputField } from '@/hooks/usePOSData';
import { parsePOSQuantity } from '@/lib/pos-pricing';
import { ItemSearch } from './ItemSearch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

interface SalesRowProps {
  row: POSRow;
  rowErrors?: { [field: string]: string };
  onUpdate: (id: string, field: keyof POSRow, value: string | number) => void;
  onDelete: (id: string) => void;
  onKeyDown: (e: React.KeyboardEvent, rowId: string, field: POSInputField) => void;
  inputRefs: React.MutableRefObject<{ [key: string]: HTMLInputElement | null }>;
  showSalePrice?: boolean;
}

export const SalesRowComponent = React.memo(function SalesRowComponent({
  row, rowErrors, onUpdate, onDelete, onKeyDown, inputRefs, showSalePrice = false,
}: SalesRowProps) {
  const isMobile = useIsMobile();
  // Preserve intermediate input such as "100." until blur, without dividing unit costs.
  const [draft, setDraft] = useState<{ field: string; text: string } | null>(null);
  const display = (field: string, value: number) => draft?.field === field ? draft.text : (value || '');
  const change = (field: 'qty' | 'price' | 'salePrice' | 'total', text: string) => {
    setDraft({ field, text });
    onUpdate(row.id, field, field === 'qty' ? parsePOSQuantity(text) : Number(text) || 0);
  };
  const handleItemSelect = useCallback((name: string, price: number) => {
    setDraft(null);
    onUpdate(row.id, 'name', name);
    onUpdate(row.id, showSalePrice ? 'salePrice' : 'price', price);
    onUpdate(row.id, 'qty', 1);
    setTimeout(() => {
      const input = inputRefs.current[`${row.id}-qty`];
      input?.focus(); input?.select();
    }, 50);
  }, [row.id, onUpdate, inputRefs, showSalePrice]);
  const stepQty = (delta: number) => {
    setDraft(null);
    onUpdate(row.id, 'qty', Math.max(0, row.qty + delta));
  };
  const nameError = rowErrors?.['name'];
  const qtyError = rowErrors?.['qty'];
  const priceError = rowErrors?.['price'];
  const item = <ItemSearch value={row.name} hasError={Boolean(nameError)}
    {...(nameError ? { errorMessage: nameError } : {})}
    onSelect={handleItemSelect} onChange={value => onUpdate(row.id, 'name', value)}
    onKeyDown={e => onKeyDown(e, row.id, 'name')}
    inputRef={el => { inputRefs.current[`${row.id}-name`] = el; }} />;
  const qty = <>
    <div className="flex items-center gap-1">
      <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" aria-label="Decrease quantity" onClick={() => stepQty(-0.25)}><Minus className="h-3 w-3" /></Button>
      <Input ref={el => { inputRefs.current[`${row.id}-qty`] = el; }}
        aria-label="Quantity" type="text" inputMode="decimal" value={display('qty', row.qty)}
        onChange={e => change('qty', e.target.value)} onBlur={() => setDraft(null)}
        onKeyDown={e => onKeyDown(e, row.id, 'qty')}
        className={cn('h-8 text-center min-w-0 text-sm', qtyError && 'border-destructive')} />
      <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" aria-label="Increase quantity" onClick={() => stepQty(0.25)}><Plus className="h-3 w-3" /></Button>
    </div>
    {qtyError && <span className="text-xs text-destructive">{qtyError}</span>}
  </>;
  const rate = <Input aria-label="Rate per kg" type="number" min="0" step="0.01"
    ref={el => { inputRefs.current[`${row.id}-rate`] = el; }} value={display('price', row.price)}
    onChange={e => change('price', e.target.value)} onBlur={() => setDraft(null)}
    onKeyDown={e => onKeyDown(e, row.id, 'rate')} className="h-8 text-sm" />;
  const price = <>
    <Input aria-label={showSalePrice ? 'Cost price' : 'Amount'} type="number" min="0" step="0.01"
      ref={el => { inputRefs.current[`${row.id}-price`] = el; }}
      value={showSalePrice ? display('price', row.price) : display('total', row.total)}
      onChange={e => change(showSalePrice ? 'price' : 'total', e.target.value)} onBlur={() => setDraft(null)}
      onKeyDown={e => onKeyDown(e, row.id, 'price')}
      className={cn('h-8 text-sm', priceError && 'border-destructive')} />
    {priceError && <span className="text-xs text-destructive">{priceError}</span>}
  </>;
  const salePrice = <Input aria-label="Sale price" type="number" min="0" step="0.01"
    ref={el => { inputRefs.current[`${row.id}-salePrice`] = el; }} value={display('salePrice', row.salePrice ?? 0)}
    onChange={e => change('salePrice', e.target.value)} onBlur={() => setDraft(null)}
    onKeyDown={e => onKeyDown(e, row.id, 'salePrice')} className="h-8 text-sm" />;
  const remove = <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="Delete item" title="Delete item" onClick={() => onDelete(row.id)}><Trash2 className="h-3.5 w-3.5" /></Button>;
  const total = <span className="font-semibold text-foreground text-sm whitespace-nowrap">Rs.{row.total.toFixed(2)}</span>;

  if (isMobile) return <div className="p-3 border rounded-lg mb-2 bg-card focus-within:ring-2 focus-within:ring-ring/30">
    <div className="flex items-start gap-2 mb-3"><div className="flex-1 min-w-0">{item}</div>{remove}</div>
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2"><label className="text-xs text-muted-foreground mb-1 block">Qty (kg)</label>{qty}</div>
      <div><label className="text-xs text-muted-foreground mb-1 block">{showSalePrice ? 'Cost Price' : 'Rate/kg'}</label>{showSalePrice ? price : rate}</div>
      <div><label className="text-xs text-muted-foreground mb-1 block">{showSalePrice ? 'Sale Price' : 'Amount'}</label>{showSalePrice ? salePrice : price}</div>
      <div className="col-span-2 flex justify-between items-center"><label className="text-xs text-muted-foreground">Total</label>{total}</div>
    </div>
  </div>;

  return <tr className="border-b transition-colors focus-within:bg-accent/30">
    <td className="p-2 w-[30%]">{item}</td>
    <td className="p-2 w-[22%]">{qty}</td>
    {!showSalePrice && <td className="p-2 w-[13%]">{rate}</td>}
    <td className="p-2 w-[13%]">{price}</td>
    {showSalePrice && <td className="p-2 w-[13%]">{salePrice}</td>}
    <td className="p-2 text-right">{total}</td>
    <td className="p-2"><div className="flex justify-center">{remove}</div></td>
  </tr>;
});
