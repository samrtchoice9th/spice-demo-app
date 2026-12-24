import type { TableRow } from '@/types/table';
import type { ReceiptItem, Receipt } from '@/contexts/ReceiptsContext';
import { APP_NAME, RECEIPT_NAME_LINES, SHOP_ADDRESS, SHOP_TELEPHONE } from '@/config/branding';
import { formatReceiptQuantity, lineAmount, lineDiscount, roundMoney } from '@/lib/pos-pricing';

type ThermalReceipt = Pick<Receipt, 'date' | 'time' | 'items' | 'totalAmount'> &
  Partial<Pick<Receipt, 'id' | 'type' | 'due_amount' | 'paid_amount' | 'customer_id'>> & { previousDue?: number; invoiceNumber?: string; customerName?: string | null };

const RECEIPT_FOOTER_LINES = [
  'Thank you for your business!',
  'Visit us again',
  'Software by Ihsan Ai solution',
  '0775925383',
];

// ---------- Helpers ----------

/** Stable invoice number derived from receipt id. Never random. */
export const getInvoiceNumber = (receipt: { id?: string; invoiceNumber?: string } | undefined | null): string => {
  if (!receipt) return 'INVM-000000';
  if (receipt.invoiceNumber) return String(receipt.invoiceNumber);
  if (receipt.id) return `INVM-${receipt.id.slice(-6).toUpperCase()}`;
  return 'INVM-000000';
};

function receiptTime(time?: string) {
  return time?.trim().replace(/^(\d{1,2}:\d{2}):\d{2}(?:\.\d+)?/, '$1') ?? '';
}

function billBalance(receipt: ThermalReceipt) {
  if (receipt.type !== 'sales' || !(receipt.customer_id || receipt.customerName?.trim())) return null;
  const previous = receipt.previousDue ?? 0;
  const unpaid = Math.max(0, receipt.due_amount ?? (receipt.totalAmount - (receipt.paid_amount ?? 0)));
  return {
    due: `Due Amount: Rs. ${previous.toFixed(2)}`,
    forward: `B/F: Rs. ${roundMoney(previous + unpaid).toFixed(2)}`,
  };
}

const getThermalPricing = (items: ReceiptItem[], type: ThermalReceipt['type']) => {
  const isSale = type === 'sales';
  const lines = items.map(item => ({
    ...item,
    rate: isSale ? lineAmount(item.qty, item.price) : item.price,
  }));
  const discount = isSale
    ? roundMoney(items.reduce((sum, item) => sum + lineDiscount(item.qty, item.price, item.total), 0))
    : 0;
  return { lines, discount };
};

// ---------- Roll-paper HTML for desktop browser printing ----------

const THERMAL_CSS = `
  @page { margin: 0; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
  }
  body {
    box-sizing: border-box;
    container-type: inline-size;
    width: 100%;
    max-width: 80mm;
    margin: 0;
    padding: 3mm 2mm;
    font-family: Arial, 'Liberation Sans', sans-serif;
    font-size: 12px;
    line-height: 1.15;
    font-weight: 400;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .center { text-align: center; }
  .shop-name {
    font: bold 23px/1.1 Rockwell, 'Courier New', 'Liberation Mono', monospace;
    letter-spacing: 0.14em;
    padding-left: 0.14em;
  }
  .mill-name { font-size: 13px; }
  .receipt-meta, th { font-size: 11px; }
  .invoice, .item-count, .receipt-footer { font-size: 9px; }
  .grand-total { font-size: 14px; }
  .address {
    font-size: 9px;
    font-size: min(9px, 5.1cqi);
    white-space: nowrap;
  }
  .total { padding-inline: 2px; margin-bottom: 1px; }
  .customer { overflow-wrap: anywhere; }
  .row    { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 6px; }
  .date-time { flex-wrap: nowrap; white-space: nowrap; font-size: min(11px, 5.8cqi); }
  .divider{ border-top: 1px solid #000000; margin: 1mm 0; }
  table   { font-size: inherit; width: 100%; border-collapse: collapse; }
  th, td  { padding: 1px 2px; vertical-align: top; }
  th      { text-align: left; font-weight: 400; border-bottom: 1px solid #000000; }
  tbody tr:not(:last-child) td { border-bottom: 0.5px solid #000000; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .item-name { overflow-wrap: anywhere; }
  @container (max-width: 245px) {
    th, td, .total { padding-inline: 1px; }
  }
`;

