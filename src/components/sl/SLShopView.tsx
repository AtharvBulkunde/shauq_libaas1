import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SLCategory, SLPage, SLProduct } from '../../types/slStore';
import { formatINR } from '../../utils/format';
import { SLProductCard } from './SLProductCard';

interface SLShopViewProps {
  mode: Extract<SLPage, 'shop' | 'mens' | 'womens' | 'kids' | 'new-arrivals' | 'best-sellers'>;
  products: SLProduct[];
  categories: SLCategory[];
  wishlistIds: number[];
  recentlyViewedIds: number[];
  focusSearchTrigger: number;
  onNavigate: (page: SLPage) => void;
  onToggleWishlist: (id: number) => void;
  onSelectProduct: (product: SLProduct) => void;
  onQuickAdd: (product: SLProduct) => void;
}

const MODE_TITLES: Record<SLShopViewProps['mode'], { title: string; subtitle: string }> = {
  shop: {
    title: 'All Clothing & Couture',
    subtitle: 'Complete SL Enterprises & Shauq Libaas catalog across men, women, and kids.',
  },
  mens: {
    title: "Men's Clothing",
    subtitle: 'Raw silk bandhgalas, handloom Belgian linen kurtas, and architectural overshirts.',
  },
  womens: {
    title: "Women's Clothing",
    subtitle: 'Draped silk organza ensembles, tailored wool coats, and monochrome pleated co-ords.',
  },
  kids: {
    title: "Kids' Clothing",
    subtitle: 'Breathable festive sets and GOTS-certified organic cotton silhouettes.',
  },
  'new-arrivals': {
    title: 'New Arrivals',
    subtitle: 'Latest seasonal releases tailored in numbered studio runs.',
  },
  'best-sellers': {
    title: 'Best Sellers',
    subtitle: 'Most sought-after silhouettes verified by customer reviews.',
  },
};

export function SLShopView({
  mode,
  products,
  categories,
  wishlistIds,
  recentlyViewedIds,
  focusSearchTrigger,
  onNavigate,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: SLShopViewProps) {
  const [query, setQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPricePaise, setMaxPricePaise] = useState<number>(500000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      searchRef.current?.focus();
    }
  }, [focusSearchTrigger]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [products]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.colors.forEach((c) => set.add(c)));
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (mode === 'mens' && p.categorySlug !== 'mens') return false;
      if (mode === 'womens' && p.categorySlug !== 'womens') return false;
      if (mode === 'kids' && p.categorySlug !== 'kids') return false;
      if (mode === 'new-arrivals' && !p.isNewArrival) return false;
      if (mode === 'best-sellers' && !p.isBestSeller) return false;
      if (inStockOnly && p.isSoldOut) return false;
      if (p.sellingPricePaise > maxPricePaise) return false;
      if (selectedSize !== 'all' && !p.sizes.includes(selectedSize)) return false;
      if (selectedColor !== 'all' && !p.colors.includes(selectedColor)) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.name} ${p.description} ${p.fabric} ${p.categoryName} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.sellingPricePaise - b.sellingPricePaise);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.sellingPricePaise - a.sellingPricePaise);
    } else if (sortBy === 'discount') {
      list = [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    } else {
      list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return list;
  }, [products, mode, inStockOnly, maxPricePaise, selectedSize, selectedColor, query, sortBy]);

  const recentProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is SLProduct => Boolean(p)),
    [recentlyViewedIds, products]
  );

  const resetFilters = () => {
    setQuery('');
    setSelectedSize('all');
    setSelectedColor('all');
    setInStockOnly(false);
    setMaxPricePaise(500000);
    setSortBy('featured');
  };

  const heading = MODE_TITLES[mode];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-6">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-stone-500">SL Enterprises Catalog</div>
          <h1 className="font-display text-4xl font-semibold mt-1">{heading.title}</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">{heading.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'shop' as SLPage, label: 'All' },
            { id: 'mens' as SLPage, label: 'Men' },
            { id: 'womens' as SLPage, label: 'Women' },
            { id: 'kids' as SLPage, label: 'Kids' },
            { id: 'new-arrivals' as SLPage, label: 'New Arrivals' },
            { id: 'best-sellers' as SLPage, label: 'Best Sellers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`px-3.5 py-2 rounded-xl transition-colors cursor-pointer ${
                mode === tab.id
                  ? 'bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 font-medium shadow-sm'
                  : 'glass-subtle text-stone-600 dark:text-stone-300 hover:bg-white/75 dark:hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="grid md:grid-cols-12 gap-3 p-4 glass-panel rounded-2xl text-xs">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${categories.map((c) => c.name.split("'")[0]).join(', ')}...`}
            className="w-full pl-9 pr-3 py-2 text-sm glass-input rounded-xl"
          />
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by size"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full px-3 py-2 text-sm glass-input rounded-xl"
          >
            <option value="all">All Sizes</option>
            {allSizes.map((s) => (
              <option key={s} value={s}>
                Size {s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by color"
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="w-full px-3 py-2 text-sm glass-input rounded-xl"
          >
            <option value="all">All Colors</option>
            {allColors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Sort garments"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-full px-3 py-2 text-sm glass-input rounded-xl"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>

        <div className="md:col-span-2 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-stone-950"
            />
            <span>In Stock</span>
          </label>
          <button
            type="button"
            onClick={resetFilters}
            title="Reset filters"
            className="p-2 glass-subtle rounded-lg hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="text-stone-500">Max Price:</span>
            <input
              type="range"
              min={30000}
              max={500000}
              step={10000}
              value={maxPricePaise}
              onChange={(e) => setMaxPricePaise(Number(e.target.value))}
              className="w-40 accent-stone-950 dark:accent-stone-100"
            />
            <span className="font-mono-tabular font-medium">{formatINR(maxPricePaise)}</span>
          </div>
          <span className="font-mono-tabular text-stone-500">
            Showing {filtered.length} of {products.length} garments
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center glass-panel rounded-2xl space-y-3">
          <p className="font-display text-2xl">No garments match these filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-medium bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((product) => (
            <SLProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}

      {/* Recently Viewed Strip */}
      {recentProducts.length > 0 && (
        <section className="pt-8 border-t border-black/10 dark:border-white/10 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Recently Viewed</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
            {recentProducts.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProduct(p)}
                className="p-3.5 text-left glass-panel rounded-2xl hover:-translate-y-0.5 transition-transform cursor-pointer"
              >
                <div className="text-[11px] text-stone-500">{p.categoryName}</div>
                <div className="font-semibold text-sm mt-0.5 truncate">{p.name}</div>
                <div className="font-mono-tabular text-xs mt-1">{formatINR(p.sellingPricePaise)}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
