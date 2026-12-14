import { ContactHistory } from '@/components/sales/ContactHistory';
import React, { useRef, useState, useEffect } from 'react';
import { usePOSData } from '@/hooks/usePOSData';
import { SalesRowComponent } from '@/components/sales/SalesRow';
import { TotalBar } from '@/components/sales/TotalBar';
import { SaveSuccessModal } from '@/components/sales/SaveSuccessModal';
import { CustomerSelect } from '@/components/sales/CustomerSelect';
import { PaymentSection } from '@/components/sales/PaymentSection';
import { useIsMobile } from '@/hooks/use-mobile';
import { Customer } from '@/services/customerService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const Sales = () => {
  const {
    rows, errors, isSaving, showSuccess, setShowSuccess,
    lastSavedRows, grandTotal, discount, distinctItems, inputRefs,
    updateRow, addRow, deleteRow, handleKeyDown, handleSave,
    paidAmount, setPaidAmount, dueDate, setDueDate,
    setSelectedContactId, loadItems, resetItems,
  } = usePOSData('sales');

  const isMobile = useIsMobile();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const lastOrderReq = useRef(0);

  const handleCustomerSelect = (c: Customer | null) => {
    setSelectedCustomer(c);
    setSelectedContactId(c?.id || null);
    const reqId = ++lastOrderReq.current;
    if (!c) {
      setPaidAmount(0);
      setDueDate('');
      resetItems();
      return;
    }
    // Auto-sync: always show the selected customer's last order, editable
    supabase.from('receipts').select('id, date, receipt_items(item_name, qty, price, total, created_at)')
      .eq('customer_id', c.id).eq('type', 'sales')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => {
        if (reqId !== lastOrderReq.current) return; // a newer selection won
        const items = (data?.receipt_items ?? [])
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(i => ({ name: i.item_name, qty: i.qty, price: i.price, total: i.total }));
        if (data && items.length) {
          loadItems(items);
          toast.success(`Loaded last order (${data.date}) — edit as needed`);
        } else {
          resetItems();
        }
      });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSaving && Object.keys(errors).length === 0) {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSaving, errors, handleSave]);

  return (
    <div className="pb-24">
      <div className="mb-3">
        <h1 className="text-lg sm:text-xl font-bold text-foreground">Sales</h1>
      </div>

      <div className="mb-3">
        <CustomerSelect selectedCustomer={selectedCustomer} onSelect={handleCustomerSelect} />
        {selectedCustomer && <ContactHistory kind="customer" contactId={selectedCustomer.id} />}
      </div>

      {isMobile ? (
        <div className="space-y-2">
          {rows.map(row => (
            <SalesRowComponent key={row.id} row={row} rowErrors={errors[row.id]}
              onUpdate={updateRow} onDelete={deleteRow}
              onKeyDown={handleKeyDown} inputRefs={inputRefs} />
          ))}
        </div>
      ) : (
        <div className="border rounded-lg overflow-visible bg-card">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-2 text-left text-sm font-medium text-muted-foreground">Item Name</th>
                <th className="p-2 text-center text-sm font-medium text-muted-foreground">Qty</th>
                <th className="p-2 text-left text-sm font-medium text-muted-foreground">Rate for qty</th>
                <th className="p-2 text-left text-sm font-medium text-muted-foreground">Amount</th>
                <th className="p-2 text-left text-sm font-medium text-muted-foreground">Discount</th>
                <th className="p-2 text-right text-sm font-medium text-muted-foreground">Total</th>
                <th className="p-2 text-center text-sm font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <SalesRowComponent key={row.id} row={row} rowErrors={errors[row.id]}
                  onUpdate={updateRow} onDelete={deleteRow}
                  onKeyDown={handleKeyDown} inputRefs={inputRefs} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedCustomer && (
        <div className="mt-3">
          <PaymentSection
            grandTotal={grandTotal}
            discount={discount}
            paidAmount={paidAmount}
            onPaidAmountChange={setPaidAmount}
            dueDate={dueDate}
            onDueDateChange={setDueDate}
          />
        </div>
      )}

      <TotalBar distinctItems={distinctItems} grandTotal={grandTotal}
        discount={selectedCustomer ? 0 : discount}
        isSaving={isSaving} hasErrors={Object.keys(errors).length > 0}
        onSave={handleSave} onAddRow={addRow} />

      <SaveSuccessModal open={showSuccess} onClose={() => setShowSuccess(false)}
        savedRows={lastSavedRows} type="sales"
        customerName={selectedCustomer?.name ?? null}
        customerWhatsApp={selectedCustomer?.whatsapp_number ?? null}
        paidAmount={paidAmount}
        dueAmount={Math.max(0, grandTotal - paidAmount)}
      />
    </div>
  );
};

export default Sales;
