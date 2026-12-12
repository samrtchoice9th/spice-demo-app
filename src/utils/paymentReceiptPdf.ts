import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import { RECEIPT_NAME_LINES, SHOP_ADDRESS, SHOP_TELEPHONE } from '@/config/branding';
import type { CustomerStatementReceipt } from '@/services/receiptService';
import { getInvoiceNumber } from '@/utils/printReceipt';

const money = (v: number) =>
  `Rs. ${v.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface PaymentLine {
  key: string;
  date: string;
  method: string;
  note: string;
  amount: number;
}

export interface ContactInfo {
  kind: 'customer' | 'supplier';
  name: string;
  phone?: string | null | undefined;
}

const header = (doc: jsPDF, title: string) => {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text([...RECEIPT_NAME_LINES], 105, 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(SHOP_ADDRESS, 105, 24, { align: 'center' });
  doc.text(SHOP_TELEPHONE, 105, 28, { align: 'center' });
  doc.setLineWidth(0.4);
  doc.line(14, 31, 196, 31);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, 105, 40, { align: 'center' });
};

const lastY = (doc: jsPDF, fallback: number) =>
  (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? fallback;

const styles = { fontSize: 10, cellPadding: 2.5, lineColor: [0, 0, 0] as [number, number, number], lineWidth: 0.1, textColor: [0, 0, 0] as [number, number, number] };
const headStyles = { fillColor: [230, 230, 230] as [number, number, number], textColor: [0, 0, 0] as [number, number, number], fontStyle: 'bold' as const };

const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Single payment receipt (Payment Received / Payment Voucher). */
export const buildPaymentReceiptPdf = (contact: ContactInfo, p: PaymentLine, balanceDue: number) => {
  const doc = new jsPDF();
  const isCust = contact.kind === 'customer';
  header(doc, isCust ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER');
  const no = `${isCust ? 'RCP' : 'PV'}-${p.key.replace(/^init-/, '').slice(-6).toUpperCase()}`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`No: ${no}`, 14, 50);
  doc.text(`Date: ${p.date}`, 196, 50, { align: 'right' });
  doc.text(`${isCust ? 'Received from' : 'Paid to'}: ${contact.name}`, 14, 57);
  if (contact.phone) doc.text(`Phone: ${contact.phone}`, 14, 63);

  autoTable(doc, {
    startY: 69,
    head: [['Description', 'Method', 'Amount']],
    body: [[p.note || '—', p.method, money(p.amount)]],
    foot: [['', 'Total', money(p.amount)]],
    styles, headStyles, footStyles: headStyles,
    columnStyles: { 2: { halign: 'right' } },
    theme: 'grid',
  });

  let y = lastY(doc, 69) + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Balance Due: ${money(balanceDue)}`, 196, y, { align: 'right' });
  y += 25;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.line(140, y, 196, y);
  doc.text('Authorized Signature', 168, y + 5, { align: 'center' });
  doc.text('Thank you for your business!', 105, y + 18, { align: 'center' });

  return { doc, fileName: `${safe(no)}-${safe(contact.name)}.pdf`, number: no };
};

/** Full payment statement for a customer/supplier. */
export const buildPaymentStatementPdf = (
  contact: ContactInfo,
  rows: PaymentLine[],
  totals: { billed: number; paid: number; due: number },
) => {
  const doc = new jsPDF();
  const isCust = contact.kind === 'customer';
  header(doc, isCust ? 'CUSTOMER STATEMENT' : 'SUPPLIER STATEMENT');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${isCust ? 'Customer' : 'Supplier'}: ${contact.name}`, 14, 50);
  if (contact.phone) doc.text(`Phone: ${contact.phone}`, 14, 56);
  doc.text(`Date: ${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })}`, 196, 50, { align: 'right' });

  autoTable(doc, {
    startY: 62,
    head: [['Date', isCust ? 'Received Method' : 'Paid Method', 'Notes', 'Amount']],
    body: rows.map(r => [r.date, r.method, r.note || '—', money(r.amount)]),
    foot: [['', '', 'Total Paid', money(rows.reduce((s, r) => s + r.amount, 0))]],
    styles, headStyles, footStyles: headStyles,
    columnStyles: { 3: { halign: 'right' } },
    theme: 'grid',
  });

  let y = lastY(doc, 62) + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Total Bills: ${money(totals.billed)}`, 196, y, { align: 'right' });
  doc.text(`Total Paid: ${money(totals.paid)}`, 196, y + 6, { align: 'right' });
  doc.text(`Balance Due: ${money(totals.due)}`, 196, y + 12, { align: 'right' });

  return { doc, fileName: `statement-${safe(contact.name)}.pdf` };
};

