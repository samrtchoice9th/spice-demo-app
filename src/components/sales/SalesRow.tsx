// @ts-nocheck -- migrated legacy code; predates this project's strict type settings
import React, { useCallback } from 'react';
import { POSRow } from '@/hooks/usePOSData';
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
  onKeyDown: (e: React.KeyboardEvent, rowId: string, field: 'name' | 'qty' | 'price') => void;
  inputRefs: React.MutableRefObject<{ [key: string]: HTMLInputElement | null }>;
  showSalePrice?: boolean;
}

export const SalesRowComponent: React.FC<SalesRowProps> = React.memo(({
  row,
  rowErrors,
  onUpdate,
  onDelete,
  onKeyDown,
  inputRefs,
  showSalePrice,
}) => {
  const isMobile = useIsMobile();

  const handleItemSelect = useCallback((name: string, price: number) => {
    onUpdate(row.id, 'name', name);
    if (showSalePrice) {
      onUpdate(row.id, 'salePrice', price);
    } else {
      onUpdate(row.id, 'price', price);
    }
    onUpdate(row.id, 'qty', 1);
    setTimeout(() => {
      inputRefs.current[`${row.id}-qty`]?.focus();
      inputRefs.current[`${row.id}-qty`]?.select();
    }, 50);
  }, [row.id, onUpdate, inputRefs, showSalePrice]);

  // Sales: qty accepts "500g" (=0.5); the price box shows/edits the line amount
  const [qtyText, setQtyText] = React.useState<string | null>(null);
  const [amountText, setAmountText] = React.useState<string | null>(null);

  const handleQtyChange = useCallback((v: string) => {
    if (showSalePrice) { onUpdate(row.id, 'qty', parseFloat(v) || 0); return; }
    setQtyText(v);
    const t = v.trim().toLowerCase();
    let q = parseFloat(t) || 0;
    if (/^[\d.]+\s*g$/.test(t)) q = q / 1000;
    onUpdate(row.id, 'qty', q);
  }, [row.id, onUpdate, showSalePrice]);

  const handleAmountChange = useCallback((v: string) => {
    setAmountText(v);
    const amount = parseFloat(v) || 0;
    const q = Number(row.qty);
    onUpdate(row.id, 'price', q > 0 ? amount / q : amount);
  }, [row.id, row.qty, onUpdate]);

  const handleQtyStep = useCallback((delta: number) => {
    const newQty = Math.max(0, Number(row.qty) + delta);
    onUpdate(row.id, 'qty', newQty);
  }, [row.id, row.qty, onUpdate]);

  if (isMobile) {
    return (
      <div className={cn(
        "p-3 border rounded-lg mb-2 bg-card transition-colors",
        "focus-within:ring-2 focus-within:ring-ring/30 focus-within:bg-accent/30"
      )}>
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1 mr-2">
            <ItemSearch
              value={row.name}
              hasError={!!rowErrors?.name}
              errorMessage={rowErrors?.name}
              onSelect={handleItemSelect}
              onChange={v => onUpdate(row.id, 'name', v)}
              onKeyDown={e => onKeyDown(e, row.id, 'name')}
              inputRef={el => { inputRefs.current[`${row.id}-name`] = el; }}
            />
          </div>
          <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive" onClick={() => onDelete(row.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Qty</label>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleQtyStep(-0.25)}>
                <Minus className="h-3 w-3" />
              </Button>
              <Input
                ref={el => { inputRefs.current[`${row.id}-qty`] = el; }}
                type={showSalePrice ? "number" : "text"}
                inputMode="decimal"
                step="0.01"
                min="0"
                value={showSalePrice ? (row.qty || '') : (qtyText ?? (row.qty || ''))}
                onChange={e => handleQtyChange(e.target.value)}
                onBlur={() => setQtyText(null)}
                onKeyDown={e => onKeyDown(e, row.id, 'qty')}
                className={cn("h-8 text-center min-w-0", rowErrors?.qty && "border-destructive")}
              />
              <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleQtyStep(0.25)}>
                <Plus className="h-3 w-3" />
              </Button>
            </div>
            {rowErrors?.qty && <span className="text-xs text-destructive">{rowErrors.qty}</span>}
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{showSalePrice ? 'Price' : 'Amount'}</label>
            <Input
              ref={el => { inputRefs.current[`${row.id}-price`] = el; }}
              type="number"
              step="0.01"
              min="0"
              value={showSalePrice ? (row.price || '') : (amountText ?? (row.total ? +row.total.toFixed(2) : ''))}
              onChange={e => handleAmountChange(e.target.value)}
              onBlur={() => setAmountText(null)}
              onKeyDown={e => onKeyDown(e, row.id, 'price')}
              className={cn("h-10", rowErrors?.price && "border-destructive")}
            />
            {rowErrors?.price && <span className="text-xs text-destructive">{rowErrors.price}</span>}
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Total</label>
            <div className="h-10 flex items-center font-semibold text-foreground">
              Rs.{row.total.toFixed(2)}
            </div>
          </div>
          {showSalePrice && (
            <div className="col-span-3">
              <label className="text-xs text-muted-foreground mb-1 block">Sale Price</label>
              <Input type="number" step="0.01" min="0" value={row.salePrice || ''}
                onChange={e => onUpdate(row.id, 'salePrice', parseFloat(e.target.value) || 0)}
                className="h-10" />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <tr className={cn(
      "border-b transition-colors",
      "focus-within:bg-accent/30"
    )}>
      <td className="p-2 w-[40%]">
        <ItemSearch
          value={row.name}
          hasError={!!rowErrors?.name}
          errorMessage={rowErrors?.name}
          onSelect={handleItemSelect}
          onChange={v => onUpdate(row.id, 'name', v)}
          onKeyDown={e => onKeyDown(e, row.id, 'name')}
          inputRef={el => { inputRefs.current[`${row.id}-name`] = el; }}
        />
      </td>
      <td className="p-2 w-[20%]">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleQtyStep(-0.25)}>
            <Minus className="h-3 w-3" />
          </Button>
          <Input
            ref={el => { inputRefs.current[`${row.id}-qty`] = el; }}
            type={showSalePrice ? "number" : "text"}
            inputMode="decimal"
            step="0.01"
            min="0"
            value={showSalePrice ? (row.qty || '') : (qtyText ?? (row.qty || ''))}
            onChange={e => handleQtyChange(e.target.value)}
            onBlur={() => setQtyText(null)}
            onKeyDown={e => onKeyDown(e, row.id, 'qty')}
            className={cn("h-8 text-center text-sm", rowErrors?.qty && "border-destructive")}
          />
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleQtyStep(0.25)}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        {rowErrors?.qty && <span className="text-xs text-destructive">{rowErrors.qty}</span>}
      </td>
      <td className="p-2 w-[15%]">
        <Input
          ref={el => { inputRefs.current[`${row.id}-price`] = el; }}
          type="number"
          step="0.01"
          min="0"
          value={showSalePrice ? (row.price || '') : (amountText ?? (row.total ? +row.total.toFixed(2) : ''))}
          onChange={e => handleAmountChange(e.target.value)}
          onBlur={() => setAmountText(null)}
          onKeyDown={e => onKeyDown(e, row.id, 'price')}
          className={cn("h-8 text-sm", rowErrors?.price && "border-destructive")}
        />
        {rowErrors?.price && <span className="text-xs text-destructive">{rowErrors.price}</span>}
      </td>
      {showSalePrice && (
        <td className="p-2 w-[12%]">
          <Input type="number" step="0.01" min="0" value={row.salePrice || ''}
            onChange={e => onUpdate(row.id, 'salePrice', parseFloat(e.target.value) || 0)}
            className="h-8 text-sm" placeholder="Sale" />
        </td>
      )}
      <td className="p-2 w-[12%] text-right font-semibold text-foreground text-sm">
        Rs.{row.total.toFixed(2)}
      </td>
      <td className="p-2 w-[13%]">
        <div className="flex gap-1 justify-center">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => onDelete(row.id)} title="Delete">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </td>
    </tr>
  );
});

SalesRowComponent.displayName = 'SalesRowComponent';