export const buildThermalHtml = (receipt: ThermalReceipt): string => {
  const invoiceNumber = escapeHtml(getInvoiceNumber(receipt));
  const date = receipt.date || '';
  const time = receiptTime(receipt.time);
  const items: ReceiptItem[] = receipt.items || [];
  const totalAmount = Number(receipt.totalAmount || 0);
  const { lines, discount } = getThermalPricing(items, receipt.type);

  const balance = billBalance(receipt);
  const isBazarBill = Boolean(balance);
  const itemsHtml = lines.map(it => `
    <tr>
      <td class="item-name">${escapeHtml(it.itemName)}</td>
      <td class="num">${formatReceiptQuantity(Number(it.qty), it.unit)}</td>
      ${isBazarBill ? '' : `<td class="num">${Number(it.rate).toFixed(1)}</td>`}
      <td class="num">${Number(it.total).toFixed(1)}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<title>${APP_NAME} - Receipt ${invoiceNumber}</title>
<style>${THERMAL_CSS}</style>
</head>
<body>
  ${RECEIPT_NAME_LINES.map((line, index) => `<div class="center${index === 0 ? ' shop-name' : ' mill-name'}">${escapeHtml(line)}</div>`).join('')}
  <div class="center address">${escapeHtml(SHOP_ADDRESS)}</div>
  <div class="center">${escapeHtml(SHOP_TELEPHONE)}</div>
  <div class="divider"></div>
  <div class="receipt-meta">
    <div class="invoice">Invoice: ${invoiceNumber}</div>
    ${receipt.customerName ? `<div class="customer">Customer: ${escapeHtml(receipt.customerName)}</div>` : ''}
    <div class="row date-time">
      <span>Date: ${escapeHtml(date)}</span>
      ${time ? `<span>Time: ${escapeHtml(time)}</span>` : ''}
    </div>
  </div>
  <div class="divider"></div>
  <table>
    <thead>
      <tr>
        <th>ITEM</th>
        <th class="num">QTY</th>
        ${isBazarBill ? '' : `<th class="num">${receipt.type === 'sales' ? 'RATE' : 'PRICE'}</th>`}
        <th class="num">AMT</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="divider"></div>
  ${!isBazarBill && discount > 0 ? `
    <div class="row"><span>Subtotal</span><span>Rs. ${(totalAmount + discount).toFixed(2)}</span></div>
    <div class="row"><span>Total Discount</span><span>-Rs. ${discount.toFixed(2)}</span></div>
    <div class="divider"></div>
  ` : ''}
  <div class="num total grand-total">TOTAL: Rs. ${totalAmount.toFixed(2)}</div>
  ${balance ? `
    <div class="num total">${balance.due}</div>
    <div class="divider"></div>
    <div class="num total">${balance.forward}</div>
    <div class="divider"></div>
  ` : ''}
  <div class="center item-count">Items: ${items.length}</div>
  <div class="divider"></div>
  <div class="center receipt-footer">
    ${RECEIPT_FOOTER_LINES.map(line => `<div>${escapeHtml(line)}</div>`).join('')}
  </div>
</body>
</html>`;
};

const escapeHtml = (s: string): string =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c] as string));

/**
 * Desktop browser thermal printing.
 * Opens a small dedicated print window using the selected roll width,
 * triggers the system print dialog, then automatically closes the
 * window after printing (or cancel) and returns focus to the app.
 * Select the printer's roll width in the OS print dialog.
 */
export const printDesktopReceipt = (receipt: ThermalReceipt | null | undefined): void => {
  if (!receipt || !receipt.items || receipt.items.length === 0) {
    alert('No items to print');
    return;
  }

  const html = buildThermalHtml(receipt);

  // Inject auto-print + auto-close script into the receipt document.
  const autoPrintScript = `
    <script>
      (function () {
        var done = false;
        function closeWin() {
          if (done) return;
          done = true;
          try { window.close(); } catch (e) {}
        }
        window.onafterprint = closeWin;
        window.addEventListener('afterprint', closeWin);
        function doPrint() {
          try {
            window.focus();
            window.print();
          } catch (e) { console.error('print failed', e); }
          // Fallback: if afterprint never fires (rare), close after 60s.
          setTimeout(closeWin, 60000);
        }
        if (document.readyState === 'complete') {
          setTimeout(doPrint, 150);
        } else {
          window.addEventListener('load', function () { setTimeout(doPrint, 150); });
        }
      })();
    </scr` + `ipt>`;

  const htmlWithScript = html.replace('</body>', `${autoPrintScript}</body>`);

  // Open a small popup window for printing. Triggered from a user click,
  // so popup blockers allow it.
  const printWindow = window.open('', '_blank', 'width=420,height=640,left=200,top=100');

  if (!printWindow) {
    // Popup blocked: fall back to hidden-iframe printing.
    printViaHiddenIframe(html);
    return;
  }

  try {
    printWindow.document.open();
    printWindow.document.write(htmlWithScript);
    printWindow.document.close();
  } catch (err) {
    console.error('Print window failed:', err);
    try { printWindow.close(); } catch { /* noop */ }
    printViaHiddenIframe(html);
  }
};

