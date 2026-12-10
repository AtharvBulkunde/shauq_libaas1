import { ArrowLeftRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CategoryItem, ProductItem } from '../types/store';
import { formatINR } from '../utils/format';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: ProductItem[];
  categories: CategoryItem[];
  wishlistIds: string[];
  recentlyViewedIds: string[];
  compareIds: string[];
  initialSearch?: string;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: ProductItem) => void;
  onQuickAdd: (product: ProductItem) => void;
  onToggleCompare: (productId: string) => void;
}

export function CatalogView({
  products,
  categories,
  wishlistIds,
  recentlyViewedIds,
  compareIds,
  initialSearch = '',
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onToggleCompare,
}: CatalogViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [categorySlug, setCategorySlug] = useState('all');
  const [availability, setAvailability] = useState<'all' | 'in_stock' | 'limited' | 'sold_out'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [showCompareModal, setShowCompareModal] = useState(false);

  const filtered = useMemo(() => {
    let list = [...products];
    if (categorySlug !== 'all') {
      const cat = categories.find((c) => c.slug === categorySlug);
      if (cat) list = list.filter((p) => p.categoryId === cat.id);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (availability === 'in_stock') {
      list = list.filter((p) => !p.isSoldOut && !p.computedLabels.includes('COMING SOON'));
    } else if (availability === 'limited') {
      list = list.filter((p) => p.isLowStock);
    } else if (availability === 'sold_out') {
      list = list.filter((p) => p.isSoldOut);
    }

    if (sortBy === 'price_asc') {
      list.sort((a, b) => a.effectiveSellingPaise - b.effectiveSellingPaise);
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => b.effectiveSellingPaise - a.effectiveSellingPaise);
    } else if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return list;
  }, [products, categories, categorySlug, search, availability, sortBy]);

  const compareProducts = useMemo(
    () => products.filter((p) => compareIds.includes(p.id)),
    [products, compareIds]
  );

  const recentlyViewed = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is ProductItem => Boolean(p))
        .slice(0, 4),
    [recentlyViewedIds, products]
  );

  const searchSuggestions = useMemo(() => {
    if (!search.trim() || search.trim().length < 2) return [];
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q))
      .slice(0, 4);
  }, [search, products]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
            Complete Collection
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Filter by discipline, live stock status, or search by material and SKU.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search objects, materials, SKU..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-white dark:bg-[#16181D] border border-stone-300 dark:border-stone-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-700"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {searchSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-md shadow-lg divide-y divide-stone-100 dark:divide-stone-800">
              {searchSuggestions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    onSelectProduct(s);
                    setSearch('');
                  }}
                  className="w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-stone-50 dark:hover:bg-stone-800/60"
                >
                  <span className="font-medium truncate">{s.name}</span>
                  <span className="font-mono-tabular text-stone-500 ml-2 shrink-0">
                    {formatINR(s.effectiveSellingPaise)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE6] dark:bg-[#191C22] rounded-lg">
          <button
            onClick={() => setCategorySlug('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              categorySlug === 'all'
                ? 'bg-white dark:bg-[#262932] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategorySlug(cat.slug)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                categorySlug === cat.slug
                  ? 'bg-white dark:bg-[#262932] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Availability filter"
            value={availability}
            onChange={(e) => setAvailability(e.target.value as typeof availability)}
            className="px-3 py-1.5 text-xs bg-white dark:bg-[#16181D] border border-stone-300 dark:border-stone-700 rounded-md"
          >
            <option value="all">All Availability</option>
            <option value="in_stock">In Stock Only</option>
            <option value="limited">Limited Stock</option>
            <option value="sold_out">Sold Out Archive</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-1.5 text-xs bg-white dark:bg-[#16181D] border border-stone-300 dark:border-stone-700 rounded-md"
          >
            <option value="featured">Featured Order</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>

          {compareProducts.length > 0 && (
            <button
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-800 text-white rounded-md hover:bg-amber-900 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Compare ({compareProducts.length})
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-stone-300 dark:border-stone-700 rounded-lg space-y-3">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            No products matched your selected filters.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategorySlug('all');
              setAvailability('all');
            }}
            className="px-4 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onSelectProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <div className="pt-8 border-t border-stone-200 dark:border-stone-800 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recentlyViewed.map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className="p-3 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-md text-left hover:border-stone-400 transition-colors cursor-pointer"
              >
                <div className="text-xs text-stone-500 truncate">{item.brand}</div>
                <div className="text-sm font-medium truncate mt-0.5">{item.name}</div>
                <div className="text-xs font-mono-tabular mt-1 text-stone-700 dark:text-stone-300">
                  {formatINR(item.effectiveSellingPaise)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Product Comparison Modal */}
      {showCompareModal && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
              <h3 className="font-display text-2xl font-semibold">Side-by-Side Specification Comparison</h3>
              <button onClick={() => setShowCompareModal(false)} className="p-1 text-stone-500 hover:text-stone-900">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-stone-800">
                    <th className="py-2 pr-4 text-stone-500 font-medium">Attribute</th>
                    {compareProducts.map((p) => (
                      <th key={p.id} className="py-2 px-3 font-semibold text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span>{p.name}</span>
                          <button
                            onClick={() => onToggleCompare(p.id)}
                            className="text-xs text-stone-400 hover:text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  <tr>
                    <td className="py-2.5 pr-4 text-stone-500">Price</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-mono-tabular font-semibold">
                        {formatINR(p.effectiveSellingPaise)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-stone-500">Materials</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.materials}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-stone-500">Dimensions</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-mono-tabular">
                        {p.dimensions}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-stone-500">Origin</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.origin}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-stone-500">Stock</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-mono-tabular">
                        {p.isSoldOut ? 'Sold Out' : `${p.totalAvailableStock} available`}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
