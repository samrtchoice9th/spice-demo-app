import { useState, useRef, useCallback, useEffect } from 'react';
import { lineAmount, lineDiscount, rateFromAmount, roundMoney, salesLineAmount } from '@/lib/pos-pricing';
import { useReceipts, type Receipt } from '@/contexts/ReceiptsContext';
import { useProducts } from '@/contexts/ProductsContext';
import { useToast } from '@/hooks/use-toast';

export interface POSRow {
  id: string;
  item_id: string;
  name: string;
  qty: number;
  price: number;
  total: number;
  salePrice?: number;
}

export interface POSErrors {
  [rowId: string]: { [field: string]: string };
}

type POSType = 'sales' | 'purchase';
export type POSInputField = 'name' | 'qty' | 'price' | 'salePrice';

const DRAFT_MAX_AGE = 24 * 60 * 60 * 1000;

const createEmptyRow = (): POSRow => ({
  id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
  item_id: '',
  name: '',
  qty: 0,
  price: 0,
  total: 0,
});

const getDraftKey = (type: POSType) => `pos-${type}-draft`;

interface DraftShape {
  rows: POSRow[];
  paidAmount?: number;
  dueDate?: string;
  selectedContactId?: string | null;
  timestamp: number;
}

const loadDraft = (type: POSType): DraftShape | null => {
  try {
    const raw = localStorage.getItem(getDraftKey(type));
    if (!raw) return null;
    const draft = JSON.parse(raw);
    if (Date.now() - draft.timestamp > DRAFT_MAX_AGE) {
      localStorage.removeItem(getDraftKey(type));
      return null;
    }
    return draft as DraftShape;
  } catch {
    return null;
  }
};

const saveDraft = (type: POSType, data: Omit<DraftShape, 'timestamp'>) => {
  try {
    localStorage.setItem(getDraftKey(type), JSON.stringify({ ...data, timestamp: Date.now() }));
  } catch { /* ignore */ }
};

const clearDraft = (type: POSType) => {
  localStorage.removeItem(getDraftKey(type));
};

