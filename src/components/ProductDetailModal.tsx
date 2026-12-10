import { ArrowLeftRight, Heart, Minus, Plus, Star, X, ZoomIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CustomerProfile, ProductItem, ReviewItem } from '../types/store';
import { formatINR, formatShortDate } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: ProductItem;
  wishlistIds: string[];
  compareIds: string[];
  customer: CustomerProfile | null;
  authToken: string | null;
  onClose: () => void;
  onAddToBag: (productId: string, variantId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ProductDetailModal({
  product,
  wishlistIds,
  compareIds,
  customer,
  authToken,
  onClose,
  onAddToBag,
  onToggleWishlist,
  onToggleCompare,
  onRequireLogin,
  onNotify,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [activeImage, setActiveImage] = useState(product.imageUrl);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  const unitPricePaise =
    product.effectiveSellingPaise + (selectedVariant ? selectedVariant.priceDeltaPaise : 0);
  const unitMrpPaise = product.mrpPaise + (selectedVariant ? selectedVariant.priceDeltaPaise : 0);

  const isComingSoon = product.computedLabels.includes('COMING SOON');
  const variantStock = selectedVariant?.availableStock ?? 0;
  const variantSoldOut = !selectedVariant || (variantStock <= 0 && !selectedVariant.backordersEnabled);
  const canBuy = !isComingSoon && !variantSoldOut;

  useEffect(() => {
    setSelectedVariantId(product.variants[0]?.id || '');
    setActiveImage(product.imageUrl);
    setQuantity(1);
    fetch(`/api/products/${product.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.reviews) setReviews(data.reviews);
      })
      .catch(() => undefined);
  }, [product]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !authToken) {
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
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not post review.', 'error');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setReviewTitle('');
        setReviewComment('');
        onNotify('Thank you. Your review has been published.');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white dark:bg-[#16181D] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span>{product.brand}</span>
            <span aria-hidden="true">/</span>
            <span>{product.categoryName}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono-tabular">{selectedVariant?.sku || product.sku}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close product detail"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 sm:p-8 space-y-10">
          {/* Contiguous Purchase Module */}
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div
                onClick={() => setZoomed((z) => !z)}
                className="relative aspect-[4/3] bg-[#F1EFEB] dark:bg-[#1B1E24] rounded-lg overflow-hidden cursor-zoom-in"
              >
                <ProductVisual
                  imageUrl={activeImage}
                  visualKind={product.visualKind}
                  alt={product.name}
                  className={`transition-transform duration-300 ${zoomed ? 'scale-125' : 'scale-100'}`}
                />
                <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/65 text-white text-[11px] rounded inline-flex items-center gap-1">
                  <ZoomIn className="w-3 h-3" />
                  {zoomed ? 'Reset Zoom' : 'Inspect'}
                </span>
              </div>

              {product.galleryImages.length > 1 && (
                <div className="flex gap-3">
                  {product.galleryImages.map((img) => (
                    <button
                      key={img}
                      onClick={() => setActiveImage(img)}
                      className={`w-20 aspect-[4/3] rounded overflow-hidden border-2 cursor-pointer ${
                        activeImage === img
                          ? 'border-stone-900 dark:border-stone-100'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>{product.computedLabels.join(' · ') || 'Atelier Collection'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Star className="w-3 h-3 fill-amber-600 text-amber-600" />
                    {product.ratingAverage} ({reviews.length || product.reviewCount})
                  </span>
                </div>

                <h2 className="font-display text-3xl font-semibold leading-tight">{product.name}</h2>

                <div className="flex items-baseline gap-3 pt-1">
                  <span className="text-2xl font-semibold font-mono-tabular">
                    {formatINR(unitPricePaise)}
                  </span>
                  {unitMrpPaise > unitPricePaise && (
                    <>
                      <span className="text-sm font-mono-tabular line-through text-stone-400">
                        {formatINR(unitMrpPaise)}
                      </span>
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Save {product.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Inclusive of 18% GST{product.activePromotionTitle ? ` · ${product.activePromotionTitle} applied` : ''}
                </p>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {product.description}
              </p>

              {/* Variant Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 dark:text-stone-300">
                    Finish &amp; Specification
                  </span>
                  <span
                    className={`font-mono-tabular ${
                      variantSoldOut
                        ? 'text-red-600 dark:text-red-400 font-medium'
                        : variantStock <= (selectedVariant?.lowStockThreshold ?? 5)
                          ? 'text-amber-700 dark:text-amber-400 font-medium'
                          : 'text-stone-500'
                    }`}
                  >
                    {isComingSoon
                      ? 'Scheduled Upcoming Release'
                      : variantSoldOut
                        ? 'Out of Stock'
                        : variantStock <= (selectedVariant?.lowStockThreshold ?? 5)
                          ? `Limited Stock — Only ${variantStock} left`
                          : `${variantStock} units in stock`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {product.variants.map((v) => {
                    const active = v.id === selectedVariant?.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQuantity(1);
                        }}
                        className={`flex items-center justify-between px-3.5 py-2.5 text-left text-xs rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-800/70'
                            : 'border-stone-200 dark:border-stone-700 hover:border-stone-400'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: v.colorHex }}
                          />
                          <span className="font-medium">{v.name}</span>
                        </div>
                        <span className="font-mono-tabular text-stone-500">
                          {v.availableStock > 0 ? `${v.availableStock} avail` : 'Sold out'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Purchase CTA */}
              <div className="flex items-center gap-3 pt-2">
                <div className="inline-flex items-center border border-stone-300 dark:border-stone-700 rounded-md">
                  <button
                    disabled={!canBuy || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 disabled:opacity-40 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-mono-tabular">{quantity}</span>
                  <button
                    disabled={!canBuy || quantity >= Math.max(1, variantStock)}
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, variantStock), q + 1))}
                    className="p-2.5 disabled:opacity-40 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  disabled={!canBuy}
                  onClick={() => {
                    if (selectedVariant) {
                      onAddToBag(product.id, selectedVariant.id, quantity);
                    }
                  }}
                  className={`flex-1 py-3 px-5 text-sm font-medium rounded-md transition-colors ${
                    canBuy
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white cursor-pointer'
                      : 'bg-stone-200 dark:bg-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {isComingSoon ? 'Coming Soon' : variantSoldOut ? 'Sold Out' : 'Add to Shopping Bag'}
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs pt-1">
                <button
                  onClick={() => onToggleWishlist(product.id)}
                  className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 cursor-pointer"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${wishlistIds.includes(product.id) ? 'fill-current text-amber-700' : ''}`}
                  />
                  {wishlistIds.includes(product.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}
                </button>
                <button
                  onClick={() => onToggleCompare(product.id)}
                  className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {compareIds.includes(product.id) ? 'In Comparison' : 'Compare'}
                </button>
              </div>

              {/* Technical Specifications */}
              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 grid grid-cols-1 gap-2 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Materials</span>
                  <span className="text-right font-medium">{product.materials}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Dimensions</span>
                  <span className="text-right font-mono-tabular">{product.dimensions}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Origin</span>
                  <span className="text-right">{product.origin}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Reviews */}
          <div className="pt-8 border-t border-stone-200 dark:border-stone-800 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-2xl font-semibold">Collector Reviews</h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-stone-500">No reviews recorded yet for this edition.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 border border-stone-200 dark:border-stone-800 rounded-lg space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{rev.userName}</span>
                        <span className="text-stone-500">{formatShortDate(rev.createdAt)}</span>
                      </div>
                      <div className="text-xs text-amber-700 dark:text-amber-400">
                        {'★'.repeat(rev.rating)} · {rev.verifiedPurchase ? 'Verified Buyer' : 'Collector'}
                      </div>
                      <div className="text-sm font-medium">{rev.title}</div>
                      <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="lg:col-span-5 space-y-3">
              <h4 className="text-sm font-semibold">Write a Review</h4>
              <div className="flex items-center gap-2 text-xs">
                <span>Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setReviewRating(star)}
                    className={`px-2 py-1 rounded border cursor-pointer ${
                      reviewRating === star
                        ? 'border-stone-900 dark:border-stone-100 font-semibold'
                        : 'border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {star}★
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline summary"
                required
                className="w-full px-3 py-2 text-xs bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share craftsmanship and material impressions..."
                rows={3}
                required
                className="w-full px-3 py-2 text-xs bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-4 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
              >
                {customer ? (submittingReview ? 'Submitting...' : 'Submit Review') : 'Sign In to Review'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
