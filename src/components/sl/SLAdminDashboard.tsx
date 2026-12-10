import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Headphones,
  LayoutGrid,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  PanelBottom,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  SLAboutContent,
  SLBanner,
  SLCategory,
  SLContactContent,
  SLContactEnquiry,
  SLEnquiryStatus,
  SLFooterContent,
  SLOrder,
  SLPayment,
  SLProduct,
  SLStoreSettings,
  SLSupportChatThread,
} from '../../types/slStore';
import { formatDateTime, formatINR } from '../../utils/format';
import { AdminAboutPanel } from './admin/AdminAboutPanel';
import { AdminEnquiriesPanel } from './admin/AdminEnquiriesPanel';
import { AdminFooterPanel } from './admin/AdminFooterPanel';
import { AdminProductEditorModal } from './admin/AdminProductEditorModal';
import { AdminSupportChatPanel } from './admin/AdminSupportChatPanel';

interface SLAdminDashboardProps {
  customerToken: string | null;
  customerRole?: string;
  onExitToStore: () => void;
  onStoreCatalogChanged: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface AdminSnapshot {
  kpis: {
    totalRevenuePaise: number;
    totalOrders: number;
    pendingOrdersCount: number;
    completedOrdersCount: number;
    cancelledOrdersCount: number;
    pendingVerificationsCount: number;
    totalCustomers: number;
    lowStockCount: number;
    abandonedCartsCount: number;
    newEnquiriesCount?: number;
  };
  dailySeries: { label: string; revenuePaise: number; orders: number }[];
  categories: SLCategory[];
  products: (SLProduct & { categoryName: string; totalStock: number })[];
  orders: SLOrder[];
  payments: SLPayment[];
  customers: {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    phoneVerified: boolean;
    role: string;
    createdAt: string;
  }[];
  coupons: {
    id: number;
    code: string;
    description: string;
    discountType: string;
    discountValue: number;
    minOrderPaise: number;
    usedCount: number;
    active: boolean;
  }[];
  reviews: {
    id: number;
    productId: number;
    userName: string;
    rating: number;
    title: string;
    comment: string;
    approved: boolean;
  }[];
  returns: {
    id: number;
    orderNumber: string;
    reason: string;
    status: string;
    createdAt: string;
  }[];
  supportTickets: {
    id: number;
    ticketNumber: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
  }[];
  supportChats: SLSupportChatThread[];
  notifications: { id: number; type: string; title: string; message: string; createdAt: string }[];
  auditLogs: {
    id: number;
    actorEmail: string;
    action: string;
    entityType: string;
    details: string;
    createdAt: string;
  }[];
  abandonedCarts: { id: number; sessionKey: string; userEmail?: string | null; subtotalPaise: number; updatedAt: string }[];
  enquiries: SLContactEnquiry[];
  settings: SLStoreSettings | null;
  providers?: {
    emailConfigured: boolean;
    emailProvider: string;
    smsConfigured: boolean;
    smsProvider: string;
    razorpayConfigured: boolean;
    envOverrideActive: boolean;
    ownerEmail: string;
  };
  aboutContent: SLAboutContent;
  contactContent: SLContactContent;
  footerContent: SLFooterContent;
  banners?: SLBanner[];
}

export function SLAdminDashboard({
  customerToken,
  customerRole,
  onExitToStore,
  onStoreCatalogChanged,
  onNotify,
}: SLAdminDashboardProps) {
  const isOwnerCustomerSession = customerRole === 'owner' || customerRole === 'admin';
  const [adminToken, setAdminToken] = useState<string | null>(
    isOwnerCustomerSession ? customerToken : null
  );
  const [setupRequired, setSetupRequired] = useState(false);
  const [authEmail, setAuthEmail] = useState('bulkundeatharv407@gmail.com');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<
    'overview' | 'catalog' | 'orders' | 'marketing' | 'customers' | 'about' | 'enquiries' | 'support_chat' | 'footer'
  >('overview');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  // Product Editor Modal
  const [editingProduct, setEditingProduct] = useState<SLProduct | null>(null);

  // Screenshot preview modal
  const [previewScreenshot, setPreviewScreenshot] = useState<{ orderNumber: string; src: string } | null>(null);

  // Add Product Form
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCatId, setPCatId] = useState<number>(1);
  const [pOriginalRs, setPOriginalRs] = useState('4999');
  const [pSellingRs, setPSellingRs] = useState('3999');
  const [pStock, setPStock] = useState('15');
  const [pSize, setPSize] = useState('M');
  const [pColor, setPColor] = useState('Obsidian Black');
  const [pFabric, setPFabric] = useState('100% Cotton Linen');
  const [pMotif, setPMotif] = useState('kurta');
  const [pImageUrl, setPImageUrl] = useState('');
  const [newCatName, setNewCatName] = useState('');

  // Settings Form
  const [sUpi, setSUpi] = useState('bulkundeatharv@oksbi');
  const [sMerchant, setSMerchant] = useState('SL Enterprises');
  const [sWa, setSWa] = useState('+919820144510');
  const [sFreeThresholdRs, setSFreeThresholdRs] = useState('2999');
  const [sShippingRs, setSShippingRs] = useState('149');
  const [sHeroTitle, setSHeroTitle] = useState('');
  const [sHeroSubtitle, setSHeroSubtitle] = useState('');
  const [sAnnouncement, setSAnnouncement] = useState('');

  // Banners Manager
  const [bannersDraft, setBannersDraft] = useState<SLBanner[]>([]);

  // Security Password Rotation
  const [secCurrentPw, setSecCurrentPw] = useState('');
  const [secNewPw, setSecNewPw] = useState('');

