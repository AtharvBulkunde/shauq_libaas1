import { FileText, PackageCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { OrderRecord } from '../types/store';
import { formatDateTime, formatINR } from '../utils/format';

interface OrderTrackingViewProps {
  authToken: string | null;
  onOpenInvoice: (order: OrderRecord) => void;
}

export function OrderTrackingView({ authToken, onOpenInvoice }: OrderTrackingViewProps) {
  const [orderNumber, setOrderNumber] = useState('VSP-2026-1041');
  const [email, setEmail] = useState('aarav.kulkarni@example.com');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const params = new URLSearchParams({
        orderNumber: orderNumber.trim(),
        email: email.trim(),
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setErrorMsg(data.error || 'Could not locate order.');
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 border-b border-stone-200 dark:border-stone-800 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Order Tracking &amp; Invoices</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Inspect live dispatch milestones, airway bill references, and download your GST tax invoice.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg grid sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium mb-1">Order Number</label>
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="VSP-2026-1041"
            className="w-full px-3 py-2 text-sm font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium mb-1">Checkout Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? 'Searching' : 'Track'}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div className="p-4 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-lg">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <span className="font-mono-tabular text-lg font-semibold">{order.orderNumber}</span>
              </div>
              <div className="text-xs text-stone-500">
                Status: <strong className="capitalize text-stone-900 dark:text-stone-100">{order.status.replace('_', ' ')}</strong>
                {order.trackingNumber && ` · ${order.carrier} (${order.trackingNumber})`}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular font-semibold">{formatINR(order.totalPaise)}</span>
              <button
                onClick={() => onOpenInvoice(order)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Invoice
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Shipment Timeline
            </h3>
            <div className="space-y-3">
              {order.timeline.map((evt, idx) => (
                <div key={idx} className="flex items-start justify-between gap-4 text-xs pb-3 border-b border-stone-100 dark:border-stone-800/70 last:border-0">
                  <div>
                    <div className="font-semibold text-stone-900 dark:text-stone-100">{evt.status}</div>
                    <div className="text-stone-600 dark:text-stone-400 mt-0.5">{evt.note}</div>
                  </div>
                  <div className="font-mono-tabular text-stone-500 whitespace-nowrap">
                    {formatDateTime(evt.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
