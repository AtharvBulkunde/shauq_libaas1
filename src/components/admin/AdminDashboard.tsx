import {
  BarChart3,
  Boxes,
  CreditCard,
  LogOut,
  Package,
  RefreshCw,
  ShieldAlert,
  Tag,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CategoryItem, OrderRecord, ProductItem, PromotionItem } from '../../types/store';
import { AdminAuthGate } from './AdminAuthGate';
import {
  AdminCatalogTabs,
  AdminCouponEntry,
  PriceHistoryEntry,
  StockMovementEntry,
} from './AdminCatalogTabs';
import {
  AdminOrdersAuditTabs,
  AuditLogEntry,
  CustomerSummaryEntry,
  PaymentEntry,
  RefundEntry,
  SupportTicketEntry,
} from './AdminOrdersAuditTabs';
import { AdminOverviewData, AdminOverviewTab } from './AdminOverviewTab';

interface AdminDashboardProps {
  onExitToStore: () => void;
  onStoreCatalogChanged: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'overview' | 'products' | 'inventory' | 'promotions' | 'orders' | 'payments' | 'audit';

export function AdminDashboard({
  onExitToStore,
  onStoreCatalogChanged,
  onNotify,
}: AdminDashboardProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<{ email: string; role: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovementEntry[]>([]);
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);
  const [coupons, setCoupons] = useState<AdminCouponEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [refunds, setRefunds] = useState<RefundEntry[]>([]);
  const [customers, setCustomers] = useState<CustomerSummaryEntry[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const loadAll = useCallback(async (token: string) => {
    setLoading(true);
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [ovRes, prodRes, movRes, promoRes, ordRes, opsRes] = await Promise.all([
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/products', { headers }),
        fetch('/api/admin/stock-movements', { headers }),
        fetch('/api/admin/promotions', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/operations', { headers }),
      ]);
      if (ovRes.status === 401) {
        setAdminToken(null);
        setAdminUser(null);
        return;
      }
      const [ovData, prodData, movData, promoData, ordData, opsData] = await Promise.all([
        ovRes.json(),
        prodRes.json(),
        movRes.json(),
        promoRes.json(),
        ordRes.json(),
        opsRes.json(),
      ]);
      setOverview(ovData);
      setProducts(prodData.products || []);
      setCategories(prodData.categories || []);
      setPriceHistory(prodData.priceHistory || []);
      setStockMovements(movData.stockMovements || []);
      setPromotions(promoData.promotions || []);
      setCoupons(promoData.coupons || []);
      setOrders(ordData.orders || []);
      setPayments(ordData.payments || []);
      setRefunds(ordData.refunds || []);
      setCustomers(opsData.customers || []);
      setSupportTickets(opsData.supportTickets || []);
      setAuditLogs(opsData.auditLogs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      void loadAll(adminToken);
    }
  }, [adminToken, loadAll]);

  if (!adminToken || !adminUser) {
    return (
      <AdminAuthGate
        onAuthenticated={(token, user) => {
          setAdminToken(token);
          setAdminUser(user);
        }}
        onExit={onExitToStore}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
    { id: 'products', label: 'Products & Pricing', icon: Package },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes },
    { id: 'promotions', label: 'Offers & Coupons', icon: Tag },
    { id: 'orders', label: 'Orders & Dispatch', icon: Truck },
    { id: 'payments', label: 'Payments & Refunds', icon: CreditCard },
    { id: 'audit', label: 'Customers & Audit', icon: ShieldAlert },
  ];

  const handleRefreshAll = () => {
    void loadAll(adminToken);
    onStoreCatalogChanged();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* 240px-equivalent Sidebar */}
        <aside className="lg:col-span-3 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-6">
          <div className="pb-4 border-b border-stone-200 dark:border-stone-800">
            <div className="text-xs text-stone-500">Operations Console</div>
            <div className="font-semibold text-sm truncate mt-0.5">{adminUser.name}</div>
            <div className="text-[11px] font-mono-tabular text-stone-400 truncate">{adminUser.email}</div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                      : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-col gap-2">
            <button
              onClick={handleRefreshAll}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync Ledger
            </button>
            <button
              onClick={() => {
                setAdminToken(null);
                setAdminUser(null);
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-stone-500 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock Console
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
            <div className="text-xs text-stone-500">
              Vespera Operations <span aria-hidden="true">/</span>{' '}
              <span className="text-stone-900 dark:text-stone-100 font-medium">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
            <button
              onClick={onExitToStore}
              className="text-xs underline underline-offset-4 text-stone-600 dark:text-stone-300 cursor-pointer"
            >
              Preview Live Storefront
            </button>
          </div>

          {activeTab === 'overview' && overview && (
            <AdminOverviewTab
              overview={overview}
              onJumpToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {(activeTab === 'products' || activeTab === 'inventory' || activeTab === 'promotions') && (
            <AdminCatalogTabs
              activeTab={activeTab}
              authToken={adminToken}
              products={products}
              categories={categories}
              priceHistory={priceHistory}
              stockMovements={stockMovements}
              promotions={promotions}
              coupons={coupons}
              onRefresh={handleRefreshAll}
              onNotify={onNotify}
            />
          )}

          {(activeTab === 'orders' || activeTab === 'payments' || activeTab === 'audit') && (
            <AdminOrdersAuditTabs
              activeTab={activeTab}
              authToken={adminToken}
              orders={orders}
              payments={payments}
              refunds={refunds}
              customers={customers}
              supportTickets={supportTickets}
              auditLogs={auditLogs}
              onRefresh={handleRefreshAll}
              onNotify={onNotify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