export const buildCustomerStatementPdf = (customerName: string, receipts: CustomerStatementReceipt[]) => {
  const doc = new jsPDF();
  header(doc, 'CUSTOMER STATEMENT');

  const rows: { date: string; receipt: string; method: string; sales: number; received: number }[] = [];
  const paymentDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });
  const displayDate = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  const formatDate = (date: string) => displayDate.format(new Date(`${date}T00:00:00Z`));

  for (const receipt of receipts) {
    rows.push({
      date: receipt.date, receipt: getInvoiceNumber(receipt), method: '',
      sales: Math.round(receipt.total_amount * 100), received: 0,
    });

    let paidLater = 0;
    for (const payment of receipt.payments) {
      const received = Math.round(payment.amount * 100);
      paidLater += received;
      rows.push({
        date: paymentDate.format(new Date(payment.created_at)), receipt: '', sales: 0, received,
        method: payment.payment_method === 'bank' ? 'Bank transfer' :
          payment.payment_method === 'cash' ? 'Cash' : 'Other',
      });
    }

    // The receipt's paid amount includes later payments. Its remainder was paid at the sale.
    const initial = Math.round((receipt.paid_amount ?? 0) * 100) - paidLater;
    if (initial > 0) {
      rows.push({ date: receipt.date, receipt: '', method: 'Cash', sales: 0, received: initial });
    }
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || Number(Boolean(b.receipt)) - Number(Boolean(a.receipt)));

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const customerLines: string[] = doc.splitTextToSize(`Customer: ${customerName}`, 182);
  doc.text(customerLines, 14, 50);
  let tableY = 54 + customerLines.length * 5;
  const first = rows[0];
  const last = rows.at(-1);
  if (first && last) {
    const from = formatDate(first.date);
    const through = formatDate(last.date);
    doc.text(`Period: ${from === through ? from : `${from} - ${through}`}`, 14, tableY);
    tableY += 6;
  }

  const totalSales = rows.reduce((sum, row) => sum + row.sales, 0);
  const totalReceived = rows.reduce((sum, row) => sum + row.received, 0);
  const rightAligned = { halign: 'right' as const };
  autoTable(doc, {
    startY: tableY,
    head: [[
      'Date', 'Receipt No.', 'Payment Method',
      { content: 'Sales (Rs.)', styles: rightAligned },
      { content: 'Money Received (Rs.)', styles: rightAligned },
    ]],
    body: rows.map(row => [
      formatDate(row.date), row.receipt, row.method,
      row.receipt ? money(row.sales / 100) : '', row.method ? money(row.received / 100) : '',
    ]),
    foot: [[
      { content: 'Period total', colSpan: 3 },
      { content: money(totalSales / 100), styles: rightAligned },
      { content: money(totalReceived / 100), styles: rightAligned },
    ]],
    showFoot: 'lastPage',
    styles, headStyles, footStyles: headStyles,
    columnStyles: { 3: rightAligned, 4: rightAligned },
    theme: 'grid',
  });

  return { doc, fileName: `customer-statement-${safe(customerName) || 'customer'}.pdf` };
};

/**
 * Share a PDF: on phones uses the native share sheet (pick WhatsApp) with the file attached.
 * Otherwise downloads the PDF and opens WhatsApp with a text message so the file can be attached.
 */
export const sharePdf = async (doc: jsPDF, fileName: string, message: string, phone?: string | null) => {
  const blob = doc.output('blob');
  const file = new File([blob], fileName, { type: 'application/pdf' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: fileName, text: message });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  doc.save(fileName);
  const clean = (phone || '').replace(/[^0-9]/g, '');
  const intl = clean.startsWith('0') ? `94${clean.slice(1)}` : clean;
  const url = `https://wa.me/${intl.length >= 9 ? intl : ''}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
  return 'downloaded';
};
