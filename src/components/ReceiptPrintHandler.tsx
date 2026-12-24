import { useState } from 'react';
import { receiptService } from '@/services/receiptService';
import { useToast } from '@/hooks/use-toast';
import { printDesktopReceipt, printToRawBT as printToRawBTUtil } from '@/utils/printReceipt';

/**
 * Unified one-click print handler.
 * - Android  → RawBT app via intent URL
 * - Desktop  → browser print dialog using 80mm thermal CSS (XPrinter XP-80C)
 *
 * No preview dialog. Uses the receipt's stored id / date / time.
 */
export const useReceiptPrintHandler = () => {
  const { toast } = useToast();

  const isAndroid = () => /Android/i.test(navigator.userAgent);

  const [printing, setPrinting] = useState(false);
  const printReceipt = async (receipt: any) => {
    if (printing) return false;
    if (!receipt || !receipt.items || receipt.items.length === 0) {
      toast({
        title: 'No items',
        description: 'This receipt has no items to print.',
        variant: 'destructive',
      });
      return false;
    }

    setPrinting(true);
    try {
      let printable = receipt;
      if (receipt.type === 'sales' && receipt.customer_id) {
        const balance = await receiptService.getBillBalance(receipt.customer_id, receipt.id);
        printable = { ...receipt, ...balance };
      }
      if (isAndroid()) return printToRawBTUtil(printable);
      printDesktopReceipt(printable);
      return true;
    } catch (err) {
      console.error('Receipt print failed:', err);
      toast({
        title: 'Print failed',
        description: 'Check your connection and printer, then retry printing the saved bill.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setPrinting(false);
    }
  };

  // Back-compat no-op preview component for any remaining callers.
  const PrintPreviewComponent = () => null;

  return {
    printing,
    printReceipt,
    checkPrinterAndPrint: printReceipt,
    printToRawBT: printReceipt,
    PrintPreviewComponent,
  };
};
