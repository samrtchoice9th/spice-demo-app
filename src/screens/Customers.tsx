import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { receiptService } from '@/services/receiptService';
import { shopDate, summarizeBills } from '@/utils/bazarBill';
import { useToast } from '@/hooks/use-toast';
import { useCustomers } from '@/contexts/CustomersContext';
import { useReceipts } from '@/contexts/ReceiptsContext';
import { useNavigate } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search } from 'lucide-react';
import { CustomerForm } from '@/components/customers/CustomerForm';
import { WhatsAppButton } from '@/components/WhatsAppButton';

const money = (cents: number) => 'Rs. ' + (cents / 100).toLocaleString('en-LK', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});


const Customers = () => {
  const { customers, loading, addCustomer } = useCustomers();
  const { refreshReceipts } = useReceipts();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const { user } = useAuth();
  const { toast } = useToast();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState('');
  const bills = useQuery({
    queryKey: ['bazar-bills', user?.id],
    queryFn: () => receiptService.getCustomerStatementReceipts(),
    gcTime: 0,
    refetchInterval: 60000,
  });
  const today = shopDate();
  const accounts = useMemo(() => summarizeBills(bills.data ?? [], today), [bills.data, today]);

  async function savePayment(id: string) {
    const amount = Math.round(Number(amounts[id]) * 100);
    const account = accounts.get(id);
    if (saving || !account || !amount || amount < 0 || amount > account.due) return;
    setSaving(id);
    let remaining = amount;
    try {
      // Statement receipts are ordered oldest first.
      for (const bill of account.open) {
        const portion = Math.min(remaining, Math.round(bill.due_amount * 100));
        if (!portion) continue;
        await receiptService.payDue(bill.id, portion / 100, 'cash');
        remaining -= portion;
        if (!remaining) break;
      }
      toast({ title: money(amount - remaining) + ' received' });
    } catch {
      toast({
        title: 'Check payment history before retrying',
        description: money(amount - remaining) + ' confirmed. The last payment could not be verified.',
        variant: 'destructive',
      });
    } finally {
      setAmounts(values => ({ ...values, [id]: '' }));
      await Promise.allSettled([bills.refetch(), refreshReceipts()]);
      setSaving('');
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter(c => c.name.toLowerCase().includes(q) || c.phone?.includes(q));
  }, [customers, search]);

  return (
    <div className="p-1 sm:p-4">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-lg sm:text-xl font-bold text-foreground">Bazar Bill</h1>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search customers..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      {bills.isError ? (
        <Button onClick={() => bills.refetch()}>Retry loading balances</Button>
      ) : loading || bills.isLoading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No customers found</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[590px] text-sm tabular-nums">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="p-3 text-left">Customer Name</th>
                <th className="p-3 text-right">Previous Balance</th>
                <th className="p-3 text-left">Today Paid Amount</th>
                <th className="p-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const { due = 0, sales = 0, paid = 0, open = [] } = accounts.get(c.id) ?? {};
                const value = amounts[c.id] ?? '';
                return (
                  <tr key={c.id} className="border-t hover:bg-muted/40">
                    <td className="p-3">
                      <button className="text-left font-semibold text-primary underline-offset-4 hover:underline"
                        onClick={() => navigate('/customers/' + c.id)}>{c.name}</button>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {c.phone}
                        {c.whatsapp_number && (
                          <WhatsAppButton phone={c.whatsapp_number} message={'Hi ' + c.name}
                            label="" size="icon" variant="ghost" />
                        )}
                      </div>
                      {c.address && <div className="text-xs text-muted-foreground">{c.address}</div>}
                    </td>
                    <td className="p-3 text-right">
                      {money(due + paid - sales)}
                      {sales > 0 && <div className="text-xs text-muted-foreground">Today +{money(sales)}</div>}
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{money(paid)}</div>
                      {due > 0 && (
                        <form className="mt-1 flex gap-2" onSubmit={event => {
                          event.preventDefault();
                          void savePayment(c.id);
                        }}>
                          <Input aria-label={'Cash received from ' + c.name} placeholder="Cash amount"
                            className="h-8 w-32" type="number" inputMode="decimal" min="0.01"
                            max={due / 100} step="0.01" required disabled={saving === c.id}
                            value={value} onChange={e => setAmounts({ ...amounts, [c.id]: e.target.value })} />
                          <Button size="sm" disabled={!!saving || !value || bills.isFetching}>
                            {saving === c.id ? 'Saving…' : 'Save'}
                          </Button>
                        </form>
                      )}
                    </td>
                    <td className="p-3 text-right font-semibold whitespace-nowrap">
                      {money(due)}
                      {open.some(bill => bill.due_date && bill.due_date <= today) && (
                        <div className="text-xs text-destructive">Overdue</div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <CustomerForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSave={async (data) => { await addCustomer(data); }}
      />
    </div>
  );
};

export default Customers;
