import { CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, Landmark, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { CartEntry, CustomerProfile, OrderRecord } from '../types/store';
import { formatDateTime, formatINR } from '../utils/format';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  couponCode?: string;
  customer: CustomerProfile | null;
  authToken: string | null;
  onOrderConfirmed: (order: OrderRecord) => void;
  onRefreshCatalog: () => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface GatewayData {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  mode: 'live' | 'sandbox';
  sandboxProof: { razorpayPaymentId: string; razorpaySignature: string } | null;
}

export function CheckoutModal({
  open,
  onClose,
  cart,
  couponCode,
  customer,
  authToken,
  onOrderConfirmed,
  onRefreshCatalog,
  onOpenInvoice,
  onNotify,
}: CheckoutModalProps) {
  const defaultAddr = customer?.addresses.find((a) => a.isDefault) || customer?.addresses[0];

  const [step, setStep] = useState<'shipping' | 'payment' | 'confirmed'>('shipping');
  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [line1, setLine1] = useState(defaultAddr?.line1 || '');
  const [line2, setLine2] = useState(defaultAddr?.line2 || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [gateway, setGateway] = useState<GatewayData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'wallet'>('upi');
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
          shippingAddress: {
            label: 'Delivery',
            fullName: customerName,
            phone: customerPhone,
            line1,
            line2,
            city,
            state: stateName,
            postalCode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to initiate checkout.');
        return;
      }
      setCreatedOrder(data.order);
      setGateway(data.gateway);
      setStep('payment');
      onRefreshCatalog();
    } catch {
      setErrorMsg('Network error during checkout reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!createdOrder || !gateway) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const proof = gateway.sandboxProof;
      if (!proof) {
        setErrorMsg(
          'Live Razorpay Checkout popup requires the browser Razorpay SDK with live keyId. Switch to Sandbox keys or complete via webhook.'
        );
        return;
      }

      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: createdOrder.id,
          razorpayOrderId: gateway.razorpayOrderId,
          razorpayPaymentId: proof.razorpayPaymentId,
          razorpaySignature: proof.razorpaySignature,
          method: paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Payment signature verification failed.');
        return;
      }
      setCreatedOrder(data.order);
      setStep('confirmed');
      onOrderConfirmed(data.order);
      onRefreshCatalog();
      onNotify(`Order ${data.order.orderNumber} confirmed.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateFailure = async () => {
    if (!createdOrder) return;
    setSubmitting(true);
    try {
      await fetch('/api/payments/fail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: createdOrder.id,
          reason: 'Customer cancelled Razorpay checkout window',
        }),
      });
      onRefreshCatalog();
      onNotify('Payment cancelled. Reserved inventory safely returned to stock.', 'error');
      setStep('shipping');
      setCreatedOrder(null);
      setGateway(null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-[#16181D] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold">Secure Checkout</h2>
            <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
              <span className={step === 'shipping' ? 'text-stone-900 dark:text-stone-100 font-semibold' : ''}>
                1. Shipping
              </span>
              <span aria-hidden="true">·</span>
              <span className={step === 'payment' ? 'text-stone-900 dark:text-stone-100 font-semibold' : ''}>
                2. Razorpay Payment
              </span>
              <span aria-hidden="true">·</span>
              <span className={step === 'confirmed' ? 'text-stone-900 dark:text-stone-100 font-semibold' : ''}>
                3. Confirmation
              </span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close checkout" className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-md">
              {errorMsg}
            </div>
          )}

          {step === 'shipping' && (
            <form onSubmit={handleCreateOrder} className="space-y-4">
              {customer && customer.addresses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customer.addresses.map((addr) => (
                    <button
                      type="button"
                      key={addr.id}
                      onClick={() => {
                        setCustomerName(addr.fullName);
                        setCustomerPhone(addr.phone);
                        setLine1(addr.line1);
                        setLine2(addr.line2 || '');
                        setCity(addr.city);
                        setStateName(addr.state);
                        setPostalCode(addr.postalCode);
                      }}
                      className="px-3 py-1.5 text-xs border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                    >
                      Use {addr.label} ({addr.city})
                    </button>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Mobile Number</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98201 00000"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Postal Code (PIN)</label>
                  <input
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400001"
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Address Line 1</label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">City</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">State</label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <span className="text-xs text-stone-500 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Stock is reserved atomically upon proceeding
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md hover:opacity-90 cursor-pointer"
                >
                  {submitting ? 'Reserving Stock...' : 'Continue to Razorpay'}
                </button>
              </div>
            </form>
          )}

          {step === 'payment' && createdOrder && gateway && (
            <div className="space-y-6">
              <div className="p-4 bg-[#F9F8F6] dark:bg-[#111318] border border-stone-200 dark:border-stone-800 rounded-lg flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-stone-500">Order Reserved · {createdOrder.orderNumber}</div>
                  <div className="font-mono-tabular text-xs text-stone-400 mt-0.5">
                    Razorpay Ref: {gateway.razorpayOrderId}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-stone-500">Authoritative Server Total</div>
                  <div className="text-xl font-semibold font-mono-tabular">
                    {formatINR(createdOrder.totalPaise)}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Select Razorpay Payment Method
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'upi' as const, label: 'UPI / QR', icon: Smartphone },
                    { id: 'card' as const, label: 'Credit / Debit Card', icon: CreditCard },
                    { id: 'netbanking' as const, label: 'Netbanking', icon: Landmark },
                    { id: 'wallet' as const, label: 'Wallets', icon: Wallet },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-3 rounded-lg border text-left text-xs space-y-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-800'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <div className="font-medium">{m.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 border border-stone-200 dark:border-stone-800 rounded-md text-xs text-stone-600 dark:text-stone-400 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  {gateway.mode === 'sandbox'
                    ? 'Razorpay Sandbox Checkout active: clicking Authorize Payment executes server-side HMAC-SHA256 signature verification, idempotent capture, and automatic GST invoicing.'
                    : 'Razorpay Live Gateway active: payment will be verified cryptographically on the server.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSimulateFailure}
                  className="px-4 py-2.5 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Cancel &amp; Release Reservation
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleVerifyPayment}
                  className="px-6 py-2.5 text-sm font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md hover:opacity-90 cursor-pointer"
                >
                  {submitting
                    ? 'Verifying Signature...'
                    : `Authorize & Pay ${formatINR(createdOrder.totalPaise)}`}
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && createdOrder && (
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-2xl font-semibold">
                    Order {createdOrder.orderNumber} Confirmed
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Payment verified via Razorpay · Placed on {formatDateTime(createdOrder.createdAt)}
                  </p>
                </div>
              </div>

              <div className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-500">Total Paid (INR)</span>
                  <span className="font-mono-tabular font-semibold">{formatINR(createdOrder.totalPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Razorpay Order ID</span>
                  <span className="font-mono-tabular">{createdOrder.razorpayOrderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Fulfillment Status</span>
                  <span className="capitalize font-medium">{createdOrder.status.replace('_', ' ')}</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => onOpenInvoice(createdOrder)}
                  className="px-4 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Download Tax Invoice
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
