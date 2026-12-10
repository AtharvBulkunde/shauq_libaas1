import { ProductItem } from '../../types/store';
import { formatINR } from '../../utils/format';

export interface AdminOverviewData {
  kpis: {
    netRevenuePaise: number;
    grossRevenuePaise: number;
    totalRefundedPaise: number;
    totalOrders: number;
    pendingOrdersCount: number;
    completedOrdersCount: number;
    totalCustomers: number;
    lowStockCount: number;
    soldOutCount: number;
    unreadNotifications: number;
  };
  dailySeries: { label: string; revenuePaise: number; orders: number }[];
  paymentMethodTotals: Record<string, number>;
  bestsellingProducts: ProductItem[];
  lowStockProducts: ProductItem[];
  soldOutProducts: ProductItem[];
}

interface AdminOverviewTabProps {
  overview: AdminOverviewData;
  onJumpToTab: (tab: 'inventory' | 'orders') => void;
}

export function AdminOverviewTab({ overview, onJumpToTab }: AdminOverviewTabProps) {
  const { kpis, dailySeries, paymentMethodTotals, bestsellingProducts, lowStockProducts, soldOutProducts } =
    overview;

  const maxRev = Math.max(1, ...dailySeries.map((d) => d.revenuePaise));
  const totalPaymentVol = Math.max(
    1,
    Object.values(paymentMethodTotals).reduce((a, b) => a + b, 0)
  );

  return (
    <div className="space-y-8">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Net Revenue', value: formatINR(kpis.netRevenuePaise), sub: `Gross ${formatINR(kpis.grossRevenuePaise)}` },
          { label: 'Total Orders', value: String(kpis.totalOrders), sub: `${kpis.pendingOrdersCount} active · ${kpis.completedOrdersCount} delivered` },
          { label: 'Total Customers', value: String(kpis.totalCustomers), sub: `Refunded ${formatINR(kpis.totalRefundedPaise)}` },
          { label: 'Stock Alerts', value: `${kpis.lowStockCount} Low / ${kpis.soldOutCount} Out`, sub: 'Live variant inventory monitor' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-1"
          >
            <div className="text-xs text-stone-500">{kpi.label}</div>
            <div className="text-xl font-semibold font-mono-tabular">{kpi.value}</div>
            <div className="text-[11px] text-stone-400 font-mono-tabular">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Revenue Bar Chart + Payment Methods */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">7-Day Captured Revenue (INR)</h3>
            <span className="text-xs font-mono-tabular text-stone-500">Razorpay Verified</span>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-4">
            {dailySeries.map((day) => {
              const pct = Math.max(6, Math.round((day.revenuePaise / maxRev) * 100));
              return (
                <div key={day.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] font-mono-tabular text-stone-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {formatINR(day.revenuePaise)}
                  </div>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${day.revenuePaise > 0 ? pct : 4}%` }}
                      className={`w-full rounded-t transition-all ${
                        day.revenuePaise > 0
                          ? 'bg-stone-900 dark:bg-stone-200'
                          : 'bg-stone-200 dark:bg-stone-800'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-mono-tabular text-stone-500 whitespace-nowrap">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-4">
          <h3 className="text-sm font-semibold">Payment Method Volume</h3>
          <div className="space-y-3 text-xs">
            {Object.entries(paymentMethodTotals).map(([method, amount]) => {
              const share = Math.round((amount / totalPaymentVol) * 100);
              return (
                <div key={method} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="uppercase font-medium">{method}</span>
                    <span className="font-mono-tabular">
                      {formatINR(amount)} ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${share}%` }}
                      className="h-full bg-amber-700 dark:bg-amber-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bestsellers & Inventory Alerts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Bestselling Editions</h3>
            <button onClick={() => onJumpToTab('orders')} className="text-xs underline cursor-pointer">
              View Orders
            </button>
          </div>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {bestsellingProducts.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.name}</div>
                  <div className="text-stone-500 font-mono-tabular">{p.sku}</div>
                </div>
                <div className="text-right font-mono-tabular shrink-0">
                  <div className="font-semibold">{p.totalSoldStock} sold</div>
                  <div className="text-stone-500">{formatINR(p.effectiveSellingPaise)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Low Stock &amp; Sold-Out Alerts</h3>
            <button onClick={() => onJumpToTab('inventory')} className="text-xs underline cursor-pointer">
              Manage Stock
            </button>
          </div>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {[...soldOutProducts, ...lowStockProducts].slice(0, 6).map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.name}</div>
                  <div className="text-stone-500 font-mono-tabular">{p.sku}</div>
                </div>
                <span
                  className={`font-mono-tabular font-medium shrink-0 ${
                    p.isSoldOut ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {p.isSoldOut ? 'SOLD OUT (0)' : `LOW (${p.totalAvailableStock})`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
