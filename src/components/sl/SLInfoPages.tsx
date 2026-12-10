import { CheckCircle2, MessageCircle, PackageCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { SLFooterContent, SLOrder, SLPage, SLStoreSettings } from '../../types/slStore';
import { formatDateTime, formatINR } from '../../utils/format';

interface SLInfoPagesProps {
  page: Extract<SLPage, 'track' | 'privacy' | 'terms' | 'returns' | 'shipping'>;
  settings: SLStoreSettings | null;
  footer: SLFooterContent;
  authToken: string | null;
  onOpenInvoice: (order: SLOrder) => void;
}

export function SLInfoPages({
  page,
  settings,
  footer,
  authToken,
  onOpenInvoice,
}: SLInfoPagesProps) {
  const [orderNumber, setOrderNumber] = useState('SL-2026-1001');
  const [trackEmail, setTrackEmail] = useState('zoya.khan@example.com');
  const [trackedOrder, setTrackedOrder] = useState<SLOrder | null>(null);
  const [trackError, setTrackError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackingLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&email=${encodeURIComponent(trackEmail.trim())}`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackedOrder(null);
        setTrackError(data.error || 'Order not found.');
        return;
      }
      setTrackedOrder(data.order);
    } finally {
      setTrackingLoading(false);
    }
  };

  const waNumber = (settings?.whatsappNumber || '+919820144510').replace(/[^0-9]/g, '');

  if (page === 'track') {
    let timeline: { status: string; note: string; timestamp: string }[] = [];
    if (trackedOrder?.timelineJson) {
      try {
        timeline = JSON.parse(trackedOrder.timelineJson);
      } catch {
        timeline = [];
      }
    }

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Order Dispatch &amp; UPI Status</div>
          <h1 className="font-display text-4xl font-semibold mt-1">Track Your Order</h1>
          <p className="text-sm text-stone-500 mt-1">
            Enter your SL Enterprises order number and checkout email to verify UTR settlement, shipment AWB, and GST invoice.
          </p>
        </div>

        <form
          onSubmit={handleTrackOrder}
          className="p-5 glass-panel rounded-2xl grid sm:grid-cols-12 gap-3 text-xs"
        >
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order # (e.g. SL-2026-1001)"
            className="sm:col-span-4 px-3 py-2.5 text-sm font-mono-tabular glass-input rounded-xl"
          />
          <input
            type="email"
            required
            value={trackEmail}
            onChange={(e) => setTrackEmail(e.target.value)}
            placeholder="Checkout Email Address"
            className="sm:col-span-5 px-3 py-2.5 text-sm glass-input rounded-xl"
          />
          <button
            type="submit"
            disabled={trackingLoading}
            className="sm:col-span-3 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-sm font-medium rounded-xl cursor-pointer shadow-sm"
          >
            <Search className="w-4 h-4" />
            {trackingLoading ? 'Checking...' : 'Track'}
          </button>
        </form>

        {trackError && (
          <div className="p-4 text-xs bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 rounded-xl">
            {trackError}
          </div>
        )}

        {trackedOrder && (
          <div className="p-6 glass-panel rounded-2xl space-y-6 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
              <div>
                <div className="font-mono-tabular text-lg font-semibold">{trackedOrder.orderNumber}</div>
                <div className="text-stone-500 mt-0.5">
                  Order Status: <strong className="uppercase">{trackedOrder.status}</strong> · Payment:{' '}
                  <strong className="uppercase">{trackedOrder.paymentStatus}</strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInvoice(trackedOrder)}
                  className="px-4 py-2 glass-subtle rounded-xl font-medium cursor-pointer"
                >
                  Download GST Invoice
                </button>
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hello SL Enterprises, checking update on order ${trackedOrder.orderNumber}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Support
                </a>
              </div>
            </div>

            {trackedOrder.trackingNumber && (
              <div className="p-3 glass-subtle rounded-xl flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium">
                  <PackageCheck className="w-4 h-4" /> Carrier: {trackedOrder.carrier || 'BlueDart Express'}
                </span>
                <span className="font-mono-tabular">AWB: {trackedOrder.trackingNumber}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="font-semibold text-sm">Fulfillment Timeline</div>
              {timeline.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-stone-900 dark:text-stone-100 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold">{step.status}</div>
                    <div className="text-stone-500">{step.note}</div>
                    <div className="text-[11px] font-mono-tabular text-stone-400">{formatDateTime(step.timestamp)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-black/10 dark:border-white/10 flex justify-between font-semibold text-sm">
              <span>Order Total ({trackedOrder.items?.length || 0} item(s))</span>
              <span className="font-mono-tabular">{formatINR(trackedOrder.totalPaise)}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (page === 'shipping') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 space-y-6">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Logistics &amp; Delivery</div>
            <h1 className="font-display text-4xl font-semibold mt-1">
              {footer.shippingPolicyHeading || 'Shipping & Dispatch Policy'}
            </h1>
          </div>
          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed whitespace-pre-line">
            {footer.shippingPolicyBody}
          </p>
        </div>
      </div>
    );
  }

  const policyContent =
    page === 'privacy'
      ? {
          kicker: 'Data Protection & Security',
          title: 'Privacy Policy',
          sections: [
            {
              h: '1. Information Collected',
              p: 'SL Enterprises collects customer name, email, shipping address, phone number, and UPI UTR references solely to process orders, generate GST invoices, and provide shipment tracking.',
            },
            {
              h: '2. Credential & OTP Security',
              p: 'Passwords and verification OTP codes are stored strictly as cryptographic hashes (scrypt). Private payment credentials are never exposed on the client.',
            },
            {
              h: '3. Data Retention & Contact',
              p: `Order and invoice records are retained per Indian GST compliance standards. Contact ${settings?.supportEmail || 'care@slenterprises.in'} for account deletion requests.`,
            },
          ],
        }
      : page === 'terms'
        ? {
            kicker: 'Legal Governance',
            title: 'Terms & Conditions',
            sections: [
              {
                h: '1. Pricing & GST',
                p: 'All garment prices on SL Enterprises are listed in Indian Rupees (INR) inclusive of applicable GST.',
              },
              {
                h: '2. UPI Payment Verification Policy',
                p: `Submitting a UPI UTR or payment screenshot initiates a manual bank verification hold against merchant UPI ID ${settings?.upiId || 'bulkundeatharv@oksbi'}. Orders are confirmed only after actual credit verification in merchant bank records.`,
              },
              {
                h: '3. Stock Allocation',
                p: 'Inventory is reserved upon checkout initiation. If a payment reference fails verification or times out, reserved stock is automatically returned to the storefront.',
              },
            ],
          }
        : {
            kicker: 'Exchanges & Refunds',
            title: 'Return & Refund Policy',
            sections: [
              {
                h: '1. 14-Day Exchange & Return Window',
                p: 'Unworn, unwashed garments with original Shauq Libaas / SL Enterprises tags intact are eligible for size exchange or return within 14 days of delivery.',
              },
              {
                h: '2. Refund Settlement',
                p: 'Approved returns are refunded directly to the original UPI source within 3–5 business days after quality inspection.',
              },
              {
                h: '3. Initiating a Return',
                p: 'Sign in to your SL Enterprises account, open your delivered order, and click Request Return—or contact our concierge with your order number.',
              },
            ],
          };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="glass-panel rounded-3xl p-8 sm:p-10 space-y-8">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-stone-500">{policyContent.kicker}</div>
          <h1 className="font-display text-4xl font-semibold mt-1">{policyContent.title}</h1>
        </div>
        <div className="space-y-6">
          {policyContent.sections.map((s) => (
            <section key={s.h} className="space-y-1.5 border-b border-black/10 dark:border-white/10 pb-5 last:border-b-0 last:pb-0">
              <h2 className="font-display text-2xl font-semibold">{s.h}</h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">{s.p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
