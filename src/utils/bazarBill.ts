import type { CustomerBill } from '@/services/receiptService';

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });
export const shopDate = () => day.format(new Date());
const cents = (value: number) => Math.round(value * 100);

export function summarizeBills(bills: CustomerBill[], today: string) {
  const accounts = new Map<string, { due: number; paid: number; sales: number; open: CustomerBill[] }>();
  for (const bill of bills) {
    if (!bill.customer_id) continue;
    const account = accounts.get(bill.customer_id) ?? { due: 0, paid: 0, sales: 0, open: [] as CustomerBill[] };
    account.due += cents(bill.due_amount);
    if (bill.due_amount > 0) account.open.push(bill);
    let initial = cents(bill.paid_amount ?? 0);
    for (const payment of bill.payments) {
      initial -= cents(payment.amount);
      if (day.format(new Date(payment.created_at)) === today) account.paid += cents(payment.amount);
    }
    if (bill.date === today) {
      account.sales += cents(bill.total_amount);
      account.paid += Math.max(0, initial);
    }
    accounts.set(bill.customer_id, account);
  }
  return accounts;
}
