import { LogOut, MapPin, Package, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CustomerProfile, OrderRecord, ProductItem } from '../types/store';
import { formatDateTime, formatINR } from '../utils/format';

interface CustomerPortalModalProps {
  open: boolean;
  onClose: () => void;
  customer: CustomerProfile | null;
  authToken: string | null;
  products: ProductItem[];
  onAuthSuccess: (token: string, user: CustomerProfile) => void;
  onLogout: () => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onSelectProduct: (product: ProductItem) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function CustomerPortalModal({
  open,
  onClose,
  customer,
  authToken,
  products,
  onAuthSuccess,
  onLogout,
  onOpenInvoice,
  onSelectProduct,
  onNotify,
}: CustomerPortalModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses'>('orders');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addrLabel, setAddrLabel] = useState('Residence');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (open && authToken) {
      fetch('/api/orders', { headers: { Authorization: `Bearer ${authToken}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.orders) setOrders(data.orders);
        })
        .catch(() => undefined);
    }
  }, [open, authToken]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' ? { email, password } : { name, email, phone, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      onNotify(`Signed in as ${data.user.name}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !customer) return;
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        fullName: customer.name,
        phone: customer.phone || '+91 98201 00000',
        line1: addrLine1,
        city: addrCity,
        state: addrState,
        postalCode: addrPin,
        isDefault: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onAuthSuccess(authToken, { ...customer, addresses: data.addresses });
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      onNotify('Address saved to your account.');
    } else {
      onNotify(data.error || 'Failed to save address.', 'error');
    }
  };

  const handleRequestReturn = async (orderNumber: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${orderNumber}/return`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ reason: 'Customer initiated return/exchange via account portal' }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? data.order : o)));
      onNotify(`Return request submitted for ${orderNumber}.`);
    } else {
      onNotify(data.error || 'Could not request return.', 'error');
    }
  };

  const wishlistItems = customer
    ? products.filter((p) => customer.wishlistProductIds.includes(p.id))
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white dark:bg-[#16181D] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">
            {customer ? `Collector Account · ${customer.name}` : 'Collector Sign In'}
          </h2>
          <div className="flex items-center gap-2">
            {customer && (
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button onClick={onClose} aria-label="Close account modal" className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {!customer ? (
            <div className="max-w-md mx-auto space-y-5">
              <div className="flex gap-1 p-1 bg-[#EFECE6] dark:bg-[#191C22] rounded-lg">
                <button
                  onClick={() => setMode('login')}
                  className={`flex-1 py-2 text-xs font-medium rounded-md cursor-pointer ${
                    mode === 'login' ? 'bg-white dark:bg-[#262932] shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => setMode('register')}
                  className={`flex-1 py-2 text-xs font-medium rounded-md cursor-pointer ${
                    mode === 'register' ? 'bg-white dark:bg-[#262932] shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-md">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium mb-1">Full Name</label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Phone</label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98201 00000"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-xs font-medium mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
                >
                  {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              {mode === 'login' && (
                <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 flex items-center justify-between">
                  <span>Seeded customer demo account:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('aarav.kulkarni@example.com');
                      setPassword('Atelier@2026');
                    }}
                    className="underline font-medium text-stone-900 dark:text-stone-100 cursor-pointer"
                  >
                    Fill Demo Collector
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex gap-1 p-1 bg-[#EFECE6] dark:bg-[#191C22] rounded-lg w-fit">
                {[
                  { id: 'orders' as const, label: `Orders (${orders.length})` },
                  { id: 'wishlist' as const, label: `Wishlist (${wishlistItems.length})` },
                  { id: 'addresses' as const, label: `Addresses (${customer.addresses.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      tab === t.id ? 'bg-white dark:bg-[#262932] shadow-xs' : 'text-stone-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {tab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <p className="text-xs text-stone-500">No orders placed yet.</p>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4 text-stone-500" />
                            <span className="font-mono-tabular font-semibold text-sm">{order.orderNumber}</span>
                            <span className="text-stone-400">·</span>
                            <span className="text-stone-500">{formatDateTime(order.createdAt)}</span>
                          </div>
                          <span className="font-mono-tabular font-semibold text-sm">
                            {formatINR(order.totalPaise)}
                          </span>
                        </div>
                        <div className="text-stone-600 dark:text-stone-400">
                          Status: <strong className="capitalize">{order.status.replace('_', ' ')}</strong> ·
                          Payment: <strong className="capitalize">{order.paymentStatus.replace('_', ' ')}</strong>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            onClick={() => onOpenInvoice(order)}
                            className="px-3 py-1.5 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          >
                            Tax Invoice
                          </button>
                          {order.status === 'delivered' && (
                            <button
                              onClick={() => handleRequestReturn(order.orderNumber)}
                              className="px-3 py-1.5 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              Request Return / Exchange
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'wishlist' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {wishlistItems.length === 0 ? (
                    <p className="text-xs text-stone-500">Your wishlist is empty.</p>
                  ) : (
                    wishlistItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          onClose();
                          onSelectProduct(item);
                        }}
                        className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg text-left hover:border-stone-400 cursor-pointer"
                      >
                        <div className="text-xs text-stone-500">{item.brand}</div>
                        <div className="font-medium text-sm mt-0.5">{item.name}</div>
                        <div className="font-mono-tabular text-xs mt-1">{formatINR(item.effectiveSellingPaise)}</div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {tab === 'addresses' && (
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    {customer.addresses.map((a) => (
                      <div key={a.id} className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg text-xs space-y-1">
                        <div className="font-semibold flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {a.label}
                        </div>
                        <div>{a.fullName}</div>
                        <div className="text-stone-500">{a.line1}</div>
                        <div className="text-stone-500">
                          {a.city}, {a.state} {a.postalCode}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddAddress} className="space-y-2.5 text-xs">
                    <div className="font-semibold text-sm">Add New Address</div>
                    <input
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (Home / Studio)"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                    />
                    <input
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      placeholder="Street Address"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        placeholder="City"
                        required
                        className="px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                      />
                      <input
                        value={addrState}
                        onChange={(e) => setAddrState(e.target.value)}
                        placeholder="State"
                        required
                        className="px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                      />
                    </div>
                    <input
                      value={addrPin}
                      onChange={(e) => setAddrPin(e.target.value)}
                      placeholder="PIN Code"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
