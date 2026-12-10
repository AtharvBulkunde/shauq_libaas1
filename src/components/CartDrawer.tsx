import { Bookmark, Minus, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CartEntry, CouponSummary, ProductItem, StoreSettings } from '../types/store';
import { formatINR } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  savedForLater: CartEntry[];
  products: ProductItem[];
  coupons: CouponSummary[];
  settings: StoreSettings;
  appliedCoupon: { code: string; discountPaise: number } | null;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onSaveForLater: (productId: string, variantId: string) => void;
  onMoveToBag: (productId: string, variantId: string) => void;
  onApplyCoupon: (coupon: { code: string; discountPaise: number } | null) => void;
  onCheckout: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  savedForLater,
  products,
  coupons,
  settings,
  appliedCoupon,
  onUpdateQty,
  onRemoveItem,
  onSaveForLater,
  onMoveToBag,
  onApplyCoupon,
  onCheckout,
  onNotify,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  if (!open) return null;

  const resolvedItems = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      const variant = product?.variants.find((v) => v.id === entry.variantId);
      if (!product || !variant) return null;
      const unitPaise = product.effectiveSellingPaise + variant.priceDeltaPaise;
      return { entry, product, variant, unitPaise, lineTotalPaise: unitPaise * entry.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotalPaise = resolvedItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const discountPaise = appliedCoupon ? Math.min(appliedCoupon.discountPaise, subtotalPaise - 100) : 0;
  const netMerchandise = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    resolvedItems.length === 0
      ? 0
      : netMerchandise >= settings.freeShippingThresholdPaise
        ? 0
        : settings.standardShippingPaise;
  const totalPaise = netMerchandise + shippingPaise;

  const handleValidateCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, items: cart }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Coupon not eligible.', 'error');
      } else {
        onApplyCoupon({ code: data.code, discountPaise: data.discountPaise });
        setCouponInput(data.code);
        onNotify(`Coupon ${data.code} applied.`);
      }
    } finally {
      setValidatingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-md bg-white dark:bg-[#16181D] text-stone-900 dark:text-stone-100 h-full flex flex-col border-l border-stone-200 dark:border-stone-800 shadow-2xl">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">Shopping Bag ({resolvedItems.length})</h2>
          <button onClick={onClose} aria-label="Close shopping bag" className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {resolvedItems.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-stone-500">Your shopping bag is currently empty.</p>
              <p className="text-xs text-stone-400">
                Complimentary insured shipping on orders above {formatINR(settings.freeShippingThresholdPaise)}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {resolvedItems.map(({ entry, product, variant, unitPaise, lineTotalPaise }) => (
                <div
                  key={`${entry.productId}-${entry.variantId}`}
                  className="flex gap-4 pb-4 border-b border-stone-100 dark:border-stone-800"
                >
                  <div className="w-20 h-16 rounded bg-[#F1EFEB] dark:bg-[#1E2128] overflow-hidden shrink-0">
                    <ProductVisual
                      imageUrl={product.imageUrl}
                      visualKind={product.visualKind}
                      alt={product.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-medium truncate">{product.name}</h4>
                      <span className="text-xs font-mono-tabular font-semibold shrink-0">
                        {formatINR(lineTotalPaise)}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 truncate">{variant.name}</div>
                    <div className="flex items-center justify-between pt-1.5">
                      <div className="inline-flex items-center border border-stone-200 dark:border-stone-700 rounded">
                        <button
                          onClick={() => onUpdateQty(entry.productId, entry.variantId, -1)}
                          className="p-1 cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-mono-tabular">{entry.quantity}</span>
                        <button
                          disabled={entry.quantity >= variant.availableStock}
                          onClick={() => onUpdateQty(entry.productId, entry.variantId, 1)}
                          className="p-1 disabled:opacity-40 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-stone-500">
                        <button
                          onClick={() => onSaveForLater(entry.productId, entry.variantId)}
                          className="hover:text-stone-900 dark:hover:text-stone-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Bookmark className="w-3 h-3" />
                          Save
                        </button>
                        <button
                          onClick={() => onRemoveItem(entry.productId, entry.variantId)}
                          className="hover:text-red-600 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-stone-400">
                      Unit: {formatINR(unitPaise)} · {variant.availableStock} available
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Coupon Bar */}
          {resolvedItems.length > 0 && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                Privilege / Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. ATELIER10)"
                  className="flex-1 px-3 py-2 text-xs font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
                />
                <button
                  disabled={validatingCoupon}
                  onClick={() => handleValidateCoupon()}
                  className="px-3.5 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  {validatingCoupon ? 'Checking...' : 'Apply'}
                </button>
              </div>
              {coupons.length > 0 && !appliedCoupon && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {coupons.slice(0, 2).map((c) => (
                    <button
                      key={c.code}
                      onClick={() => handleValidateCoupon(c.code)}
                      className="text-[11px] font-mono-tabular text-amber-800 dark:text-amber-400 underline underline-offset-2 cursor-pointer"
                    >
                      Use {c.code}
                    </button>
                  ))}
                </div>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                  <span>Applied {appliedCoupon.code}</span>
                  <button
                    onClick={() => onApplyCoupon(null)}
                    className="underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Saved For Later */}
          {savedForLater.length > 0 && (
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
              <div className="text-xs font-semibold text-stone-500">Saved for Later ({savedForLater.length})</div>
              {savedForLater.map((entry) => {
                const product = products.find((p) => p.id === entry.productId);
                const variant = product?.variants.find((v) => v.id === entry.variantId);
                if (!product || !variant) return null;
                return (
                  <div
                    key={`saved-${entry.productId}-${entry.variantId}`}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{product.name}</div>
                      <div className="text-stone-500 truncate">{variant.name}</div>
                    </div>
                    <button
                      disabled={variant.availableStock <= 0}
                      onClick={() => onMoveToBag(entry.productId, entry.variantId)}
                      className="px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded text-xs whitespace-nowrap disabled:opacity-40 cursor-pointer"
                    >
                      {variant.availableStock > 0 ? 'Move to Bag' : 'Sold Out'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Totals & Checkout CTA */}
        {resolvedItems.length > 0 && (
          <div className="p-6 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F6] dark:bg-[#121418] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Subtotal (incl. GST)</span>
                <span className="font-mono-tabular">{formatINR(subtotalPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Coupon Discount</span>
                  <span className="font-mono-tabular">-{formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">Insured Delivery</span>
                <span className="font-mono-tabular">
                  {shippingPaise === 0 ? 'Complimentary' : formatINR(shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 dark:border-stone-800 text-sm font-semibold">
                <span>Estimated Total</span>
                <span className="font-mono-tabular">{formatINR(totalPaise)}</span>
              </div>
            </div>

            <button
              onClick={onCheckout}
              className="w-full py-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-sm font-medium rounded-md hover:bg-stone-800 dark:hover:bg-white transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
