import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Sidebar } from "@/components/Sidebar";
import { TopNavigation } from "@/components/TopNavigation";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ReceiptsProvider } from "@/contexts/ReceiptsContext";
import { InventoryProvider } from "@/contexts/InventoryContext";
import { ProductsProvider } from "@/contexts/ProductsContext";
import { CustomersProvider } from "@/contexts/CustomersContext";
import { SuppliersProvider } from "@/contexts/SuppliersContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <ProtectedRoute>
      <ReceiptsProvider>
        <ProductsProvider>
          <CustomersProvider>
            <SuppliersProvider>
              <InventoryProvider>
                <SidebarProvider>
                  <div className="flex min-h-screen bg-background w-full">
                    <Sidebar />
                    <div className="min-w-0 flex-1 flex flex-col xl:ml-0">
                      <TopNavigation />
                      <main className="flex-1 px-2 sm:px-4 pt-2">
                        <Outlet />
                      </main>
                    </div>
                  </div>
                </SidebarProvider>
              </InventoryProvider>
            </SuppliersProvider>
          </CustomersProvider>
        </ProductsProvider>
      </ReceiptsProvider>
    </ProtectedRoute>
  );
}
