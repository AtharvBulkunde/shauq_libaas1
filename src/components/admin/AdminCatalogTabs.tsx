import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { CategoryItem, ProductItem, PromotionItem } from '../../types/store';
import { formatDateTime, formatINR, formatShortDate } from '../../utils/format';

export interface PriceHistoryEntry {
  id: string;
  productId: string;
  productName: string;
  previousMrpPaise: number;
  newMrpPaise: number;
  previousSellingPaise: number;
  newSellingPaise: number;
  reason: string;
  changedBy: string;
  changedAt: string;
}

export interface StockMovementEntry {
  id: string;
  productName: string;
  variantSku: string;
  type: string;
  quantityDelta: number;
  availableAfter: number;
  reservedAfter: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface AdminCouponEntry {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderPaise: number;
  usedCount: number;
  usageLimit: number;
  active: boolean;
}

interface AdminCatalogTabsProps {
  activeTab: 'products' | 'inventory' | 'promotions';
  authToken: string;
  products: ProductItem[];
  categories: CategoryItem[];
  priceHistory: PriceHistoryEntry[];
  stockMovements: StockMovementEntry[];
  promotions: PromotionItem[];
  coupons: AdminCouponEntry[];
  onRefresh: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminCatalogTabs({
  activeTab,
  authToken,
  products,
  categories,
  priceHistory,
  stockMovements,
  promotions,
  coupons,
  onRefresh,
  onNotify,
}: AdminCatalogTabsProps) {
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCat, setNewCat] = useState(categories[0]?.id || 'cat_objects');
  const [newDesc, setNewDesc] = useState('');
  const [newMrpRupees, setNewMrpRupees] = useState('12000');
  const [newSellingRupees, setNewSellingRupees] = useState('9800');
  const [newStock, setNewStock] = useState('10');

  const [priceModalProduct, setPriceModalProduct] = useState<ProductItem | null>(null);
  const [editMrpRupees, setEditMrpRupees] = useState('');
  const [editSellingRupees, setEditSellingRupees] = useState('');
  const [priceReason, setPriceReason] = useState('');

