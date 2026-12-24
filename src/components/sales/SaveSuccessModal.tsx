import { formatReceiptQuantity } from '@/lib/pos-pricing';
import React from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X, CheckCircle } from 'lucide-react';
import type { Receipt } from '@/contexts/ReceiptsContext';
import { useReceiptPrintHandler } from '@/components/ReceiptPrintHandler';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { RECEIPT_NAME_LINES, SHOP_ADDRESS, SHOP_TELEPHONE } from '@/config/branding';

interface SaveSuccessModalProps {
  open: boolean;
  onClose: () => void;
  receipt: Receipt | null;
  customerName?: string | null;
  customerWhatsApp?: string | null;
}

export const SaveSuccessModal: React.FC<SaveSuccessModalProps> = ({
  open, onClose, receipt, customerName, customerWhatsApp,
}) => {
  const { printReceipt, printing } = useReceiptPrintHandler();
  if (!receipt) return null;

  const { type, items, totalAmount, date, time, paid_amount: paidAmount = 0, due_amount: dueAmount = 0 } = receipt;
  const label = type === 'purchase' ? 'Purchase' : 'Sale';

  const handlePrint = async () => {
    const printed = await printReceipt({ ...receipt, customerName: type === 'sales' ? customerName ?? null : null });
    if (printed) onClose();
  };

  const receiptHeader = [
    ...RECEIPT_NAME_LINES.map(line => `*${line}*`),
    SHOP_ADDRESS,
    SHOP_TELEPHONE,
  ].join('\n');
  const receiptText = `${receiptHeader}\nDate: ${date} ${time}\n${label}\n---------------\n${
    items.map(item => `${item.itemName} x${formatReceiptQuantity(item.qty, item.unit)} = Rs.${item.total.toFixed(2)}`).join('\n')
  }\n---------------\nTotal: Rs.${totalAmount.toFixed(2)}${
    paidAmount > 0 ? `\nPaid: Rs.${paidAmount.toFixed(2)}` : ''
  }${dueAmount > 0 ? `\nDue: Rs.${dueAmount.toFixed(2)}` : ''}`;

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-primary" />
            <DialogTitle>{label} Saved!</DialogTitle>
          </div>
          <DialogDescription>
            {items.length} item{items.length !== 1 ? 's' : ''} — Total: Rs. {totalAmount.toFixed(2)}
            {customerName && <span className="block text-xs mt-1">Customer: {customerName}</span>}
            {dueAmount > 0 && <span className="block text-xs text-destructive mt-1">Due: Rs. {dueAmount.toFixed(2)}</span>}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onClose} className="gap-1">
            <X className="h-4 w-4" /> Close
          </Button>
          {customerWhatsApp && (
            <WhatsAppButton phone={customerWhatsApp} message={receiptText} label="WhatsApp" />
          )}
          <Button disabled={printing} onClick={handlePrint} className="gap-1">
            <Printer className="h-4 w-4" /> Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