  // Coupon Form
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percentage' | 'fixed'>('percentage');
  const [cVal, setCVal] = useState('10');

  // Tracking inputs per order
  const [awbInputs, setAwbInputs] = useState<Record<number, { carrier: string; trackingNumber: string }>>({});

  useEffect(() => {
    if (isOwnerCustomerSession && customerToken && !adminToken) {
      setAdminToken(customerToken);
    }
  }, [isOwnerCustomerSession, customerToken, adminToken]);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setSetupRequired(Boolean(d.setupRequired));
      })
      .catch(() => undefined);
  }, []);

  const loadSnapshot = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/snapshot', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        setAdminToken(null);
        return;
      }
      const data = (await res.json()) as AdminSnapshot;
      setSnapshot(data);
      if (data.banners) setBannersDraft(data.banners);
      if (data.categories.length > 0) setPCatId(data.categories[0].id);
      if (data.settings) {
        setSUpi(data.settings.upiId);
        setSMerchant(data.settings.merchantName);
        setSWa(data.settings.whatsappNumber);
        setSFreeThresholdRs(String(Math.round(data.settings.freeShippingThresholdPaise / 100)));
        setSShippingRs(String(Math.round(data.settings.shippingChargePaise / 100)));
        setSHeroTitle(data.settings.heroTitle);
        setSHeroSubtitle(data.settings.heroSubtitle);
        setSAnnouncement(data.settings.announcementText);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = setupRequired ? '/api/admin/claim' : '/api/admin/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: authEmail, password: authPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Authentication failed.');
      return;
    }
    setAdminToken(data.token);
    setSetupRequired(false);
    setAuthPassword('');
    onNotify('Admin Console unlocked.');
  };

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    if (!adminToken) return null;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify((data as { error?: string }).error || 'Admin operation failed.', 'error');
      return null;
    }
    return data;
  };

  const handleExportCsv = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/export/orders.csv', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) {
      onNotify('CSV export failed.', 'error');
      return;
    }
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sl-enterprises-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported orders CSV.');
  };

  const handleExportSourcePdf = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/export/source.pdf', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) {
      onNotify('Source PDF download failed.', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SL_ENTERPRISES_All_Files.pdf';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded complete source archive PDF.');
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="p-6 glass-modal rounded-2xl space-y-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-stone-500">
            <Lock className="w-4 h-4" />
            Private Owner Portal Authentication
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold">
              {setupRequired ? 'Initialize Owner Portal' : 'Owner Portal Sign In'}
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              {setupRequired
                ? 'First-run owner claim: create the private owner password (min 8 chars). Customers can never access this portal.'
                : 'Restricted to the store owner. Customer credentials are blocked from accessing owner controls.'}
            </p>
          </div>
          {customerRole === 'customer' && (
            <div className="p-3 text-xs bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 rounded-lg">
              You are currently signed in as a Customer. Enter private Owner Portal credentials to proceed.
            </div>
          )}
          {authError && (
            <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 rounded">
              {authError}
            </div>
          )}
          <form onSubmit={handleAdminAuth} className="space-y-3 text-xs">
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full px-3 py-2 text-sm glass-input rounded-xl"
            />
            <input
              type="password"
              required
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder={setupRequired ? 'Create Passcode (min 8 chars)' : 'Admin Passcode'}
              className="w-full px-3 py-2 text-sm glass-input rounded-xl"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 text-sm font-medium rounded-md cursor-pointer"
            >
              {setupRequired ? 'Claim Admin Access' : 'Unlock Admin Dashboard'}
            </button>
          </form>
          <button
            type="button"
            onClick={onExitToStore}
            className="w-full text-xs text-stone-500 hover:underline cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const maxDailyRev = Math.max(
    1,
    ...(snapshot?.dailySeries.map((d) => d.revenuePaise) || [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-stone-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> Role-Protected Operations
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-0.5">
            SL ENTERPRISES Admin Console
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Orders CSV
          </button>
          <button
            type="button"
            onClick={() => void handleExportSourcePdf()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Source Code PDF
          </button>
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Console
          </button>
          <button
            type="button"
            onClick={onExitToStore}
            className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-md font-medium cursor-pointer"
          >
            View Storefront
          </button>
        </div>
      </div>

      {/* Admin Sidebar + Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 p-3 glass-panel rounded-2xl space-y-1 text-xs lg:sticky lg:top-20">
          <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-stone-400 font-semibold">
            Owner Operations
          </div>
          {[
            { id: 'overview' as const, label: 'Sales Analytics & Overview', icon: LayoutGrid },
            { id: 'orders' as const, label: `Orders & UPI (${snapshot?.kpis.pendingVerificationsCount ?? 0})`, icon: ShoppingBag },
            { id: 'catalog' as const, label: `Products & Stock (${snapshot?.products.length ?? 0})`, icon: Package },
            { id: 'marketing' as const, label: 'Banners, Coupons & Settings', icon: Settings },
            { id: 'customers' as const, label: 'Customers, Security & Logs', icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-left font-medium cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="px-3 pt-3 pb-1.5 text-[10px] uppercase tracking-widest text-stone-400 font-semibold border-t border-stone-200 dark:border-stone-800 mt-2">
            CMS &amp; Communications
          </div>
          {[
            { id: 'support_chat' as const, label: `Live Support Chat (${snapshot?.supportChats?.length ?? 0})`, icon: Headphones },
            { id: 'about' as const, label: 'About Us Management', icon: FileText },
            {
              id: 'enquiries' as const,
              label: `Contact & Enquiries (${snapshot?.kpis.newEnquiriesCount ?? 0})`,
              icon: MessageSquare,
            },
            { id: 'footer' as const, label: 'Footer Management', icon: PanelBottom },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-left font-medium cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {!snapshot ? (
            <div className="py-12 text-center text-xs text-stone-500">Loading operations snapshot...</div>
          ) : (
            <>
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Verified Revenue', val: formatINR(snapshot.kpis.totalRevenuePaise), sub: `${snapshot.kpis.totalOrders} total orders` },
                  { label: 'Pending UPI Checks', val: String(snapshot.kpis.pendingVerificationsCount), sub: `${snapshot.kpis.pendingOrdersCount} active orders` },
                  { label: 'Completed / Cancelled', val: `${snapshot.kpis.completedOrdersCount} / ${snapshot.kpis.cancelledOrdersCount}`, sub: `${snapshot.kpis.totalCustomers} registered customers` },
                  { label: 'Low Stock / Abandoned', val: `${snapshot.kpis.lowStockCount} / ${snapshot.kpis.abandonedCartsCount}`, sub: 'Variants ≤ threshold' },
                ].map((k) => (
                  <div key={k.label} className="p-4 glass-panel rounded-2xl">
                    <div className="text-[11px] uppercase tracking-wider text-stone-500">{k.label}</div>
                    <div className="text-2xl font-semibold font-mono-tabular mt-1">{k.val}</div>
                    <div className="text-xs text-stone-500 mt-1">{k.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* 7-Day Revenue Chart */}
                <div className="lg:col-span-7 p-5 glass-panel rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-semibold">7-Day Verified Revenue</h2>
                    <span className="text-xs font-mono-tabular text-stone-500">INR</span>
                  </div>
                  <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                    {snapshot.dailySeries.map((d) => {
                      const heightPct = Math.max(8, Math.round((d.revenuePaise / maxDailyRev) * 100));
                      return (
                        <div key={d.label} className="flex flex-col items-center gap-2 h-full justify-end">
                          <div className="text-[10px] font-mono-tabular text-stone-500">
                            {d.revenuePaise > 0 ? formatINR(d.revenuePaise) : '₹0'}
                          </div>
                          <div
                            className="w-full max-w-[36px] bg-stone-900 dark:bg-stone-100 rounded-t transition-all"
                            style={{ height: `${heightPct}%` }}
                          />
                          <div className="text-[11px] text-stone-500">{d.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Operational Alerts & Abandoned Carts */}
                <div className="lg:col-span-5 p-5 glass-panel rounded-2xl space-y-4 text-xs">
                  <h2 className="font-display text-2xl font-semibold">Operational Alerts</h2>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {snapshot.notifications.map((n) => (
                      <div key={n.id} className="p-2.5 glass-subtle rounded border border-stone-200 dark:border-stone-800">
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-stone-500">{n.message}</div>
                      </div>
                    ))}
                  </div>
                  {snapshot.abandonedCarts.length > 0 && (
                    <div className="pt-3 border-t border-stone-200 dark:border-stone-800">
                      <div className="font-semibold mb-1.5">Recent Abandoned Carts</div>
                      {snapshot.abandonedCarts.slice(0, 3).map((ac) => (
                        <div key={ac.id} className="flex justify-between py-1 text-stone-500">
                          <span>{ac.userEmail || ac.sessionKey}</span>
                          <span className="font-mono-tabular">{formatINR(ac.subtotalPaise)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-8">
              {/* UPI Verification Queue */}
              <div className="p-5 glass-panel rounded-2xl space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold">UPI Payment Verification Queue</h2>
                  <p className="text-xs text-stone-500">
                    Payments remain pending until reconciled against State Bank of India records ({sUpi}). Screenshots alone never confirm an order.
                  </p>
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                        <th className="py-2">Order</th>
                        <th className="py-2">UTR / Reference</th>
                        <th className="py-2">Amount</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Proof</th>
                        <th className="py-2 text-right">Verification Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.payments.map((pay) => (
                        <tr key={pay.id} className="border-b border-stone-100 dark:border-stone-800/70">
                          <td className="py-3 font-mono-tabular font-semibold">{pay.orderNumber}</td>
                          <td className="py-3 font-mono-tabular">{pay.utrReference || 'Awaiting Customer UTR'}</td>
                          <td className="py-3 font-mono-tabular">{formatINR(pay.amountPaise)}</td>
                          <td className="py-3 uppercase font-semibold">{pay.status}</td>
                          <td className="py-3">
                            {pay.screenshotDataUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewScreenshot({ orderNumber: pay.orderNumber, src: pay.screenshotDataUrl! })
                                }
                                className="inline-flex items-center gap-1 underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> View Screenshot
                              </button>
                            ) : (
                              <span className="text-stone-400">None</span>
                            )}
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await adminFetch(`/api/admin/payments/${pay.id}/verify`, {
                                  method: 'POST',
                                  body: JSON.stringify({
                                    decision: 'verified',
                                    note: 'Matched SBI merchant credit',
                                  }),
                                });
                                if (r) {
                                  onNotify(`Order ${pay.orderNumber} verified.`);
                                  void loadSnapshot();
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Verify
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await adminFetch(`/api/admin/payments/${pay.id}/verify`, {
                                  method: 'POST',
                                  body: JSON.stringify({
                                    decision: 'failed',
                                    note: 'UTR not received in merchant account',
                                  }),
                                });
                                if (r) {
                                  onNotify(`Order ${pay.orderNumber} marked failed.`);
                                  void loadSnapshot();
                                  onStoreCatalogChanged();
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" /> Reject
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await adminFetch(`/api/admin/payments/${pay.id}/verify`, {
                                  method: 'POST',
                                  body: JSON.stringify({
                                    decision: 'refunded',
                                    note: 'Refund initiated via UPI',
                                  }),
                                });
                                if (r) {
                                  onNotify(`Order ${pay.orderNumber} marked refunded.`);
                                  void loadSnapshot();
                                }
                              }}
                              className="px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                            >
                              Refund
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Orders Fulfillment Table */}
              <div className="p-5 glass-panel rounded-2xl space-y-4">
                <h2 className="font-display text-2xl font-semibold">Orders &amp; Dispatch Management</h2>
                <div className="space-y-3 text-xs">
                  {snapshot.orders.map((ord) => {
                    const awb = awbInputs[ord.id] || {
                      carrier: ord.carrier || 'BlueDart Express',
                      trackingNumber: ord.trackingNumber || '',
                    };
                    return (
                      <div
                        key={ord.id}
                        className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-mono-tabular font-semibold text-sm">
                            {ord.orderNumber} · {formatINR(ord.totalPaise)}
                          </div>
                          <div className="text-stone-500">
                            {ord.customerName} ({ord.customerEmail}) · {formatDateTime(ord.createdAt)}
                          </div>
                          <div className="mt-1">
                            Order: <strong className="uppercase">{ord.status}</strong> · Payment:{' '}
                            <strong className="uppercase">{ord.paymentStatus}</strong>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            value={awb.carrier}
                            onChange={(e) =>
                              setAwbInputs((prev) => ({ ...prev, [ord.id]: { ...awb, carrier: e.target.value } }))
                            }
                            placeholder="Courier"
                            className="px-2.5 py-1.5 w-32 glass-input rounded-lg"
                          />
                          <input
                            value={awb.trackingNumber}
                            onChange={(e) =>
                              setAwbInputs((prev) => ({
                                ...prev,
                                [ord.id]: { ...awb, trackingNumber: e.target.value },
                              }))
                            }
                            placeholder="AWB Tracking #"
                            className="px-2.5 py-1.5 w-36 font-mono-tabular glass-input rounded-lg"
                          />
                          {(['confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={async () => {
                                const r = await adminFetch(`/api/admin/orders/${ord.id}/status`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    status: st,
                                    carrier: awb.carrier,
                                    trackingNumber: awb.trackingNumber,
                                  }),
                                });
                                if (r) {
                                  onNotify(`${ord.orderNumber} -> ${st}`);
                                  void loadSnapshot();
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded border capitalize cursor-pointer ${
                                ord.status === st
                                  ? 'bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 border-stone-950'
                                  : 'border-stone-300 dark:border-stone-700'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'catalog' && (
            <div className="space-y-8">
              <div className="grid lg:grid-cols-12 gap-6">
                {/* Add Product */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await adminFetch('/api/admin/products', {
                      method: 'POST',
                        body: JSON.stringify({
                        name: pName,
                        sku: pSku,
                        categoryId: pCatId,
                        originalPricePaise: Math.round(Number(pOriginalRs) * 100),
                        sellingPricePaise: Math.round(Number(pSellingRs) * 100),
                        stockQuantity: Number(pStock),
                        size: pSize,
                        color: pColor,
                        fabric: pFabric,
                        visualMotif: pMotif,
                        images: pImageUrl.trim() ? [{ url: pImageUrl.trim(), altText: pName }] : [],
                      }),
                    });
                    if (r) {
                      setPName('');
                      setPSku('');
                      setPImageUrl('');
                      onNotify('New garment added to PostgreSQL catalog.');
                      void loadSnapshot();
                      onStoreCatalogChanged();
                    }
                  }}
                  className="lg:col-span-8 p-5 glass-panel rounded-2xl space-y-3 text-xs"
                >
                  <h2 className="font-display text-2xl font-semibold">Add Clothing Item</h2>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Garment Title"
                      className="sm:col-span-2 px-3 py-2 glass-input rounded-lg"
                    />
                    <input
                      value={pSku}
                      onChange={(e) => setPSku(e.target.value)}
                      placeholder="SKU (e.g. SL-MEN-010)"
                      className="px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <select
                      value={pCatId}
                      onChange={(e) => setPCatId(Number(e.target.value))}
                      className="px-3 py-2 glass-input rounded-lg"
                    >
                      {snapshot.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      required
                      value={pOriginalRs}
                      onChange={(e) => setPOriginalRs(e.target.value)}
                      placeholder="MRP (₹)"
                      className="px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                    <input
                      type="number"
                      required
                      value={pSellingRs}
                      onChange={(e) => setPSellingRs(e.target.value)}
                      placeholder="Selling Price (₹)"
                      className="px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                    <input
                      type="number"
                      required
                      value={pStock}
                      onChange={(e) => setPStock(e.target.value)}
                      placeholder="Initial Stock"
                      className="px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <input
                      value={pSize}
                      onChange={(e) => setPSize(e.target.value)}
                      placeholder="Primary Size"
                      className="px-3 py-2 glass-input rounded-lg"
                    />
                    <input
                      value={pColor}
                      onChange={(e) => setPColor(e.target.value)}
                      placeholder="Color"
                      className="px-3 py-2 glass-input rounded-lg"
                    />
                    <input
                      value={pFabric}
                      onChange={(e) => setPFabric(e.target.value)}
                      placeholder="Fabric"
                      className="px-3 py-2 glass-input rounded-lg"
                    />
                    <select
                      value={pMotif}
                      onChange={(e) => setPMotif(e.target.value)}
                      className="px-3 py-2 glass-input rounded-lg"
                    >
                      <option value="kurta">Kurta</option>
                      <option value="jacket">Bandhgala / Jacket</option>
                      <option value="shirt">Overshirt</option>
                      <option value="dress">Anarkali / Dress</option>
                      <option value="coord">Co-ord Set</option>
                      <option value="kids_set">Kids Festive</option>
                    </select>
                  </div>
                  <input
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    placeholder="Primary Product Image URL (optional https://...)"
                    className="w-full px-3 py-2 glass-input rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Garment
                  </button>
                </form>

                {/* Add Category */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await adminFetch('/api/admin/categories', {
                      method: 'POST',
                      body: JSON.stringify({ name: newCatName }),
                    });
                    if (r) {
                      setNewCatName('');
                      onNotify('Category added.');
                      void loadSnapshot();
                      onStoreCatalogChanged();
                    }
                  }}
                  className="lg:col-span-4 p-5 glass-panel rounded-2xl space-y-3 text-xs"
                >
                  <h2 className="font-display text-2xl font-semibold">Categories</h2>
                  <div className="space-y-1.5">
                    {snapshot.categories.map((c) => (
                      <div key={c.id} className="px-3 py-1.5 glass-subtle rounded flex justify-between">
                        <span>{c.name}</span>
                        <span className="font-mono-tabular text-stone-400">{c.slug}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <input
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category name"
                      className="flex-1 px-3 py-2 glass-input rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </div>

              {/* Inventory & Variant Stock Management */}
              <div className="p-5 glass-panel rounded-2xl space-y-4 text-xs">
                <h2 className="font-display text-2xl font-semibold">Products &amp; Variant Inventory</h2>
                <div className="space-y-4">
                  {snapshot.products.map((p) => (
                    <div key={p.id} className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-sm">
                            {p.name} <span className="font-mono-tabular text-xs text-stone-400">({p.sku})</span>
                          </div>
                          <div className="text-stone-500">
                            {p.categoryName} · MRP {formatINR(p.originalPricePaise)} · Selling{' '}
                            <strong>{formatINR(p.sellingPricePaise)}</strong> ({p.discountPercent}% OFF) · Status:{' '}
                            <strong className="uppercase">{p.status}</strong>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit Product
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextStatus = p.status === 'published' ? 'draft' : 'published';
                              const r = await adminFetch(`/api/admin/products/${p.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: nextStatus }),
                              });
                              if (r) {
                                onNotify(`${p.name} set to ${nextStatus}.`);
                                void loadSnapshot();
                                onStoreCatalogChanged();
                              }
                            }}
                            className="px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                          >
                            {p.status === 'published' ? 'Set Draft' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await adminFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                              if (r) {
                                onNotify(`Archived ${p.name}.`);
                                void loadSnapshot();
                                onStoreCatalogChanged();
                              }
                            }}
                            className="px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                          >
                            Archive
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await adminFetch(`/api/admin/products/${p.id}?permanent=true`, { method: 'DELETE' });
                              if (r) {
                                onNotify(`Deleted ${p.name}.`);
                                void loadSnapshot();
                                onStoreCatalogChanged();
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-300 text-red-700 dark:text-red-400 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-2">
                        {p.variants.map((v) => (
                          <div
                            key={v.id}
                            className="px-3 py-2 glass-subtle rounded flex items-center justify-between"
                          >
                            <div>
                              <span className="font-medium">
                                {v.size} · {v.color}
                              </span>
                              <div className="font-mono-tabular text-[11px] text-stone-500">
                                Stock: {v.stockQuantity} · Sold: {v.soldQuantity}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  const r = await adminFetch(`/api/admin/variants/${v.id}/stock`, {
                                    method: 'POST',
                                    body: JSON.stringify({ delta: -1 }),
                                  });
                                  if (r) {
                                    void loadSnapshot();
                                    onStoreCatalogChanged();
                                  }
                                }}
                                className="px-2 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const r = await adminFetch(`/api/admin/variants/${v.id}/stock`, {
                                    method: 'POST',
                                    body: JSON.stringify({ delta: 5 }),
                                  });
                                  if (r) {
                                    void loadSnapshot();
                                    onStoreCatalogChanged();
                                  }
                                }}
                                className="px-2 py-1 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded cursor-pointer"
                              >
                                +5
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'marketing' && (
            <div className="space-y-6">
              {/* Storefront Promotional Banners Manager */}
              <div className="p-5 glass-panel rounded-2xl space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold">Homepage Promotional Banners</h2>
                    <p className="text-stone-500">Add, edit, activate, or remove storefront editorial banners.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setBannersDraft((prev) => [
                          ...prev,
                          {
                            id: `bnr_${Date.now()}`,
                            kicker: 'Seasonal Drop',
                            title: 'Monochrome Atelier Edit',
                            subtitle: 'Hand-loomed natural linen and pure silk garments crafted in limited runs.',
                            ctaLabel: 'Explore Drop',
                            targetPage: 'new-arrivals',
                            imageUrl: '',
                            active: true,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 glass-subtle rounded-lg font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Banner
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await adminFetch('/api/admin/site-content', {
                          method: 'PUT',
                          body: JSON.stringify({ bannersContent: bannersDraft }),
                        });
                        if (r) {
                          onNotify('Storefront banners published.');
                          void loadSnapshot();
                          onStoreCatalogChanged();
                        }
                      }}
                      className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                    >
                      Publish Banners
                    </button>
                  </div>
                </div>

                {bannersDraft.length === 0 ? (
                  <p className="text-stone-500">No promotional banners configured yet. Click Add Banner to create one.</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {bannersDraft.map((b, idx) => (
                      <div key={b.id} className="p-4 glass-subtle rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={b.active}
                              onChange={(e) =>
                                setBannersDraft((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, active: e.target.checked } : row))
                                )
                              }
                            />
                            Active on Home Page
                          </label>
                          <button
                            type="button"
                            onClick={() => setBannersDraft((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={b.kicker}
                            onChange={(e) =>
                              setBannersDraft((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, kicker: e.target.value } : row))
                              )
                            }
                            placeholder="Kicker"
                            className="px-2.5 py-1.5 glass-input rounded"
                          />
                          <input
                            value={b.ctaLabel}
                            onChange={(e) =>
                              setBannersDraft((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, ctaLabel: e.target.value } : row))
                              )
                            }
                            placeholder="Button Label"
                            className="px-2.5 py-1.5 glass-input rounded"
                          />
                        </div>
                        <input
                          value={b.title}
                          onChange={(e) =>
                            setBannersDraft((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row))
                            )
                          }
                          placeholder="Banner Headline"
                          className="w-full px-2.5 py-1.5 glass-input rounded"
                        />
                        <input
                          value={b.subtitle}
                          onChange={(e) =>
                            setBannersDraft((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, subtitle: e.target.value } : row))
                            )
                          }
                          placeholder="Subtitle"
                          className="w-full px-2.5 py-1.5 glass-input rounded"
                        />
                        <input
                          value={b.imageUrl}
                          onChange={(e) =>
                            setBannersDraft((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, imageUrl: e.target.value } : row))
                            )
                          }
                          placeholder="Banner Image URL (optional https://...)"
                          className="w-full px-2.5 py-1.5 glass-input rounded"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid lg:grid-cols-12 gap-6 text-xs">
                {/* UPI, Delivery & Homepage Banner Settings */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await adminFetch('/api/admin/settings', {
                      method: 'PATCH',
                      body: JSON.stringify({
                        upiId: sUpi,
                        merchantName: sMerchant,
                        whatsappNumber: sWa,
                        freeShippingThresholdPaise: Math.round(Number(sFreeThresholdRs) * 100),
                        shippingChargePaise: Math.round(Number(sShippingRs) * 100),
                        heroTitle: sHeroTitle,
                        heroSubtitle: sHeroSubtitle,
                        announcementText: sAnnouncement,
                      }),
                    });
                    if (r) {
                      onNotify('Store UPI, delivery & banner settings saved.');
                      onStoreCatalogChanged();
                    }
                  }}
                  className="lg:col-span-6 p-5 glass-panel rounded-2xl space-y-3"
                >
                  <h2 className="font-display text-2xl font-semibold">UPI, Delivery &amp; Hero Settings</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-stone-500">Primary UPI ID</span>
                      <input
                        value={sUpi}
                        onChange={(e) => setSUpi(e.target.value)}
                        className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-stone-500">Merchant Name</span>
                      <input
                        value={sMerchant}
                        onChange={(e) => setSMerchant(e.target.value)}
                        className="w-full px-3 py-2 glass-input rounded-lg"
                      />
                    </label>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <label className="space-y-1">
                      <span className="text-stone-500">WhatsApp #</span>
                      <input
                        value={sWa}
                        onChange={(e) => setSWa(e.target.value)}
                        className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-stone-500">Free Ship Threshold (₹)</span>
                      <input
                        type="number"
                        value={sFreeThresholdRs}
                        onChange={(e) => setSFreeThresholdRs(e.target.value)}
                        className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-stone-500">Delivery Charge (₹)</span>
                      <input
                        type="number"
                        value={sShippingRs}
                        onChange={(e) => setSShippingRs(e.target.value)}
                        className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                      />
                    </label>
                  </div>
                  <label className="space-y-1 block">
                    <span className="text-stone-500">Homepage Hero Headline</span>
                    <input
                      value={sHeroTitle}
                      onChange={(e) => setSHeroTitle(e.target.value)}
                      className="w-full px-3 py-2 glass-input rounded-lg"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-stone-500">Homepage Hero Subtitle</span>
                    <input
                      value={sHeroSubtitle}
                      onChange={(e) => setSHeroSubtitle(e.target.value)}
                      className="w-full px-3 py-2 glass-input rounded-lg"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-stone-500">Top Announcement Bar</span>
                    <input
                      value={sAnnouncement}
                      onChange={(e) => setSAnnouncement(e.target.value)}
                      className="w-full px-3 py-2 glass-input rounded-lg"
                    />
                  </label>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                  >
                    Save Settings
                  </button>
                </form>

                {/* Coupons, Returns, Reviews & Support */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="p-5 glass-panel rounded-2xl space-y-3">
                    <h2 className="font-display text-2xl font-semibold">Coupons</h2>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const r = await adminFetch('/api/admin/coupons', {
                          method: 'POST',
                          body: JSON.stringify({
                            code: cCode,
                            discountType: cType,
                            discountValue: cType === 'fixed' ? Math.round(Number(cVal) * 100) : Number(cVal),
                            minOrderPaise: 100000,
                          }),
                        });
                        if (r) {
                          setCCode('');
                          onNotify('Coupon created.');
                          void loadSnapshot();
                          onStoreCatalogChanged();
                        }
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        required
                        value={cCode}
                        onChange={(e) => setCCode(e.target.value.toUpperCase())}
                        placeholder="CODE"
                        className="w-28 px-2.5 py-1.5 font-mono-tabular glass-input rounded-lg"
                      />
                      <select
                        value={cType}
                        onChange={(e) => setCType(e.target.value as 'percentage' | 'fixed')}
                        className="px-2.5 py-1.5 glass-input rounded-lg"
                      >
                        <option value="percentage">% Off</option>
                        <option value="fixed">Flat ₹ Off</option>
                      </select>
                      <input
                        type="number"
                        required
                        value={cVal}
                        onChange={(e) => setCVal(e.target.value)}
                        className="w-20 px-2.5 py-1.5 font-mono-tabular glass-input rounded-lg"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                      >
                        Create
                      </button>
                    </form>
                    <div className="space-y-1.5">
                      {snapshot.coupons.map((c) => (
                        <div key={c.id} className="flex items-center justify-between p-2 glass-subtle rounded">
                          <span>
                            <strong className="font-mono-tabular">{c.code}</strong> · {c.description} ({c.usedCount} uses)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/coupons/${c.id}/toggle`, { method: 'PATCH' });
                              void loadSnapshot();
                              onStoreCatalogChanged();
                            }}
                            className="underline cursor-pointer"
                          >
                            {c.active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Returns & Support Tickets */}
                  <div className="p-5 glass-panel rounded-2xl space-y-3">
                    <h2 className="font-display text-2xl font-semibold">Returns &amp; Support Tickets</h2>
                    {snapshot.returns.length === 0 ? (
                      <p className="text-stone-500">No return requests yet.</p>
                    ) : (
                      snapshot.returns.map((ret) => (
                        <div key={ret.id} className="p-2.5 glass-subtle rounded flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-tabular font-semibold">{ret.orderNumber}</span> · {ret.reason} ({ret.status})
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await adminFetch(`/api/admin/returns/${ret.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'approved' }),
                                });
                                void loadSnapshot();
                              }}
                              className="px-2 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminFetch(`/api/admin/returns/${ret.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'refunded' }),
                                });
                                void loadSnapshot();
                              }}
                              className="px-2 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                            >
                              Refunded
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                      {snapshot.supportTickets.map((t) => (
                        <div key={t.id} className="p-2.5 glass-subtle rounded flex items-center justify-between gap-2">
                          <div>
                            <strong className="font-mono-tabular">{t.ticketNumber}</strong> · {t.subject} ({t.status})
                          </div>
                          {t.status !== 'resolved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminFetch(`/api/admin/support/${t.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'resolved' }),
                                });
                                void loadSnapshot();
                              }}
                              className="underline cursor-pointer"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Reviews Moderation */}
                  <div className="p-5 glass-panel rounded-2xl space-y-2">
                    <h2 className="font-display text-2xl font-semibold">Reviews Moderation</h2>
                    {snapshot.reviews.map((r) => (
                      <div key={r.id} className="p-2.5 glass-subtle rounded flex items-center justify-between gap-2">
                        <div>
                          <strong>{r.title}</strong> ({r.rating}★ by {r.userName})
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(`/api/admin/reviews/${r.id}/toggle`, { method: 'PATCH' });
                            void loadSnapshot();
                            onStoreCatalogChanged();
                          }}
                          className="underline cursor-pointer"
                        >
                          {r.approved ? 'Hide' : 'Approve'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="space-y-6 text-xs">
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 p-5 glass-panel rounded-2xl space-y-3">
                  <h2 className="font-display text-2xl font-semibold">Registered Customers</h2>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {snapshot.customers.map((c) => (
                      <div key={c.id} className="p-3 border border-stone-200 dark:border-stone-800 rounded flex justify-between">
                        <div>
                          <div className="font-semibold">{c.name}</div>
                          <div className="text-stone-500">
                            {c.email} · {c.phone || 'No phone'}
                          </div>
                        </div>
                        <span className="uppercase font-mono-tabular text-stone-500">{c.role}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 p-5 glass-panel rounded-2xl space-y-4">
                  <h2 className="font-display text-2xl font-semibold">Owner Security &amp; Providers</h2>
                  {snapshot.providers && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div className="p-3 glass-subtle rounded-lg">
                        <div className="text-stone-500">Real Email OTP</div>
                        <div className="font-semibold mt-0.5">
                          {snapshot.providers.emailConfigured ? `${snapshot.providers.emailProvider} Active` : 'Configure RESEND_API_KEY'}
                        </div>
                      </div>
                      <div className="p-3 glass-subtle rounded-lg">
                        <div className="text-stone-500">Real Mobile SMS OTP</div>
                        <div className="font-semibold mt-0.5">
                          {snapshot.providers.smsConfigured ? `${snapshot.providers.smsProvider} Active` : 'Configure Twilio / Fast2SMS'}
                        </div>
                      </div>
                      <div className="p-3 glass-subtle rounded-lg">
                        <div className="text-stone-500">Online Gateway (Razorpay)</div>
                        <div className="font-semibold mt-0.5">
                          {snapshot.providers.razorpayConfigured ? 'Live Razorpay Active' : 'Direct Verified UPI Only'}
                        </div>
                      </div>
                      <div className="p-3 glass-subtle rounded-lg">
                        <div className="text-stone-500">Designated Owner Account</div>
                        <div className="font-mono-tabular font-semibold mt-0.5 truncate">{snapshot.providers.ownerEmail}</div>
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const r = await adminFetch('/api/admin/security/change-password', {
                        method: 'POST',
                        body: JSON.stringify({ currentPassword: secCurrentPw, newPassword: secNewPw }),
                      });
                      if (r) {
                        setSecCurrentPw('');
                        setSecNewPw('');
                        onNotify('Owner portal password rotated.');
                        void loadSnapshot();
                      }
                    }}
                    className="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10"
                  >
                    <div className="font-semibold">Rotate Private Owner Password</div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        type="password"
                        required
                        value={secCurrentPw}
                        onChange={(e) => setSecCurrentPw(e.target.value)}
                        placeholder="Current Owner Password"
                        className="px-3 py-2 glass-input rounded-lg"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={secNewPw}
                        onChange={(e) => setSecNewPw(e.target.value)}
                        placeholder="New Password (min 8 chars)"
                        className="px-3 py-2 glass-input rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                    >
                      Update Owner Password
                    </button>
                  </form>
                </div>
              </div>

              <div className="p-5 glass-panel rounded-2xl space-y-3">
                <h2 className="font-display text-2xl font-semibold">Security &amp; Activity Logs</h2>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {snapshot.auditLogs.map((l) => (
                    <div key={l.id} className="p-2.5 glass-subtle rounded">
                      <div className="flex justify-between font-mono-tabular">
                        <strong>{l.action}</strong>
                        <span className="text-stone-400">{formatDateTime(l.createdAt)}</span>
                      </div>
                      <div className="text-stone-600 dark:text-stone-400 mt-0.5">{l.details}</div>
                      <div className="text-[11px] text-stone-400">Actor: {l.actorEmail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'support_chat' && (
            <AdminSupportChatPanel
              threads={snapshot.supportChats || []}
              onReply={async (threadId, message) => {
                const r = await adminFetch(`/api/admin/support-chats/${threadId}/reply`, {
                  method: 'POST',
                  body: JSON.stringify({ message }),
                });
                if (r) {
                  onNotify('Reply sent to customer chat.');
                  void loadSnapshot();
                }
              }}
              onUpdateStatus={async (threadId, status) => {
                const r = await adminFetch(`/api/admin/support-chats/${threadId}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ status }),
                });
                if (r) {
                  onNotify(`Chat marked ${status}.`);
                  void loadSnapshot();
                }
              }}
            />
          )}

          {tab === 'about' && (
            <AdminAboutPanel
              initialAbout={snapshot.aboutContent}
              onNotify={onNotify}
              onSaveAbout={async (aboutContent) => {
                const r = await adminFetch('/api/admin/site-content', {
                  method: 'PUT',
                  body: JSON.stringify({ aboutContent }),
                });
                if (r) {
                  onNotify('About Us content published.');
                  void loadSnapshot();
                  onStoreCatalogChanged();
                }
              }}
            />
          )}

          {tab === 'enquiries' && (
            <AdminEnquiriesPanel
              enquiries={snapshot.enquiries || []}
              initialContact={snapshot.contactContent}
              onUpdateEnquiry={async (id, payload: { status?: SLEnquiryStatus; replyMessage?: string }) => {
                const r = await adminFetch(`/api/admin/enquiries/${id}`, {
                  method: 'PATCH',
                  body: JSON.stringify(payload),
                });
                if (r) {
                  onNotify(payload.replyMessage ? 'Reply logged & marked Replied.' : 'Enquiry status updated.');
                  void loadSnapshot();
                }
              }}
              onDeleteEnquiry={async (id) => {
                const r = await adminFetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' });
                if (r) {
                  onNotify('Spam enquiry deleted.');
                  void loadSnapshot();
                }
              }}
              onExportCsv={async () => {
                if (!adminToken) return;
                const res = await fetch('/api/admin/export/enquiries.csv', {
                  headers: { Authorization: `Bearer ${adminToken}` },
                });
                if (!res.ok) {
                  onNotify('Enquiries CSV export failed.', 'error');
                  return;
                }
                const text = await res.text();
                const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'sl-enterprises-enquiries.csv';
                a.click();
                URL.revokeObjectURL(url);
                onNotify('Exported enquiries CSV.');
              }}
              onSaveContact={async (contactContent) => {
                const r = await adminFetch('/api/admin/site-content', {
                  method: 'PUT',
                  body: JSON.stringify({ contactContent }),
                });
                if (r) {
                  onNotify('Contact Us information updated.');
                  void loadSnapshot();
                  onStoreCatalogChanged();
                }
              }}
            />
          )}

          {tab === 'footer' && (
            <AdminFooterPanel
              initialFooter={snapshot.footerContent}
              onNotify={onNotify}
              onSaveFooter={async (footerContent) => {
                const r = await adminFetch('/api/admin/site-content', {
                  method: 'PUT',
                  body: JSON.stringify({ footerContent }),
                });
                if (r) {
                  onNotify('Footer & Shipping Policy updated.');
                  void loadSnapshot();
                  onStoreCatalogChanged();
                }
              }}
            />
          )}
        </>
      )}
        </div>
      </div>

      {editingProduct && snapshot && (
        <AdminProductEditorModal
          product={editingProduct}
          categories={snapshot.categories}
          onClose={() => setEditingProduct(null)}
          onNotify={onNotify}
          onSave={async (productId, payload) => {
            const r = await adminFetch(`/api/admin/products/${productId}`, {
              method: 'PUT',
              body: JSON.stringify(payload),
            });
            if (r) {
              onNotify('Product updated & synchronized with storefront.');
              await loadSnapshot();
              onStoreCatalogChanged();
            }
          }}
          onAddVariant={async (productId, variant) => {
            const r = await adminFetch(`/api/admin/products/${productId}/variants`, {
              method: 'POST',
              body: JSON.stringify(variant),
            });
            if (r) {
              onNotify('Variant added.');
              await loadSnapshot();
              onStoreCatalogChanged();
            }
          }}
          onDeleteVariant={async (variantId) => {
            if (variantId < 0) return;
            const r = await adminFetch(`/api/admin/variants/${variantId}`, { method: 'DELETE' });
            if (r) {
              onNotify('Variant removed.');
              await loadSnapshot();
              onStoreCatalogChanged();
            }
          }}
        />
      )}

      {/* Payment Screenshot Lightbox */}
      {previewScreenshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="glass-modal p-5 rounded-2xl max-w-lg w-full space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-sm font-semibold">
                Payment Screenshot · {previewScreenshot.orderNumber}
              </span>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewScreenshot.src}
              alt="Customer UPI payment screenshot"
              className="w-full max-h-[70vh] object-contain rounded border border-stone-200 dark:border-stone-800"
            />
          </div>
        </div>
      )}
    </div>
  );
}
