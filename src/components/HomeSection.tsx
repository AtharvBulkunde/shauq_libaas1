import { ArrowRight, ShieldCheck, Truck, FileText } from 'lucide-react';
import { ProductItem, PromotionItem } from '../types/store';
import { LanguageCode, TRANSLATIONS } from '../utils/format';
import { ProductCard } from './ProductCard';

interface HomeSectionProps {
  products: ProductItem[];
  promotions: PromotionItem[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: ProductItem) => void;
  onQuickAdd: (product: ProductItem) => void;
  onExploreCatalog: () => void;
  onTrackOrder: () => void;
  lang: LanguageCode;
}

export function HomeSection({
  products,
  promotions,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onExploreCatalog,
  onTrackOrder,
  lang,
}: HomeSectionProps) {
  const t = TRANSLATIONS[lang];
  const featured = products.slice(0, 6);
  const activePromo = promotions[0];

  return (
    <div className="space-y-20 pb-20">
      {/* Section 1: Architectural Hero Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activePromo && (
          <div className="mb-6 py-2 px-4 bg-[#EFECE6] dark:bg-[#191C22] border border-stone-200 dark:border-stone-800 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs text-stone-700 dark:text-stone-300">
            <span>
              <strong className="font-semibold text-stone-900 dark:text-stone-100">
                {activePromo.title}
              </strong>{' '}
              — {activePromo.description}
            </span>
            <span className="font-mono-tabular text-stone-500 dark:text-stone-400">
              Code: ATELIER10 · Complimentary shipping above ₹10,000
            </span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6 py-4">
            <div className="text-xs font-medium tracking-wider uppercase text-amber-800 dark:text-amber-400">
              {t.heroKicker}
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.08] text-stone-900 dark:text-stone-100"
              style={{ textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-lg">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md hover:bg-stone-800 dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.exploreCta}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onTrackOrder}
                className="px-5 py-3 text-sm font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                Track Shipment
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-lg overflow-hidden bg-[#ECE9E2] dark:bg-[#191C22] aspect-[16/9] lg:aspect-auto lg:min-h-[440px]">
            <img
              src="/src/assets/images/hero_atelier_collection_1796720033444.jpg"
              alt="Vespera Atelier sunlit architectural gallery showcasing travertine lamp, brass vessel, and stoneware carafe"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/70 via-black/30 to-transparent text-white flex items-end justify-between gap-4">
              <div>
                <div className="text-xs text-stone-200">Studio Installation · Mumbai</div>
                <div className="text-sm font-medium mt-0.5">
                  Monolith Lamp · Octa Brass Vessel · Kuro Stoneware
                </div>
              </div>
              <span className="font-mono-tabular text-xs text-stone-200 whitespace-nowrap">
                Edition 04 / 2026
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h2 className="font-display text-3xl font-semibold text-stone-900 dark:text-stone-100">
              {t.featuredHeading}
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Live atelier inventory with per-variant stock and transparent GST-inclusive INR pricing.
            </p>
          </div>
          <button
            onClick={onExploreCatalog}
            className="text-sm font-medium text-stone-900 dark:text-stone-100 underline underline-offset-4 hover:opacity-75 cursor-pointer whitespace-nowrap"
          >
            View Complete Catalog ({products.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {featured.map((product) => (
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
      </section>

      {/* Section 3: Provenance, Security & Collector Assurance */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-6 border-t border-stone-200 dark:border-stone-800 pt-12">
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-amber-800 dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Verified Razorpay Payments
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Every transaction is calculated server-side in integer paise and verified with HMAC-SHA256 signatures across UPI, Cards, and Netbanking.
            </p>
          </div>
          <div className="space-y-2">
            <Truck className="w-5 h-5 text-amber-800 dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Insured Crate Dispatch
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Complimentary insured courier across India for orders above ₹10,000, with real-time airway bill tracking and 14-day return support.
            </p>
          </div>
          <div className="space-y-2">
            <FileText className="w-5 h-5 text-amber-800 dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Instant GST Tax Invoicing
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Every confirmed purchase generates a compliant itemized GST invoice ready for immediate download or print from your account.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
