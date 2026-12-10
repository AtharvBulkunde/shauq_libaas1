import { Heart } from 'lucide-react';
import { ProductItem } from '../types/store';
import { formatINR } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: ProductItem;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: ProductItem) => void;
  onQuickAdd: (product: ProductItem) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: ProductCardProps) {
  const isComingSoon = product.computedLabels.includes('COMING SOON');
  const primaryLabel = product.computedLabels[0];
  const defaultVariant = product.variants[0];
  const canPurchase =
    !product.isSoldOut &&
    !isComingSoon &&
    Boolean(defaultVariant) &&
    (defaultVariant.availableStock > 0 || defaultVariant.backordersEnabled);

  return (
    <article className="group flex flex-col bg-white dark:bg-[#16181D] border border-stone-200/80 dark:border-stone-800/80 rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] bg-[#F1EFEB] dark:bg-[#1B1E24] overflow-hidden">
        <button
          onClick={() => onSelectProduct(product)}
          className="w-full h-full block text-left cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <ProductVisual
            imageUrl={product.imageUrl}
            visualKind={product.visualKind}
            alt={product.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {primaryLabel && (
          <span
            className={`absolute top-3 left-3 px-2 py-0.5 text-[11px] font-medium tracking-wide rounded-sm ${
              primaryLabel === 'SOLD OUT'
                ? 'bg-stone-900/90 text-white dark:bg-stone-100/90 dark:text-stone-900'
                : primaryLabel === 'LIMITED STOCK'
                  ? 'bg-amber-900/90 text-amber-50'
                  : 'bg-white/90 dark:bg-stone-900/90 text-stone-900 dark:text-stone-100'
            }`}
          >
            {primaryLabel}
          </span>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-md bg-white/85 dark:bg-stone-900/85 text-stone-700 dark:text-stone-200 hover:text-amber-700 dark:hover:text-amber-400 transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-amber-700 dark:text-amber-400' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryName}</span>
          </div>

          <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 leading-snug">
            <button
              onClick={() => onSelectProduct(product)}
              className="text-left hover:underline underline-offset-4 cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold font-mono-tabular text-stone-900 dark:text-stone-100">
              {formatINR(product.effectiveSellingPaise)}
            </span>
            {product.mrpPaise > product.effectiveSellingPaise && (
              <span className="text-xs font-mono-tabular line-through text-stone-400">
                {formatINR(product.mrpPaise)}
              </span>
            )}
          </div>

          <button
            disabled={!canPurchase}
            onClick={() => onQuickAdd(product)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              canPurchase
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white cursor-pointer'
                : 'bg-stone-200 dark:bg-stone-800 text-stone-500 dark:text-stone-500 cursor-not-allowed'
            }`}
          >
            {isComingSoon ? 'Coming Soon' : product.isSoldOut ? 'Sold Out' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
}
