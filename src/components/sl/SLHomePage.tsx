import { ArrowRight, CheckCircle2, Instagram, ShieldCheck, Truck } from 'lucide-react';
import { SLBanner, SLPage, SLProduct, SLStoreSettings } from '../../types/slStore';
import { SLProductCard } from './SLProductCard';

interface SLHomePageProps {
  products: SLProduct[];
  settings: SLStoreSettings | null;
  banners?: SLBanner[];
  wishlistIds: number[];
  onToggleWishlist: (id: number) => void;
  onSelectProduct: (product: SLProduct) => void;
  onQuickAdd: (product: SLProduct) => void;
  onNavigate: (page: SLPage) => void;
}

export function SLHomePage({
  products,
  settings,
  banners = [],
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onNavigate,
}: SLHomePageProps) {
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 3);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 3);
  const activeBanners = banners.filter((b) => b.active);

  return (
    <div>
      {/* Announcement Bar */}
      <div className="bg-stone-950/85 dark:bg-black/75 backdrop-blur-md text-stone-100 text-[11px] tracking-wide py-2 px-4 text-center border-b border-white/10">
        {settings?.announcementText ||
          'SL Clothing Drop · Every Oversized Tee ₹799 · Verified UPI (bulkundeatharv@oksbi)'}
      </div>

      {/* Editorial Fashion Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="glass-panel rounded-3xl p-8 sm:p-12 lg:p-14 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
              <span>SL Enterprises · SL Clothing</span>
              <a
                href="https://www.instagram.com/shauq_libaas/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-stone-900 dark:text-stone-100 underline underline-offset-4"
              >
                <Instagram className="w-3.5 h-3.5" />
                @shauq_libaas
              </a>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-tight text-stone-950 dark:text-stone-50 leading-[1.06] text-balance">
              {settings?.heroTitle || 'Celestial Star Oversized Drop.'}
            </h1>

            <p className="text-base sm:text-lg text-stone-600 dark:text-stone-400 max-w-xl leading-relaxed">
              {settings?.heroSubtitle ||
                '240 GSM heavyweight drop-shoulder streetwear tees curated by SL Clothing · Flat ₹799 across all 6 studio colorways.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-sm font-medium rounded-xl hover:opacity-90 cursor-pointer shadow-sm"
              >
                Shop All Collections
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('new-arrivals')}
                className="px-5 py-3 glass-subtle text-sm font-medium rounded-xl hover:bg-white/75 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                New Arrivals
              </button>
              <button
                type="button"
                onClick={() => onNavigate('best-sellers')}
                className="px-5 py-3 glass-subtle text-sm font-medium rounded-xl hover:bg-white/75 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                Best Sellers
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { page: 'mens' as SLPage, title: "Men's Edit", sub: 'Oversized & Washed' },
              { page: 'womens' as SLPage, title: "Women's Edit", sub: 'Earth & Ivory Tees' },
              { page: 'new-arrivals' as SLPage, title: '₹799 Drop', sub: 'All 6 Colorways' },
              { page: 'track' as SLPage, title: 'Track Order', sub: 'Live Dispatch & GST' },
            ].map((tile) => (
              <button
                key={tile.page}
                type="button"
                onClick={() => onNavigate(tile.page)}
                className="p-6 text-left glass-subtle rounded-2xl hover:bg-white/75 dark:hover:bg-white/10 transition-all cursor-pointer group"
              >
                <div className="text-[11px] uppercase tracking-widest text-stone-500">Explore</div>
                <div className="mt-2 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50 group-hover:underline">
                  {tile.title}
                </div>
                <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">{tile.sub}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {activeBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            {activeBanners.map((b) => (
              <div
                key={b.id}
                className="glass-panel rounded-2xl overflow-hidden grid sm:grid-cols-12 items-center"
              >
                {b.imageUrl && (
                  <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto sm:h-full overflow-hidden">
                    <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className={`${b.imageUrl ? 'sm:col-span-7' : 'sm:col-span-12'} p-6 space-y-2.5`}>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-stone-500">{b.kicker}</div>
                  <h3 className="font-display text-2xl font-semibold">{b.title}</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{b.subtitle}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate(b.targetPage || 'shop')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-xl cursor-pointer"
                  >
                    {b.ctaLabel || 'Explore'} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Curated Wardrobe</div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
              Featured Editions
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-xs font-medium underline underline-offset-4 cursor-pointer"
          >
            View All Garments ({products.length})
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((product) => (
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
      </section>

      {/* New Arrivals & Best Sellers Split */}
      <section className="border-t border-black/10 dark:border-white/10 bg-white/30 dark:bg-black/25 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          <div className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Just Landed</div>
                <h2 className="font-display text-3xl font-semibold mt-1">New Arrivals</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('new-arrivals')}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
              >
                Explore New Arrivals
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {newArrivals.map((product) => (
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
          </div>

          <div className="space-y-6 pt-6 border-t border-black/10 dark:border-white/10">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Signature Cuts</div>
                <h2 className="font-display text-3xl font-semibold mt-1">Best Sellers</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('best-sellers')}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
              >
                View Best Sellers
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestSellers.map((product) => (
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
          </div>
        </div>
      </section>

      {/* Brand & Payment Assurance Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid md:grid-cols-3 gap-6 text-xs">
        <div className="p-6 glass-panel rounded-2xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-stone-900 dark:text-stone-100 shrink-0" />
          <div>
            <div className="font-semibold text-sm">Verified UPI &amp; Bank Reconciliation</div>
            <p className="text-stone-500 dark:text-stone-400 mt-1">
              Direct dynamic UPI QR checkout to{' '}
              <span className="font-mono-tabular text-stone-900 dark:text-stone-200">
                {settings?.upiId || 'bulkundeatharv@oksbi'}
              </span>{' '}
              with strict manual UTR verification.
            </p>
          </div>
        </div>
        <div className="p-6 glass-panel rounded-2xl flex items-start gap-3">
          <Truck className="w-5 h-5 text-stone-900 dark:text-stone-100 shrink-0" />
          <div>
            <div className="font-semibold text-sm">Insured Pan-India Dispatch</div>
            <p className="text-stone-500 dark:text-stone-400 mt-1">
              Same-day dispatch on confirmed orders with BlueDart / Delhivery airwaybill tracking and GST tax invoice.
            </p>
          </div>
        </div>
        <div className="p-6 glass-panel rounded-2xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-stone-900 dark:text-stone-100 shrink-0" />
          <div>
            <div className="font-semibold text-sm">14-Day Tailored Exchange &amp; Returns</div>
            <p className="text-stone-500 dark:text-stone-400 mt-1">
              Hassle-free size exchanges and verified refunds handled directly by SL Enterprises concierge.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