  const [promoTitle, setPromoTitle] = useState('');
  const [promoPct, setPromoPct] = useState('15');
  const [promoScope, setPromoScope] = useState<'all' | 'category'>('all');
  const [promoCatId, setPromoCatId] = useState(categories[0]?.id || 'cat_lighting');
  const [promoDays, setPromoDays] = useState('14');

  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('12');
  const [couponMinRupees, setCouponMinRupees] = useState('5000');

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: newName,
        sku: newSku,
        categoryId: newCat,
        shortDescription: newDesc,
        mrpPaise: Math.round(Number(newMrpRupees) * 100),
        sellingPaise: Math.round(Number(newSellingRupees) * 100),
        initialStock: Number(newStock),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Failed to add product.', 'error');
      return;
    }
    setShowAddProduct(false);
    setNewName('');
    setNewSku('');
    setNewDesc('');
    onNotify(`Added ${data.product.name}.`);
    onRefresh();
  };

  const handleStatusChange = async (productId: string, status: 'published' | 'hidden' | 'archived') => {
    const res = await fetch(`/api/admin/products/${productId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onNotify(`Product status updated to ${status}.`);
      onRefresh();
    }
  };

  const handleUpdatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceModalProduct) return;
    const res = await fetch(`/api/admin/products/${priceModalProduct.id}/price`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        mrpPaise: Math.round(Number(editMrpRupees) * 100),
        sellingPaise: Math.round(Number(editSellingRupees) * 100),
        reason: priceReason || 'Admin Price Revision',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Could not update price.', 'error');
      return;
    }
    setPriceModalProduct(null);
    setPriceReason('');
    onNotify(`Updated price for ${data.product.name}.`);
    onRefresh();
  };

  const handleStockAdjust = async (variantId: string, delta: number, reason: string) => {
    const res = await fetch('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ variantId, delta, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Stock adjustment failed.', 'error');
    } else {
      onNotify(`Inventory updated (${delta >= 0 ? `+${delta}` : delta}).`);
      onRefresh();
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: promoTitle,
        discountType: 'percentage',
        discountValue: Number(promoPct),
        scope: promoScope,
        targetIds: promoScope === 'category' ? [promoCatId] : [],
        startsAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + Number(promoDays) * 86400 * 1000).toISOString(),
      }),
    });
    if (res.ok) {
      setPromoTitle('');
      onNotify('Promotional offer activated.');
      onRefresh();
    }
  };

  const handleTogglePromo = async (id: string) => {
    const res = await fetch(`/api/admin/promotions/${id}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) onRefresh();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        code: couponCode,
        discountType: 'percentage',
        discountValue: Number(couponPct),
        minOrderPaise: Math.round(Number(couponMinRupees) * 100),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Coupon error.', 'error');
      return;
    }
    setCouponCode('');
    onNotify(`Coupon ${data.coupon.code} created.`);
    onRefresh();
  };

  const handleToggleCoupon = async (id: string) => {
    const res = await fetch(`/api/admin/coupons/${id}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) onRefresh();
  };

  if (activeTab === 'products') {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Products &amp; Price Management</h2>
            <p className="text-xs text-stone-500">
              All currency figures stored in integer paise. Price changes record immutable price history.
            </p>
          </div>
          <button
            onClick={() => setShowAddProduct(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-3 px-4 font-medium">Product / SKU</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">MRP</th>
                <th className="py-3 px-4 font-medium text-right">Selling</th>
                <th className="py-3 px-4 font-medium text-right">Effective</th>
                <th className="py-3 px-4 font-medium text-right">Stock</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/40">
                  <td className="py-3 px-4">
                    <div className="font-medium">{p.name}</div>
                    <div className="font-mono-tabular text-[11px] text-stone-500">{p.sku}</div>
                  </td>
                  <td className="py-3 px-4 capitalize">{p.status}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(p.mrpPaise)}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(p.sellingPaise)}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                    {formatINR(p.effectiveSellingPaise)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">
                    {p.isSoldOut ? (
                      <span className="text-red-600 dark:text-red-400">0 (Sold Out)</span>
                    ) : (
                      p.totalAvailableStock
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => {
                        setPriceModalProduct(p);
                        setEditMrpRupees(String(p.mrpPaise / 100));
                        setEditSellingRupees(String(p.sellingPaise / 100));
                      }}
                      className="underline cursor-pointer"
                    >
                      Edit Price
                    </button>
                    {p.status !== 'published' ? (
                      <button onClick={() => handleStatusChange(p.id, 'published')} className="underline text-emerald-700 cursor-pointer">
                        Publish
                      </button>
                    ) : (
                      <button onClick={() => handleStatusChange(p.id, 'archived')} className="underline text-stone-500 cursor-pointer">
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Price History Ledger */}
        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold">Price Revision History</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {priceHistory.slice(0, 12).map((ph) => (
              <div key={ph.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-medium">{ph.productName}</span> · {ph.reason}
                </div>
                <div className="font-mono-tabular text-stone-500">
                  {formatINR(ph.previousSellingPaise)} → <strong className="text-stone-900 dark:text-stone-100">{formatINR(ph.newSellingPaise)}</strong> · {formatDateTime(ph.changedAt)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <form
              onSubmit={handleCreateProduct}
              className="w-full max-w-lg bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Add New Catalog Edition</h3>
                <button type="button" onClick={() => setShowAddProduct(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Product Name"
                className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value.toUpperCase())}
                  placeholder="SKU (e.g. VSP-OBJ-009)"
                  className="px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                />
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Short editorial description"
                className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 text-stone-500">MRP (₹)</label>
                  <input
                    type="number"
                    required
                    value={newMrpRupees}
                    onChange={(e) => setNewMrpRupees(e.target.value)}
                    className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-stone-500">Selling (₹)</label>
                  <input
                    type="number"
                    required
                    value={newSellingRupees}
                    onChange={(e) => setNewSellingRupees(e.target.value)}
                    className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-stone-500">Initial Stock</label>
                  <input
                    type="number"
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
              >
                Create &amp; Publish Product
              </button>
            </form>
          </div>
        )}

        {/* Price Manager Modal */}
        {priceModalProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <form
              onSubmit={handleUpdatePrice}
              className="w-full max-w-md bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Edit Price · {priceModalProduct.name}</h3>
                <button type="button" onClick={() => setPriceModalProduct(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-stone-500">
                Price floor guardrail: {formatINR(priceModalProduct.minAllowedPaise)}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    required
                    value={editMrpRupees}
                    onChange={(e) => setEditMrpRupees(e.target.value)}
                    className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={editSellingRupees}
                    onChange={(e) => setEditSellingRupees(e.target.value)}
                    className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                  />
                </div>
              </div>
              <input
                value={priceReason}
                onChange={(e) => setPriceReason(e.target.value)}
                placeholder="Reason for price revision"
                required
                className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
              >
                Save Price Revision
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'inventory') {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-lg font-semibold">Per-Variant Inventory &amp; Sold-Out Automation</h2>
          <p className="text-xs text-stone-500">
            Reducing available stock to 0 immediately marks the storefront variant Sold Out. Restocking restores availability.
          </p>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-3 px-4 font-medium">Variant / SKU</th>
                <th className="py-3 px-4 font-medium text-right">Available</th>
                <th className="py-3 px-4 font-medium text-right">Reserved</th>
                <th className="py-3 px-4 font-medium text-right">Sold</th>
                <th className="py-3 px-4 font-medium text-right">Threshold</th>
                <th className="py-3 px-4 font-medium text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {products.flatMap((p) =>
                p.variants.map((v) => (
                  <tr key={v.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/40">
                    <td className="py-3 px-4">
                      <div className="font-medium">{p.name} — {v.name}</div>
                      <div className="font-mono-tabular text-[11px] text-stone-500">{v.sku}</div>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-tabular font-semibold ${
                        v.availableStock <= 0
                          ? 'text-red-600 dark:text-red-400'
                          : v.availableStock <= v.lowStockThreshold
                            ? 'text-amber-700 dark:text-amber-400'
                            : ''
                      }`}
                    >
                      {v.availableStock}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{v.reservedStock}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{v.soldStock}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{v.lowStockThreshold}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleStockAdjust(v.id, 5, 'Atelier Batch Restock (+5)')}
                        className="px-2 py-1 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        +5 Restock
                      </button>
                      <button
                        disabled={v.availableStock <= 0}
                        onClick={() => handleStockAdjust(v.id, -1, 'Manual Stock Deduction (-1)')}
                        className="px-2 py-1 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
                      >
                        -1
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold">Stock Movement Ledger</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {stockMovements.slice(0, 15).map((sm) => (
              <div key={sm.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono-tabular text-stone-500">{sm.variantSku}</span> ·{' '}
                  <span className="font-medium">{sm.productName}</span> · {sm.reason}
                </div>
                <div className="font-mono-tabular">
                  <span className={sm.quantityDelta >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                    {sm.quantityDelta >= 0 ? `+${sm.quantityDelta}` : sm.quantityDelta}
                  </span>{' '}
                  → {sm.availableAfter} avail · {formatDateTime(sm.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-8">
      {/* Promotions */}
      <div className="space-y-4">
        <form
          onSubmit={handleCreatePromo}
          className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold">Schedule Promotional Campaign</h3>
          <input
            required
            value={promoTitle}
            onChange={(e) => setPromoTitle(e.target.value)}
            placeholder="Campaign Title (e.g. Solstice Lighting Sale)"
            className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
          />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block mb-1 text-stone-500">Discount %</label>
              <input
                type="number"
                min={1}
                max={80}
                value={promoPct}
                onChange={(e) => setPromoPct(e.target.value)}
                className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
            </div>
            <div>
              <label className="block mb-1 text-stone-500">Scope</label>
              <select
                value={promoScope}
                onChange={(e) => setPromoScope(e.target.value as 'all' | 'category')}
                className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              >
                <option value="all">All Catalog</option>
                <option value="category">Category</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-stone-500">Duration (Days)</label>
              <input
                type="number"
                min={1}
                value={promoDays}
                onChange={(e) => setPromoDays(e.target.value)}
                className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
            </div>
          </div>
          {promoScope === 'category' && (
            <select
              value={promoCatId}
              onChange={(e) => setPromoCatId(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
          >
            Activate Offer
          </button>
        </form>

        <div className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Active &amp; Scheduled Offers</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {promotions.map((pr) => (
              <div key={pr.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium">{pr.title}</div>
                  <div className="text-stone-500 font-mono-tabular">
                    {pr.discountValue}% off · Expires {formatShortDate(pr.expiresAt)}
                  </div>
                </div>
                <button
                  onClick={() => handleTogglePromo(pr.id)}
                  className="px-3 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                >
                  {pr.active ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Coupons */}
      <div className="space-y-4">
        <form
          onSubmit={handleCreateCoupon}
          className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold">Create Coupon Code</h3>
          <div className="grid grid-cols-3 gap-2">
            <input
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. VIP15)"
              className="px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
            />
            <input
              type="number"
              required
              value={couponPct}
              onChange={(e) => setCouponPct(e.target.value)}
              placeholder="% Off"
              className="px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
            />
            <input
              type="number"
              required
              value={couponMinRupees}
              onChange={(e) => setCouponMinRupees(e.target.value)}
              placeholder="Min ₹"
              className="px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
          >
            Create Coupon
          </button>
        </form>

        <div className="p-5 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Coupon Registry</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {coupons.map((cp) => (
              <div key={cp.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono-tabular font-semibold">{cp.code}</div>
                  <div className="text-stone-500">
                    {cp.description} · Used {cp.usedCount}/{cp.usageLimit}
                  </div>
                </div>
                <button
                  onClick={() => handleToggleCoupon(cp.id)}
                  className="px-3 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
                >
                  {cp.active ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