export const usePOSData = (type: POSType) => {
  const initialDraft = typeof window !== 'undefined' ? loadDraft(type) : null;
  const [rows, setRows] = useState<POSRow[]>(() =>
    initialDraft && initialDraft.rows.length > 0 ? initialDraft.rows : [createEmptyRow()]
  );
  const [errors, setErrors] = useState<POSErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSavedReceipt, setLastSavedReceipt] = useState<Receipt | null>(null);
  const [paidAmount, setPaidAmount] = useState(initialDraft?.paidAmount ?? 0);
  const [dueDate, setDueDate] = useState(initialDraft?.dueDate ?? '');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(initialDraft?.selectedContactId ?? null);

  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const { addReceipt } = useReceipts();
  const { products, refreshProducts } = useProducts();
  const { toast } = useToast();

  useEffect(() => {
    const t = setTimeout(() => {
      saveDraft(type, { rows, paidAmount, dueDate, selectedContactId });
    }, 500);
    return () => clearTimeout(t);
  }, [rows, paidAmount, dueDate, selectedContactId, type]);

  const updateRow = useCallback((id: string, field: keyof POSRow, value: string | number) => {
    setRows(prev => prev.map(row => {
      if (row.id !== id) return row;
      const updated = { ...row, [field]: value };
      if (field === 'qty' || field === 'price' || (type === 'sales' && field === 'name' && row.name !== value)) {
        updated.total = lineAmount(Number(updated.qty), Number(updated.price));
      } else if (field === 'total') {
        if (type === 'sales') {
          updated.total = salesLineAmount(row.qty, row.price, Number(value));
        } else {
          updated.price = rateFromAmount(Number(updated.qty), Number(value));
          updated.total = lineAmount(Number(updated.qty), updated.price);
        }
      }
      return updated;
    }));
    setErrors(prev => {
      if (!prev[id]) return prev;
      const { [field]: _, ...rest } = prev[id];
      if (Object.keys(rest).length === 0) {
        const { [id]: __, ...remaining } = prev;
        return remaining;
      }
      return { ...prev, [id]: rest };
    });
  }, [type]);

  const addRow = useCallback(() => {
    const newRow = createEmptyRow();
    setRows(prev => [...prev, newRow]);
    setTimeout(() => {
      inputRefs.current[`${newRow.id}-name`]?.focus();
    }, 50);
  }, []);

  const deleteRow = useCallback((id: string) => {
    setRows(prev => {
      if (prev.length <= 1) {
        return [createEmptyRow()];
      }
      return prev.filter(r => r.id !== id);
    });
  }, []);

  const duplicateRow = useCallback((id: string) => {
    setRows(prev => {
      const idx = prev.findIndex(r => r.id === id);
      if (idx === -1) return prev;
      const source = prev[idx];
      if (!source) return prev;
      const copy: POSRow = {
        ...source,
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent, rowId: string, field: POSInputField) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    setRows(prev => {
      const idx = prev.findIndex(r => r.id === rowId);
      if (idx === -1) return prev;
      const row = prev[idx];
      if (!row) return prev;

      if (field === 'name' && row.name) {
        setTimeout(() => inputRefs.current[`${rowId}-qty`]?.focus(), 0);
      } else if (field === 'qty' && row.qty > 0) {
        setTimeout(() => { const el = inputRefs.current[`${rowId}-price`]; el?.focus(); el?.select(); }, 0);
      } else if (field === 'price' && type === 'purchase') {
        setTimeout(() => { const el = inputRefs.current[`${rowId}-salePrice`]; el?.focus(); el?.select(); }, 0);
      } else if ((field === 'price' || field === 'salePrice') && row.price > 0) {
        if (idx === prev.length - 1) {
          const newRow = createEmptyRow();
          setTimeout(() => {
            inputRefs.current[`${newRow.id}-name`]?.focus();
          }, 50);
          return [...prev, newRow];
        } else {
          const nextRow = prev[idx + 1];
          if (!nextRow) return prev;
          setTimeout(() => inputRefs.current[`${nextRow.id}-name`]?.focus(), 0);
        }
      }
      return prev;
    });
  }, [type]);

  const validate = useCallback((): boolean => {
    const newErrors: POSErrors = {};
    const validRows = rows.filter(r => r.name.trim() || r.qty > 0 || r.price > 0);

    if (validRows.length === 0) {
      toast({
        title: "No items",
        description: "Please add at least one item",
        variant: "destructive",
      });
      return false;
    }

    for (const row of validRows) {
      const rowErrors: { [field: string]: string } = {};
      if (!row.name.trim()) rowErrors['name'] = 'Item required';
      const unit = products.find(product => product.name === row.name.trim())?.unit ?? 'kg';
      if (unit !== 'kg' && !Number.isInteger(row.qty)) rowErrors['qty'] = 'Whole units only';
      if (row.qty <= 0) rowErrors['qty'] = 'Qty > 0';
      if (row.price <= 0) rowErrors['price'] = 'Price > 0';
      if (Object.keys(rowErrors).length > 0) {
        newErrors[row.id] = rowErrors;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [rows, toast, products]);

  const handleSave = useCallback(async () => {
    if (!validate()) return;

    const validItems = rows.filter(r => r.name.trim() && r.qty > 0 && r.price > 0);
    const totalAmount = roundMoney(validItems.reduce((sum, r) => sum + r.total, 0));
    if (type === 'sales' && selectedContactId && paidAmount > totalAmount) {
      toast({
        title: 'Paid amount exceeds total',
        description: 'Update the paid amount to match the total after discount.',
        variant: 'destructive',
      });
      return;
    }
    const dueAmount = selectedContactId ? Math.max(0, roundMoney(totalAmount - paidAmount)) : 0;

    try {
      setIsSaving(true);

      const savedReceipt = await addReceipt({
        type,
        items: validItems.map(r => ({
          id: r.id,
          itemName: r.name,
          qty: r.qty,
          price: r.price,
          total: r.total,
          ...(type === 'purchase' && r.salePrice ? { salePrice: r.salePrice } : {}),
        })),
        totalAmount,
        customer_id: type === 'sales' ? selectedContactId : null,
        supplier_id: type === 'purchase' ? selectedContactId : null,
        paid_amount: selectedContactId ? paidAmount : totalAmount,
        due_amount: dueAmount,
        due_date: dueAmount > 0 ? dueDate || null : null,
      });

      // Refresh products to get updated stock/avg_cost from edge function
      await refreshProducts();

      setLastSavedReceipt(savedReceipt);
      clearDraft(type);

      const freshRow = createEmptyRow();
      setRows([freshRow]);
      setErrors({});
      setPaidAmount(0);
      setDueDate('');
      setSelectedContactId(null);
      setShowSuccess(true);

      setTimeout(() => {
        inputRefs.current[`${freshRow.id}-name`]?.focus();
      }, 100);
    } catch (error: any) {
      toast({
        title: "Save failed",
        description: error?.message || "Failed to save. Please try again.",
        variant: "destructive",
      });
      console.error('Save error:', error);
    } finally {
      setIsSaving(false);
    }
  }, [rows, validate, addReceipt, refreshProducts, toast, type, selectedContactId, paidAmount, dueDate]);

  const loadItems = useCallback((items: { name: string; qty: number; price: number; total?: number }[]) => {
    if (!items.length) return;
    setRows(items.map(it => ({
      ...createEmptyRow(),
      name: it.name,
      qty: Number(it.qty),
      price: Number(it.price),
      total: type === 'sales' && it.total !== undefined
        ? salesLineAmount(Number(it.qty), Number(it.price), Number(it.total))
        : lineAmount(Number(it.qty), Number(it.price)),
    })));
    setErrors({});
  }, [type]);

  const resetItems = useCallback(() => {
    setRows([createEmptyRow()]);
    setErrors({});
  }, []);

  const grandTotal = roundMoney(rows.reduce((sum, r) => sum + r.total, 0));
  const discount = type === 'sales'
    ? roundMoney(rows.reduce((sum, row) => sum + lineDiscount(row.qty, row.price, row.total), 0))
    : 0;
  const distinctItems = rows.filter(r => r.name.trim() !== '').length;

  return {
    rows,
    errors,
    isSaving,
    showSuccess,
    setShowSuccess,
    lastSavedReceipt,
    grandTotal,
    discount,
    distinctItems,
    inputRefs,
    updateRow,
    addRow,
    deleteRow,
    duplicateRow,
    handleKeyDown,
    handleSave,
    paidAmount,
    setPaidAmount,
    dueDate,
    setDueDate,
    selectedContactId,
    setSelectedContactId,
    loadItems,
    resetItems,
  };
};