/** Fallback: print via a hidden iframe when popups are blocked. */
const printViaHiddenIframe = (html: string): void => {
  const existing = document.getElementById('thermal-print-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'thermal-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    alert('Failed to open print frame');
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error('Print failed:', err);
    }
    const cleanup = () => {
      const f = document.getElementById('thermal-print-frame');
      if (f) f.remove();
    };
    iframe.contentWindow?.addEventListener?.('afterprint', cleanup);
    setTimeout(cleanup, 2000);
  };

  if (iframe.contentWindow?.document.readyState === 'complete') {
    setTimeout(triggerPrint, 50);
  } else {
    iframe.onload = () => setTimeout(triggerPrint, 50);
  }
};

// ---------- Existing utilities used by POS DataTable (kept) ----------

export const printReceipt = (
  rows: TableRow[],
  title: string,
  calculateTotal: () => number,
  addReceipt: (receipt: { type: 'purchase' | 'sales' | 'adjustment'; items: ReceiptItem[]; totalAmount: number }) => void,
  type: 'purchase' | 'sales' | 'adjustment',
  clearAllFields: () => void,
  showPreviewFirst: boolean = false,
  onShowPreview?: (receipt: any) => void,
) => {
  const receiptItems: ReceiptItem[] = rows
    .filter(row => row.itemName && row.qty > 0 && row.price > 0)
    .map(row => ({
      id: row.id,
      itemName: row.itemName,
      qty: row.qty,
      price: row.price,
      total: row.qty * row.price,
    }));

  if (receiptItems.length === 0) {
    alert('Please add items before printing receipt');
    return;
  }

  const total = calculateTotal();
  const now = new Date();
  const date = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo' });
  const time = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo' });

  addReceipt({ type, items: receiptItems, totalAmount: total });

  if (showPreviewFirst && onShowPreview) {
    onShowPreview({
      items: receiptItems,
      totalAmount: total,
      type,
      date,
      time,
    });
    clearAllFields();
    return;
  }

  printDesktopReceipt({ items: receiptItems, totalAmount: total, type, date, time });
  clearAllFields();
};

// ---------- RawBT (Android only) ----------

export const printToRawBT = (
  rowsOrReceipt: TableRow[] | ThermalReceipt | null | undefined,
  titleOrUnused?: string,
  calculateTotal?: () => number,
  addReceipt?: (receipt: { type: 'purchase' | 'sales' | 'adjustment'; items: ReceiptItem[]; totalAmount: number }) => void,
  type?: 'purchase' | 'sales' | 'adjustment',
  clearAllFields?: () => void,
): boolean => {
  const isAndroid = /Android/i.test(navigator.userAgent);
  if (!isAndroid) {
    alert('RawBT printing is only available on Android devices');
    return false;
  }

  // Support two call shapes: (rows, ...args) from POS DataTable, or (receipt) from reprints.
  let receiptItems: ReceiptItem[] = [];
  let totalAmount = 0;
  let dateStr = '';
  let timeStr = '';
  let invoiceNumber = '';
  let receiptType: ThermalReceipt['type'] = type;
  let balance: ReturnType<typeof billBalance> = null;
  let customerName: ThermalReceipt['customerName'];

  const isRowsCall = Array.isArray(rowsOrReceipt);

  if (isRowsCall) {
    const rows = rowsOrReceipt as TableRow[];
    receiptItems = rows
      .filter(row => row.itemName && row.qty > 0 && row.price > 0)
      .map(row => ({
        id: row.id,
        itemName: row.itemName,
        qty: row.qty,
        price: row.price,
        total: row.qty * row.price,
      }));

    if (receiptItems.length === 0) {
      alert('Please add items before printing receipt');
      return false;
    }

    totalAmount = calculateTotal ? calculateTotal() : receiptItems.reduce((s, r) => s + r.total, 0);
    const now = new Date();
    timeStr = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo' });
    dateStr = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo' });

    if (addReceipt && type) {
      addReceipt({ type, items: receiptItems, totalAmount });
    }
    invoiceNumber = getInvoiceNumber(null);
  } else {
    const receipt = rowsOrReceipt;
    if (!receipt?.items?.length) {
      alert('No items to print');
      return false;
    }
    receiptItems = receipt.items;
    receiptType = receipt.type;
    customerName = receipt.customerName;
    balance = billBalance(receipt);
    totalAmount = receipt.totalAmount;
    timeStr = receipt.time;
    dateStr = receipt.date || '';
    invoiceNumber = getInvoiceNumber(receipt);
  }

  const escPos = generateESCPOSText(invoiceNumber, dateStr, receiptTime(timeStr), receiptItems, totalAmount, receiptType, customerName, balance);
  const rawbtUrl = `intent://print?text=${encodeURIComponent(escPos)}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end`;

  try {
    window.location.href = rawbtUrl;
    if (clearAllFields) clearAllFields();
    return true;
  } catch (error) {
    console.error('RawBT print error:', error);
    alert('Failed to open RawBT app. Please make sure RawBT is installed.');
    return false;
  }
};

