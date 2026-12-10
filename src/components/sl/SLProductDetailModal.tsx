import { Heart, MessageCircle, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SLProduct, SLUser } from '../../types/slStore';
import { formatINR, formatShortDate } from '../../utils/format';
import { FashionGarmentVisual } from './FashionGarmentVisual';

interface ProductReview {
  id: number;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

interface SLProductDetailModalProps {
  product: SLProduct;
  wishlistIds: number[];
  whatsappNumber: string;
  user: SLUser | null;
  authToken: string | null;
  onClose: () => void;
  onAddToBag: (productId: number, variantId: number, quantity: number) => void;
  onToggleWishlist: (productId: number) => void;
  onSelectProduct: (product: SLProduct) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SLProductDetailModal({
  product,
  wishlistIds,
  whatsappNumber,
  user,
  authToken,
  onClose,
  onAddToBag,
  onToggleWishlist,
  onSelectProduct,
  onRequireLogin,
  onNotify,
}: SLProductDetailModalProps) {
  const defaultVariant = product.variants.find((v) => v.stockQuantity > 0) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(defaultVariant?.id || 0);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<SLProduct[]>([]);
  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const firstAvail = product.variants.find((v) => v.stockQuantity > 0) || product.variants[0];
    setSelectedVariantId(firstAvail?.id || 0);
    setQuantity(1);

    fetch(`/api/products/${encodeURIComponent(product.slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.reviews) setReviews(data.reviews);
        if (data?.related) setRelated(data.related);
      })
      .catch(() => undefined);
  }, [product]);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const maxQty = activeVariant?.stockQuantity ?? 0;
  const isWishlisted = wishlistIds.includes(product.id);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !authToken) {
      onRequireLogin();
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ rating, title: revTitle, comment: revComment }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not submit review.', 'error');
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setRevTitle('');
      setRevComment('');
      onNotify('Review published.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const waHref = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hello SL Enterprises, I would like sizing/fabric details for ${product.name} (${product.sku}).`
  )}`;

  const productImagesList = product.images && product.images.length > 0 ? product.images : [];
  const [activeImageUrl, setActiveImageUrl] = useState<string>(productImagesList[0]?.url || '');

  useEffect(() => {
    setActiveImageUrl(product.images?.[0]?.url || '');
  }, [product]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl glass-modal text-stone-900 dark:text-stone-100 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="text-xs font-mono-tabular text-stone-500">
            {product.categoryName} · {product.sku}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-10">
          <div className="grid md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10">
                {activeImageUrl ? (
                  <img
                    src={activeImageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FashionGarmentVisual
                    motif={product.visualMotif}
                    title={product.name}
                    accentHex={activeVariant?.colorHex || '#141413'}
                  />
                )}
              </div>
              {productImagesList.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {productImagesList.map((img, i) => (
                    <button
                      key={`${img.url}-${i}`}
                      type="button"
                      onClick={() => setActiveImageUrl(img.url)}
                      className={`aspect-square rounded-lg overflow-hidden border cursor-pointer ${
                        activeImageUrl === img.url
                          ? 'border-stone-950 dark:border-white ring-1 ring-stone-950 dark:ring-white'
                          : 'border-black/10 dark:border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={img.url} alt={img.altText || product.name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-5">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                  {product.name}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
                  {product.description}
                </p>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="font-mono-tabular text-2xl font-semibold">
                  {formatINR(product.sellingPricePaise)}
                </span>
                {product.discountPercent > 0 && (
                  <>
                    <span className="font-mono-tabular text-sm text-stone-400 line-through">
                      {formatINR(product.originalPricePaise)}
                    </span>
                    <span className="text-xs font-mono-tabular font-medium text-stone-600 dark:text-stone-300">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 glass-subtle rounded-xl text-xs">
                <div>
                  <span className="text-stone-500">Fabric</span>
                  <div className="font-medium mt-0.5">{product.fabric}</div>
                </div>
                <div>
                  <span className="text-stone-500">Tailoring &amp; Fit</span>
                  <div className="font-medium mt-0.5">{product.fit}</div>
                </div>
              </div>

              {/* Variant Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Select Size &amp; Color Variant</span>
                  <span className="font-mono-tabular text-stone-500">
                    {maxQty > 0 ? `${maxQty} units available` : 'Variant Sold Out'}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {product.variants.map((v) => {
                    const selected = v.id === activeVariant?.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQuantity(1);
                        }}
                        className={`p-2.5 text-left rounded-xl text-xs flex items-center justify-between cursor-pointer transition-colors ${
                          selected
                            ? 'bg-stone-950/90 text-white dark:bg-white/90 dark:text-stone-950 shadow-sm'
                            : 'glass-subtle hover:bg-white/75 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ backgroundColor: v.colorHex }}
                          />
                          {v.size} · {v.color}
                        </span>
                        <span className="font-mono-tabular text-[11px] opacity-80">
                          {v.stockQuantity > 0 ? `${v.stockQuantity} left` : 'Out'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center glass-subtle rounded-xl">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-l-xl cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-4 font-mono-tabular text-sm">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, maxQty), q + 1))}
                    aria-label="Increase quantity"
                    className="p-2.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-r-xl cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!activeVariant || maxQty <= 0}
                  onClick={() => activeVariant && onAddToBag(product.id, activeVariant.id, quantity)}
                  className={`flex-1 min-w-[160px] py-2.5 px-5 text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 ${
                    !activeVariant || maxQty <= 0
                      ? 'bg-stone-200/70 dark:bg-white/10 text-stone-500 cursor-not-allowed'
                      : 'bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 hover:opacity-90 cursor-pointer'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  {maxQty <= 0 ? 'Sold Out' : 'Add to Bag'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="p-2.5 glass-subtle rounded-xl hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs glass-subtle rounded-xl hover:bg-white/80 dark:hover:bg-white/10"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Concierge
                </a>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="pt-6 border-t border-black/10 dark:border-white/10 grid md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-4">
              <h3 className="font-display text-2xl font-semibold">
                Verified Customer Reviews ({reviews.length})
              </h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-stone-500">Be the first to review this garment.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 glass-subtle rounded-xl text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{r.title}</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          {r.rating} <Star className="w-3 h-3 fill-current" />
                        </span>
                      </div>
                      <p className="text-stone-600 dark:text-stone-400">{r.comment}</p>
                      <div className="text-[11px] text-stone-400">
                        {r.userName} · {formatShortDate(r.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="md:col-span-5 space-y-3 text-xs">
              <div className="font-semibold text-sm">Write a Review</div>
              <select
                aria-label="Rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 glass-input rounded-xl"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Satisfactory</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Needs Improvement</option>
              </select>
              <input
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Review headline"
                className="w-full px-3 py-2 glass-input rounded-xl"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share notes on fabric weight, tailoring, and fit..."
                className="w-full px-3 py-2 glass-input rounded-xl"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl font-medium cursor-pointer"
              >
                {user ? (submittingReview ? 'Publishing...' : 'Publish Review') : 'Sign In to Review'}
              </button>
            </form>
          </div>

          {related.length > 0 && (
            <div className="pt-6 border-t border-black/10 dark:border-white/10 space-y-3">
              <h3 className="font-display text-2xl font-semibold">Complementary Silhouettes</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {related.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => onSelectProduct(rp)}
                    className="p-3 text-left glass-subtle rounded-xl hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <div className="text-[11px] text-stone-500">{rp.fabric}</div>
                    <div className="font-semibold text-sm mt-0.5 truncate">{rp.name}</div>
                    <div className="font-mono-tabular text-xs mt-1">{formatINR(rp.sellingPricePaise)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
