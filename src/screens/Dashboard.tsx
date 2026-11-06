
import React, { useMemo } from 'react';
import { ShoppingCart, Package, Warehouse, Receipt, AlertTriangle } from 'lucide-react';
import { useReceipts } from '@/contexts/ReceiptsContext';
import { useInventory } from '@/contexts/InventoryContext';
import { DashboardStats } from '@/components/DashboardStats';
import { LaunchShowcase } from '@/components/LaunchShowcase';
import { AppGuide } from '@/components/AppGuide';

const Dashboard = () => {
  const { receipts, loading: receiptsLoading } = useReceipts();
  const { inventory } = useInventory();

  // Issue #15: Memoize dashboard stats
  const { totalSales, totalPurchases, totalInventoryItems, totalReceipts } = useMemo(() => {
    let sales = 0;
    let purchases = 0;
    for (const r of receipts) {
      if (r.type === 'sales') sales += r.totalAmount;
      else if (r.type === 'purchase') purchases += r.totalAmount;
    }
    return {
      totalSales: sales,
      totalPurchases: purchases,
      totalInventoryItems: inventory.length,
      totalReceipts: receipts.length,
    };
  }, [receipts, inventory.length]);

  const overdueInfo = useMemo(() => {
    const now = new Date();
    const overdue = receipts.filter(r => r.due_amount && r.due_amount > 0 && r.due_date && new Date(r.due_date) <= now);
    const totalOverdue = overdue.reduce((sum, r) => sum + (r.due_amount || 0), 0);
    return { count: overdue.length, total: totalOverdue };
  }, [receipts]);

  const stats = [
    { title: 'Total Sales', value: receiptsLoading ? 'Loading...' : `Rs.${totalSales.toLocaleString()}`, icon: ShoppingCart, color: 'bg-green-100 text-green-700' },
    { title: 'Purchases', value: receiptsLoading ? 'Loading...' : `Rs.${totalPurchases.toLocaleString()}`, icon: Package, color: 'bg-blue-100 text-blue-700' },
    { title: 'Inventory Items', value: totalInventoryItems.toString(), icon: Warehouse, color: 'bg-purple-100 text-purple-700' },
    { title: 'Receipts', value: totalReceipts.toString(), icon: Receipt, color: 'bg-orange-100 text-orange-700' },
  ];

  return (
    <div className="flex-1 p-3 sm:p-6 lg:p-8">
      <h1 className="text-lg sm:text-2xl font-bold text-center mb-4 sm:mb-8 text-foreground">Dashboard</h1>
      <LaunchShowcase />
      <AppGuide />
      <DashboardStats stats={stats} />

      {overdueInfo.count > 0 && (
        <div className="my-4 p-4 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-destructive flex-shrink-0" />
          <div>
            <p className="font-semibold text-destructive">
              {overdueInfo.count} Overdue Payment{overdueInfo.count > 1 ? 's' : ''}
            </p>
            <p className="text-sm text-destructive/80">
              Total overdue: Rs. {overdueInfo.total.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      <div className="bg-card rounded-lg shadow-lg p-3 sm:p-6 border border-border">
        <h2 className="text-base sm:text-xl font-semibold text-foreground mb-2 sm:mb-4">Welcome to Spice Pvt Ltd Management System</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Manage your spice business efficiently with our comprehensive system. Track sales, manage purchases, 
          monitor inventory, and generate receipts all in one place.
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <div className="p-3 bg-muted/50 rounded-lg">
            <h3 className="font-semibold text-foreground mb-2 text-sm">Quick Actions</h3>
            <ul className="text-xs sm:text-sm text-muted-foreground space-y-1">
              <li>• Record new sales transactions</li>
              <li>• Add purchase entries</li>
              <li>• Update inventory levels</li>
              <li>• Generate receipts</li>
            </ul>
          </div>
          <div className="p-3 bg-muted/50 rounded-lg">
            <h3 className="font-semibold text-foreground mb-2 text-sm">Features</h3>
            <ul className="text-xs sm:text-sm text-muted-foreground space-y-1">
              <li>• Customer & Supplier management</li>
              <li>• Due tracking & reminders</li>
              <li>• WhatsApp receipt sharing</li>
              <li>• PDF receipt generation</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
