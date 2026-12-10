import { CheckCircle2, Copy, ExternalLink, Lock, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { SLCartItem, SLOrder, SLUser } from '../../types/slStore';
import { formatINR } from '../../utils/format';

interface SLCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  cart: SLCartItem[];
  couponCode?: string;
  user: SLUser | null;
  authToken: string | null;
  onOrderCreated: () => void;
  onOpenInvoice: (order: SLOrder) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface UpiPayload {
  upiId: string;
  merchantName: string;
  upiUri: string;
  qrDataUrl: string;
  verifiedMerchantQrImage: string;
  amountPaise: number;
}

export function SLCheckoutModal({
  open,
  onClose,
  cart,
  couponCode,
  user,
  authToken,
  onOrderCreated,
  onOpenInvoice,
  onNotify,
}: SLCheckoutModalProps) {
  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];
  const [step, setStep] = useState<'shipping' | 'upi' | 'submitted'>('shipping');

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(defaultAddr?.line1 || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');

  const [order, setOrder] = useState<SLOrder | null>(null);
  const [upi, setUpi] = useState<UpiPayload | null>(null);
  const [utrReference, setUtrReference] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: cart,
          couponCode,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: { fullName: customerName, phone: customerPhone, line1, city, state: stateName, postalCode },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not initiate checkout.');
        return;
      }
      setOrder(data.order);
      setUpi(data.upi);
      setStep('upi');
      onOrderCreated();
    } finally {
      setSubmitting(false);
    }
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_800_000) {
      onNotify('Screenshot must be under 1.8 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setScreenshotDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments/submit-upi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          utrReference,
          screenshotDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not record UTR reference.');
        return;
      }
      setOrder((prev) => (prev ? { ...prev, ...data.order } : data.order));
      setStep('submitted');
      onNotify('Payment reference submitted for verification.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyUpi = () => {
    if (!upi) return;
    void navigator.clipboard.writeText(upi.upiId);
    onNotify(`Copied UPI ID: ${upi.upiId}`);
  };

  const handlePayRazorpay = async () => {
    if (!order) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: order.orderNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Online gateway unavailable; please use Verified UPI QR.');
        return;
      }

      const loadScript = () =>
        new Promise<boolean>((resolve) => {
          if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
            resolve(true);
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });

      const ok = await loadScript();
      if (!ok) {
        setErrorMsg('Unable to load Razorpay Checkout script. Use UPI QR below.');
        return;
      }

      const RazorpayCtor = (window as unknown as {
        Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
      }).Razorpay;

      const rzp = new RazorpayCtor({
        key: data.razorpayOrder.keyId,
        amount: data.razorpayOrder.amount,
        currency: 'INR',
        name: 'SL ENTERPRISES',
        description: `Order ${order.orderNumber}`,
        order_id: data.razorpayOrder.id,
        prefill: { name: customerName, email: customerEmail, contact: customerPhone },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/payments/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderNumber: order.orderNumber, ...response }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setErrorMsg(verifyData.error || 'Payment verification failed.');
            return;
          }
          setOrder((prev) => (prev ? { ...prev, ...verifyData.order } : verifyData.order));
          setUtrReference(response.razorpay_payment_id);
          setStep('submitted');
          onNotify('Online payment cryptographically verified.');
        },
      });
      rzp.open();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl glass-modal text-stone-900 dark:text-stone-100 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold">SL Enterprises Checkout</h2>
            <p className="text-xs text-stone-500">
              {step === 'shipping'
                ? 'Step 1 of 2 · Delivery Address'
                : step === 'upi'
                  ? 'Step 2 of 2 · UPI QR / Online Payment'
                  : 'Payment Recorded'}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 rounded-xl">
              {errorMsg}
            </div>
          )}

          {step === 'shipping' && (
            <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3 py-2 text-sm glass-input rounded-xl"
                />
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email Address"
                  className="px-3 py-2 text-sm glass-input rounded-xl"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile Number (+91)"
                  className="px-3 py-2 text-sm glass-input rounded-xl"
                />
                <input
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="PIN Code"
                  className="px-3 py-2 text-sm font-mono-tabular glass-input rounded-xl"
                />
              </div>
              <input
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="House / Flat / Street Address"
                className="w-full px-3 py-2 text-sm glass-input rounded-xl"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="px-3 py-2 text-sm glass-input rounded-xl"
                />
                <input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="px-3 py-2 text-sm glass-input rounded-xl"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-stone-500 inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Server-verified INR calculation
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-medium bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl cursor-pointer shadow-sm"
                >
                  {submitting ? 'Preparing Checkout...' : 'Continue to Payment'}
                </button>
              </div>
            </form>
          )}

          {step === 'upi' && order && upi && (
            <div className="space-y-6">
              <div className="p-4 glass-subtle rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-stone-500">Order {order.orderNumber}</div>
                  <div className="text-xs font-mono-tabular mt-0.5">Merchant: {upi.merchantName}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-stone-500">Exact Payable Amount</div>
                  <div className="text-xl font-semibold font-mono-tabular">{formatINR(upi.amountPaise)}</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 items-center">
                {/* Dynamic Amount Scannable QR */}
                <div className="p-4 border border-black/10 dark:border-white/10 rounded-xl text-center space-y-2 bg-white text-stone-950">
                  <img src={upi.qrDataUrl} alt="Dynamic Order UPI QR Code" className="w-44 h-44 mx-auto" />
                  <div className="text-[11px] font-medium">Dynamic Amount QR · {formatINR(upi.amountPaise)}</div>
                </div>

                {/* Official SBI Merchant QR */}
                <div className="p-4 border border-white/15 rounded-xl text-center space-y-2 bg-[#161618] text-white">
                  <img
                    src={upi.verifiedMerchantQrImage}
                    alt="SL Enterprises State Bank of India UPI QR"
                    className="w-44 h-44 mx-auto object-contain rounded"
                  />
                  <div className="text-[11px] text-stone-300">State Bank of India 2362 · Verified QR</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 glass-subtle rounded-xl text-xs">
                <div>
                  <div className="text-stone-500">Primary UPI ID</div>
                  <div className="font-mono-tabular font-semibold text-sm">{upi.upiId}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={copyUpi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 glass-subtle rounded-lg hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy UPI ID
                  </button>
                  <a
                    href={upi.upiUri}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-lg font-medium"
                  >
                    Pay via UPI App
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handlePayRazorpay}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 glass-subtle rounded-lg font-medium hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Pay Online (Razorpay)
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmitUtr} className="space-y-3 text-xs pt-2 border-t border-black/10 dark:border-white/10">
                <div className="font-semibold text-sm">Submit Payment Reference for Verification</div>
                <p className="text-stone-500">
                  Orders remain in <strong>Pending Verification</strong> until our team confirms the UTR against merchant bank records.
                </p>
                <input
                  required
                  value={utrReference}
                  onChange={(e) => setUtrReference(e.target.value)}
                  placeholder="Enter 12-digit UPI UTR / Transaction Reference ID"
                  className="w-full px-3 py-2 text-sm font-mono-tabular glass-input rounded-xl"
                />
                <label className="flex items-center justify-between gap-3 px-3 py-2.5 border border-dashed border-stone-400/60 dark:border-white/20 rounded-xl cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-stone-600 dark:text-stone-300">
                    <Upload className="w-4 h-4" />
                    {screenshotDataUrl ? 'Payment screenshot attached' : 'Upload payment screenshot (optional, max 1.8MB)'}
                  </span>
                  <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-sm font-medium rounded-xl cursor-pointer shadow-sm"
                >
                  {submitting ? 'Submitting UTR...' : 'Submit Payment Reference'}
                </button>
              </form>
            </div>
          )}

          {step === 'submitted' && order && (
            <div className="space-y-5 text-xs">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-stone-900 dark:text-stone-100 shrink-0" />
                <div>
                  <h3 className="font-display text-2xl font-semibold">Order {order.orderNumber} Recorded</h3>
                  <p className="text-stone-500 mt-1">
                    UTR <strong className="font-mono-tabular">{utrReference}</strong> submitted. Payment Status:{' '}
                    <strong>Pending Bank Verification</strong>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => onOpenInvoice(order)}
                  className="px-4 py-2 glass-subtle rounded-xl cursor-pointer"
                >
                  View Proforma / GST Invoice
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