function generateESCPOSText(
  invoiceNumber: string,
  date: string,
  time: string,
  items: ReceiptItem[],
  total: number,
  type: ThermalReceipt['type'],
  customerName: ThermalReceipt['customerName'],
  balance: ReturnType<typeof billBalance>,
): string {
  const ESC = '\x1B';
  const INIT = ESC + '@';
  const CENTER = ESC + 'a' + '\x01';
  const RIGHT = ESC + 'a' + '\x02';
  const LEFT = ESC + 'a' + '\x00';
  const FONT_SMALL = ESC + 'M' + '\x01';
  const FONT_NORMAL = ESC + 'M' + '\x00';
  const CUT = ESC + 'i';
  const isBazarBill = Boolean(balance);
  const nameWidth = isBazarBill ? 17 : 13;
  const formatLine = (name: string, qty: string, price: string, amount: string) => {
    const prefix = `${name.padEnd(nameWidth)} ${qty.padStart(6)}`;
    const rate = isBazarBill ? '' : ` ${price.padStart(7)}`;
    return `${prefix}${rate} ${amount.padStart(7)}`;
  };
  const { lines, discount } = getThermalPricing(items, type);

  let r = INIT;
  r += CENTER + ESC + 'E1' + RECEIPT_NAME_LINES[0].split('').join(' ') + ESC + 'E0' + '\n';
  r += FONT_SMALL + RECEIPT_NAME_LINES[1] + '\n';
  r += CENTER + SHOP_ADDRESS + '\n' + SHOP_TELEPHONE + '\n';
  r += '--------------------------------\n';
  r += LEFT;
  r += `Invoice: ${invoiceNumber}\n`;
  if (customerName) r += `Customer: ${customerName.replace(/[\x00-\x1f\x7f]/g, ' ')}\n`;
  const dateLabel = `Date: ${date}`;
  r += dateLabel + (time ? `Time: ${time}`.padStart(32 - dateLabel.length) : '') + '\n';
  r += '--------------------------------\n';
  r += formatLine('ITEM', 'QTY', type === 'sales' ? 'RATE' : 'PRICE', 'AMT') + '\n';
  r += '--------------------------------\n';
  lines.forEach(it => {
    const name = it.itemName.length > nameWidth ? it.itemName.slice(0, nameWidth - 3) + '...' : it.itemName;
    r += formatLine(name, formatReceiptQuantity(Number(it.qty), it.unit), it.rate.toFixed(1), it.total.toFixed(1)) + '\n';
  });
  r += '--------------------------------\n';
  if (!isBazarBill && discount > 0) {
    r += `Subtotal: Rs. ${(total + discount).toFixed(2)}\n`;
    r += `Total Discount: -Rs. ${discount.toFixed(2)}\n`;
    r += '--------------------------------\n';
  }
  r += RIGHT + `TOTAL: Rs. ${total.toFixed(2)}\n`;
  if (balance) {
    r += balance.due + '\n';
    r += '--------------------------------\n';
    r += balance.forward + '\n';
    r += '--------------------------------\n';
  }
  r += CENTER;
  r += `Items: ${items.length}\n\n`;
  r += RECEIPT_FOOTER_LINES.join('\n') + FONT_NORMAL + '\n\n\n';
  r += CUT;
  return r;
}
