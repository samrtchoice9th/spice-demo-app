import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const SHOP_NAME = 'SPICE PVT LTD';
const SHOP_ADDRESS = '86, In Front of Tile Factory, Mahiyangana';
const SHOP_PHONE = '0773962001';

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
  doc.text(SHOP_NAME, 105, 16, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(SHOP_ADDRESS, 105, 22, { align: 'center' });
  doc.text(`Mob: ${SHOP_PHONE}`, 105, 27, { align: 'center' });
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
