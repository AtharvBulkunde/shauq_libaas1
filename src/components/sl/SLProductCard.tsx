import { Heart, ShoppingBag } from 'lucide-react';
import { SLProduct } from '../../types/slStore';
import { formatINR } from '../../utils/format';
import { FashionGarmentVisual } from './FashionGarmentVisual';

interface SLProductCardProps {
  product: SLProduct;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onSelect: (product: SLProduct) => void;
  onQuickAdd: (product: SLProduct) => void;
}

export function SLProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelect,
  onQuickAdd,
}: SLProductCardProps) {
  const firstVariant = product.variants.find((v) => v.stockQuantity > 0) || product.variants[0];
  const accentHex = firstVariant?.colorHex || '#141413';

  return (
    <article className="group flex flex-col glass-panel rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/5] bg-stone-200/40 dark:bg-white/[0.03] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full block text-left cursor-pointer"
        >
          {product.images && product.images.length > 0 && product.images[0].url ? (
            <>
              <img
                src={product.images[0].url}
                alt={product.images[0].altText || product.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              {product.images[1]?.url && (
                <img
                  src={product.images[1].url}
                  alt={product.images[1].altText || `${product.name} back`}
                  className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <FashionGarmentVisual
              motif={product.visualMotif}
              title={product.name}
              accentHex={accentHex}
              className="transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/75 dark:bg-black/55 backdrop-blur-md border border-white/60 dark:border-white/15 text-stone-700 dark:text-stone-200 hover:text-stone-950 dark:hover:text-white cursor-pointer transition-colors"
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {product.isSoldOut && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-stone-950/85 backdrop-blur-md text-white text-[10px] font-medium uppercase tracking-wider rounded-md">
            Sold Out
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
            {product.categoryName} · {product.fabric}
          </div>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="mt-1 text-left font-display text-xl font-semibold text-stone-950 dark:text-stone-50 leading-snug hover:underline cursor-pointer"
          >
            {product.name}
          </button>
          <div className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400 font-mono-tabular">
            {product.sizes.join(' / ')} · {product.ratingAverage} ★ ({product.reviewCount})
          </div>
        </div>

        <div className="pt-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-tabular text-sm font-semibold text-stone-950 dark:text-stone-50">
                {formatINR(product.sellingPricePaise)}
              </span>
              {product.discountPercent > 0 && (
                <span className="font-mono-tabular text-xs text-stone-400 line-through">
                  {formatINR(product.originalPricePaise)}
                </span>
              )}
            </div>
            {product.discountPercent > 0 && (
              <div className="text-[11px] font-mono-tabular text-stone-600 dark:text-stone-400">
                {product.discountPercent}% OFF
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.isSoldOut}
            onClick={() => onQuickAdd(product)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-opacity shrink-0 ${
              product.isSoldOut
                ? 'bg-stone-200/70 dark:bg-white/10 text-stone-500 cursor-not-allowed'
                : 'bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 hover:opacity-90 cursor-pointer'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.isSoldOut ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
