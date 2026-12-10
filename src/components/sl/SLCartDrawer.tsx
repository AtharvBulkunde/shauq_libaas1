import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SLCartItem, SLProduct, SLStoreSettings, SLUser } from '../../types/slStore';
import { formatINR } from '../../utils/format';
import { FashionGarmentVisual } from './FashionGarmentVisual';

export interface SLPublicCoupon {
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderPaise: number;
}

interface SLCartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: SLCartItem[];
  products: SLProduct[];
  coupons: SLPublicCoupon[];
  settings: SLStoreSettings | null;
  user: SLUser | null;
  appliedCoupon: { code: string; discountPaise: number } | null;
  onUpdateQty: (productId: number, variantId: number, delta: number) => void;
  onRemoveItem: (productId: number, variantId: number) => void;
  onApplyCoupon: (coupon: { code: string; discountPaise: number } | null) => void;
  onCheckout: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SLCartDrawer({
  open,
  onClose,
  cart,
  products,
  coupons,
  settings,
  user,
  appliedCoupon,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onCheckout,
  onNotify,
}: SLCartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [validating, setValidating] = useState(false);

  const enriched = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      const variant = product?.variants.find((v) => v.id === entry.variantId);
      if (!product || !variant) return null;
      return { entry, product, variant, lineTotal: product.sellingPricePaise * entry.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotalPaise = enriched.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountPaise = appliedCoupon ? Math.min(appliedCoupon.discountPaise, Math.max(0, subtotalPaise - 100)) : 0;
  const netMerchandise = Math.max(0, subtotalPaise - discountPaise);
  const freeThreshold = settings?.freeShippingThresholdPaise ?? 299900;
  const shippingCharge = settings?.shippingChargePaise ?? 14900;
  const shippingPaise = netMerchandise === 0 || netMerchandise >= freeThreshold ? 0 : shippingCharge;
  const gstRate = settings?.gstRatePercent ?? 12;
  const gstIncludedPaise = Math.round((netMerchandise * gstRate) / (100 + gstRate));
  const totalPaise = netMerchandise + shippingPaise;
  const remainingForFreeShipping = Math.max(0, freeThreshold - netMerchandise);

  // Sync cart snapshot for abandoned cart analytics
  useEffect(() => {
    if (cart.length === 0) return;
    let sessionKey = '';
    try {
      sessionKey = localStorage.getItem('sl_cart_session') || `sl-${Date.now()}`;
      localStorage.setItem('sl_cart_session', sessionKey);
    } catch {
      sessionKey = `sl-mem`;
    }
    const timer = setTimeout(() => {
      void fetch('/api/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionKey,
          userEmail: user?.email || '',
          items: cart,
          subtotalPaise,
        }),
      }).catch(() => undefined);
    }, 800);
    return () => clearTimeout(timer);
  }, [cart, subtotalPaise, user?.email]);

  if (!open) return null;

  const validateCouponCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setValidating(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, items: cart }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Coupon could not be applied.', 'error');
        return;
      }
      onApplyCoupon({ code: data.code, discountPaise: data.discountPaise });
      setCouponInput('');
      onNotify(`Applied ${data.code}: saved ${formatINR(data.discountPaise)}.`);
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
      <div className="w-full max-w-md glass-modal text-stone-900 dark:text-stone-100 h-full flex flex-col border-l border-white/40 dark:border-white/15">
        <div className="px-6 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            <h2 className="font-display text-2xl font-semibold">Shopping Bag ({enriched.length})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Meter */}
        {enriched.length > 0 && (
          <div className="px-6 py-2.5 bg-white/40 dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-xs">
            {remainingForFreeShipping === 0 ? (
              <span className="font-medium text-stone-900 dark:text-stone-100">
                Complimentary insured shipping unlocked.
              </span>
            ) : (
              <span className="text-stone-600 dark:text-stone-400">
                Add <strong className="font-mono-tabular">{formatINR(remainingForFreeShipping)}</strong> more for free pan-India shipping.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {enriched.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-display text-2xl text-stone-600 dark:text-stone-400">Your bag is empty</p>
              <p className="text-xs text-stone-500">
                Explore Men&apos;s, Women&apos;s, and Kids&apos; silhouettes curated by SL Enterprises.
              </p>
            </div>
          ) : (
            enriched.map(({ entry, product, variant, lineTotal }) => (
              <div
                key={`${entry.productId}-${entry.variantId}`}
                className="flex gap-3 p-3 glass-subtle rounded-2xl"
              >
                <div className="w-20 h-24 rounded-xl overflow-hidden shrink-0 border border-black/10 dark:border-white/10">
                  <FashionGarmentVisual
                    motif={product.visualMotif}
                    title={product.name}
                    accentHex={variant.colorHex}
                    className="!p-2"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold truncate">{product.name}</h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.productId, entry.variantId)}
                        aria-label="Remove item"
                        className="text-stone-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      Size {variant.size} · {variant.color}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center glass-subtle rounded-lg">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry.productId, entry.variantId, -1)}
                        className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono-tabular">{entry.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry.productId, entry.variantId, 1)}
                        className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono-tabular text-sm font-semibold">{formatINR(lineTotal)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {enriched.length > 0 && (
          <div className="p-6 border-t border-black/10 dark:border-white/10 space-y-4 bg-white/40 dark:bg-black/25">
            {/* Coupon Box */}
            <div className="space-y-2 text-xs">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Promo code (e.g. SHAUQ15)"
                    className="w-full pl-8 pr-3 py-2 glass-input rounded-xl font-mono-tabular"
                  />
                </div>
                <button
                  type="button"
                  disabled={validating}
                  onClick={() => void validateCouponCode(couponInput)}
                  className="px-4 py-2 glass-subtle font-medium rounded-xl hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {coupons.length > 0 && !appliedCoupon && (
                <div className="flex flex-wrap gap-2 text-[11px] text-stone-500">
                  <span>Available:</span>
                  {coupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => void validateCouponCode(c.code)}
                      className="underline font-mono-tabular text-stone-800 dark:text-stone-200 cursor-pointer"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span>
                    Coupon <strong className="font-mono-tabular">{appliedCoupon.code}</strong> applied
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyCoupon(null)}
                    className="underline text-stone-500 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-1.5 text-xs pt-2 border-t border-black/10 dark:border-white/10">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span className="font-mono-tabular">{formatINR(subtotalPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Coupon Discount</span>
                  <span className="font-mono-tabular">-{formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-500">
                <span>Shipping</span>
                <span className="font-mono-tabular">{shippingPaise === 0 ? 'Complimentary' : formatINR(shippingPaise)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>Included GST ({gstRate}%)</span>
                <span className="font-mono-tabular">{formatINR(gstIncludedPaise)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-black/10 dark:border-white/10">
                <span>Total Payable</span>
                <span className="font-mono-tabular">{formatINR(totalPaise)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-sm font-medium rounded-xl hover:opacity-90 cursor-pointer shadow-sm"
            >
              Proceed to UPI Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
