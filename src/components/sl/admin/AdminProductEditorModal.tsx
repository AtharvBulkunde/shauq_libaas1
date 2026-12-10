import { Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { SLCategory, SLProduct, SLProductImage, SLVariant } from '../../../types/slStore';
import { formatINR } from '../../../utils/format';

interface AdminProductEditorModalProps {
  product: SLProduct;
  categories: SLCategory[];
  onClose: () => void;
  onSave: (productId: number, payload: Record<string, unknown>) => Promise<void>;
  onAddVariant: (productId: number, variant: { size: string; color: string; colorHex: string; stockQuantity: number; sku: string }) => Promise<void>;
  onDeleteVariant: (variantId: number) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminProductEditorModal({
  product,
  categories,
  onClose,
  onSave,
  onAddVariant,
  onDeleteVariant,
  onNotify,
}: AdminProductEditorModalProps) {
  const [name, setName] = useState(product.name);
  const [sku, setSku] = useState(product.sku);
  const [categoryId, setCategoryId] = useState(product.categoryId);
  const [description, setDescription] = useState(product.description);
  const [fabric, setFabric] = useState(product.fabric);
  const [fit, setFit] = useState(product.fit);
  const [visualMotif, setVisualMotif] = useState(product.visualMotif);
  const [status, setStatus] = useState<'published' | 'draft' | 'archived'>(product.status);
  const [featured, setFeatured] = useState(product.featured);
  const [isNewArrival, setIsNewArrival] = useState(product.isNewArrival);
  const [isBestSeller, setIsBestSeller] = useState(product.isBestSeller);

  const [mrpRs, setMrpRs] = useState(String(Math.round(product.originalPricePaise / 100)));
  const [sellingRs, setSellingRs] = useState(String(Math.round(product.sellingPricePaise / 100)));
  const [discountPct, setDiscountPct] = useState(String(product.discountPercent));

  const [sizesText, setSizesText] = useState(product.sizes.join(', '));
  const [colorsText, setColorsText] = useState(product.colors.join(', '));

  const [images, setImages] = useState<SLProductImage[]>(product.images || []);
  const [newImgUrl, setNewImgUrl] = useState('');

  const [variants, setVariants] = useState<SLVariant[]>(product.variants || []);
  const [nvSize, setNvSize] = useState('L');
  const [nvColor, setNvColor] = useState('Obsidian Black');
  const [nvHex, setNvHex] = useState('#111111');
  const [nvStock, setNvStock] = useState('10');

  const [saving, setSaving] = useState(false);

  const handleMrpOrSellingChange = (nextMrp: string, nextSelling: string) => {
    setMrpRs(nextMrp);
    setSellingRs(nextSelling);
    const m = Number(nextMrp) || 0;
    const s = Number(nextSelling) || 0;
    if (m > 0 && s <= m) {
      setDiscountPct(String(Math.round(((m - s) * 100) / m)));
    } else {
      setDiscountPct('0');
    }
  };

  const handleDiscountPctChange = (pctStr: string) => {
    setDiscountPct(pctStr);
    const m = Number(mrpRs) || 0;
    const pct = Math.max(0, Math.min(90, Number(pctStr) || 0));
    if (m > 0) {
      setSellingRs(String(Math.max(1, Math.round(m * (1 - pct / 100)))));
    }
  };

  const handleUploadImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      onNotify('Product image upload must be under 1.2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImages((prev) => [...prev, { url: reader.result as string, altText: name, sortOrder: prev.length }]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sizes = sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const colors = colorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      await onSave(product.id, {
        name,
        sku,
        categoryId,
        description,
        fabric,
        fit,
        visualMotif,
        status,
        featured,
        isNewArrival,
        isBestSeller,
        originalPricePaise: Math.max(100, Math.round(Number(mrpRs) * 100)),
        sellingPricePaise: Math.max(100, Math.round(Number(sellingRs) * 100)),
        sizes,
        colors,
        images,
        variants,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl glass-modal text-stone-900 dark:text-stone-100 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold">Edit Product · {product.name}</h2>
            <p className="text-xs text-stone-500">All updates synchronize live with the customer storefront.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close editor" className="p-1.5 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[82vh] overflow-y-auto space-y-6 text-xs">
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-stone-500">Product Title</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">SKU</span>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg text-sm"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-stone-500">Description</span>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>

          <div className="grid sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-stone-500">Category</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-3 py-2 glass-input rounded-lg"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Original MRP (₹)</span>
              <input
                type="number"
                required
                value={mrpRs}
                onChange={(e) => handleMrpOrSellingChange(e.target.value, sellingRs)}
                className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Selling Price (₹)</span>
              <input
                type="number"
                required
                value={sellingRs}
                onChange={(e) => handleMrpOrSellingChange(mrpRs, e.target.value)}
                className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Discount (%)</span>
              <input
                type="number"
                min={0}
                max={90}
                value={discountPct}
                onChange={(e) => handleDiscountPctChange(e.target.value)}
                className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-stone-500">Fabric</span>
              <input
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Tailoring &amp; Fit</span>
              <input
                value={fit}
                onChange={(e) => setFit(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Visibility Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft' | 'archived')}
                className="w-full px-3 py-2 glass-input rounded-lg"
              >
                <option value="published">Published (Live on Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-stone-500">Sizes (comma separated)</span>
              <input
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Colours (comma separated)</span>
              <input
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-500">Fallback Motif</span>
              <select
                value={visualMotif}
                onChange={(e) => setVisualMotif(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-lg"
              >
                <option value="kurta">Kurta</option>
                <option value="jacket">Bandhgala / Jacket</option>
                <option value="shirt">Overshirt</option>
                <option value="dress">Anarkali / Dress</option>
                <option value="coord">Co-ord Set</option>
                <option value="kids_set">Kids Festive</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
              <span>Featured Collection</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} />
              <span>New Arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
              <span>Best Seller</span>
            </label>
          </div>

          {/* Product Images Section */}
          <div className="p-4 glass-subtle rounded-xl space-y-3">
            <div className="font-semibold text-sm">Product Photos &amp; Gallery ({images.length})</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <div key={idx} className="relative rounded-lg overflow-hidden border border-black/10 dark:border-white/10 aspect-square bg-white/40">
                  <img src={img.url} alt={img.altText || name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove image"
                    className="absolute top-1.5 right-1.5 p-1 bg-black/75 text-white rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                placeholder="Paste image URL (https://...)"
                className="flex-1 min-w-[200px] px-3 py-2 glass-input rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImgUrl.trim()) return;
                  setImages((prev) => [...prev, { url: newImgUrl.trim(), altText: name, sortOrder: prev.length }]);
                  setNewImgUrl('');
                }}
                className="px-3 py-2 glass-subtle rounded-lg font-medium cursor-pointer"
              >
                Add Image URL
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload File
                <input type="file" accept="image/*" onChange={handleUploadImageFile} className="hidden" />
              </label>
            </div>
          </div>

          {/* Variants & Stock Editor */}
          <div className="p-4 glass-subtle rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">Size, Colour &amp; Stock Variants ({variants.length})</div>
              <div className="font-mono-tabular text-stone-500">
                Preview Sale Price: {formatINR(Math.round((Number(sellingRs) || 0) * 100))}
              </div>
            </div>
            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div key={v.id} className="grid sm:grid-cols-12 gap-2 items-center p-2 bg-white/40 dark:bg-white/5 rounded-lg">
                  <input
                    value={v.size}
                    onChange={(e) =>
                      setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, size: e.target.value } : row)))
                    }
                    placeholder="Size"
                    className="sm:col-span-2 px-2 py-1.5 glass-input rounded"
                  />
                  <input
                    value={v.color}
                    onChange={(e) =>
                      setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, color: e.target.value } : row)))
                    }
                    placeholder="Colour"
                    className="sm:col-span-3 px-2 py-1.5 glass-input rounded"
                  />
                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={v.colorHex || '#111111'}
                      onChange={(e) =>
                        setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, colorHex: e.target.value } : row)))
                      }
                      className="w-8 h-7 rounded cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[11px]">{v.colorHex}</span>
                  </div>
                  <input
                    value={v.sku}
                    onChange={(e) =>
                      setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row)))
                    }
                    placeholder="Variant SKU"
                    className="sm:col-span-3 px-2 py-1.5 font-mono-tabular glass-input rounded"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stockQuantity}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, stockQuantity: Math.max(0, Number(e.target.value) || 0) } : row))
                      )
                    }
                    placeholder="Stock"
                    className="sm:col-span-1 px-2 py-1.5 font-mono-tabular glass-input rounded"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteVariant(v.id);
                      setVariants((prev) => prev.filter((row) => row.id !== v.id));
                    }}
                    className="sm:col-span-1 p-1.5 text-red-600 hover:bg-red-500/10 rounded cursor-pointer justify-self-end"
                    title="Delete Variant"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-black/10 dark:border-white/10 grid sm:grid-cols-12 gap-2 items-center">
              <input
                value={nvSize}
                onChange={(e) => setNvSize(e.target.value)}
                placeholder="New Size"
                className="sm:col-span-2 px-2 py-1.5 glass-input rounded"
              />
              <input
                value={nvColor}
                onChange={(e) => setNvColor(e.target.value)}
                placeholder="New Colour"
                className="sm:col-span-3 px-2 py-1.5 glass-input rounded"
              />
              <input
                type="color"
                value={nvHex}
                onChange={(e) => setNvHex(e.target.value)}
                className="sm:col-span-2 w-10 h-7 rounded cursor-pointer"
              />
              <input
                type="number"
                min={0}
                value={nvStock}
                onChange={(e) => setNvStock(e.target.value)}
                placeholder="Stock"
                className="sm:col-span-2 px-2 py-1.5 font-mono-tabular glass-input rounded"
              />
              <button
                type="button"
                onClick={async () => {
                  const newSku = `${sku}-${nvSize}-${nvColor.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
                  await onAddVariant(product.id, {
                    size: nvSize,
                    color: nvColor,
                    colorHex: nvHex,
                    stockQuantity: Math.max(0, Number(nvStock) || 0),
                    sku: newSku,
                  });
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: Date.now() * -1,
                      productId: product.id,
                      sku: newSku,
                      size: nvSize,
                      color: nvColor,
                      colorHex: nvHex,
                      stockQuantity: Math.max(0, Number(nvStock) || 0),
                      reservedQuantity: 0,
                      soldQuantity: 0,
                      lowStockThreshold: 5,
                    },
                  ]);
                }}
                className="sm:col-span-3 inline-flex items-center justify-center gap-1 px-3 py-1.5 glass-subtle rounded font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 glass-subtle rounded-xl cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-xl font-medium cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save & Sync Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
