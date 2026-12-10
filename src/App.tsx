import { useCallback, useEffect, useState } from 'react';
import { SLAboutPage } from './components/sl/SLAboutPage';
import { SLAdminDashboard } from './components/sl/SLAdminDashboard';
import { SLAuthModal } from './components/sl/SLAuthModal';
import { SLCartDrawer, SLPublicCoupon } from './components/sl/SLCartDrawer';
import { SLCheckoutModal } from './components/sl/SLCheckoutModal';
import { SLContactPage } from './components/sl/SLContactPage';
import { SLFooter } from './components/sl/SLFooter';
import { SLHomePage } from './components/sl/SLHomePage';
import { SLInfoPages } from './components/sl/SLInfoPages';
import { SLInvoiceModal } from './components/sl/SLInvoiceModal';
import { SLNavbar } from './components/sl/SLNavbar';
import { SLProductDetailModal } from './components/sl/SLProductDetailModal';
import { SLShopView } from './components/sl/SLShopView';
import { SLSupportChatWidget } from './components/sl/SLSupportChatWidget';
import {
  SLAboutContent,
  SLBanner,
  SLCartItem,
  SLCategory,
  SLContactContent,
  SLFooterContent,
  SLOrder,
  SLPage,
  SLProduct,
  SLStoreSettings,
  SLUser,
} from './types/slStore';

const VALID_PAGES: SLPage[] = [
  'home',
  'shop',
  'mens',
  'womens',
  'kids',
  'new-arrivals',
  'best-sellers',
  'about',
  'contact',
  'privacy',
  'terms',
  'returns',
  'shipping',
  'track',
  'admin',
];

const FALLBACK_ABOUT: SLAboutContent = {
  companyIntro: {
    heading: 'SL ENTERPRISES & Shauq Libaas',
    subtitle: 'Architectural Monochrome & Handcrafted South Asian Couture',
    description:
      'Contemporary menswear, womenswear, and kids festive silhouettes curated by SL Enterprises & Shauq Libaas.',
    imageUrl: '',
    published: true,
  },
  ourStory: { heading: 'Our Story', body: '', published: true },
  mission: { heading: 'Our Mission', body: '', published: true },
  vision: { heading: 'Our Vision', body: '', published: true },
  values: { heading: 'Our Core Values', items: [], published: true },
  whyChooseUs: { heading: 'Why Choose Us', items: [], published: true },
  productsServices: { heading: 'Products & Services', body: '', items: [], published: true },
  achievements: { heading: 'Milestones', items: [], published: true },
  team: { heading: 'Team', members: [], published: true },
  gallery: { heading: 'Studio Gallery', items: [], published: true },
  social: {
    heading: 'Connect',
    links: {
      instagram: 'https://www.instagram.com/shauq_libaas/',
      facebook: '',
      twitter: '',
      youtube: '',
      linkedin: '',
    },
    published: true,
  },
};

const FALLBACK_CONTACT: SLContactContent = {
  businessName: 'SL ENTERPRISES (Shauq Libaas)',
  phone: '+91 98201 44510',
  whatsapp: '+919820144510',
  email: 'care@slenterprises.in',
  address: 'Studio 14, Linking Road Apparel Enclave, Bandra West, Mumbai, Maharashtra 400050, India',
  googleMapsUrl: 'https://maps.google.com/?q=Bandra+West+Mumbai+400050',
  googleMapsQuery: 'Bandra West, Mumbai, Maharashtra 400050',
  workingHours: 'Monday – Saturday: 10:30 AM – 8:00 PM IST',
  socialLinks: {
    instagram: 'https://www.instagram.com/shauq_libaas/',
    facebook: '',
    twitter: '',
    youtube: '',
    linkedin: '',
  },
};

const FALLBACK_FOOTER: SLFooterContent = {
  logoUrl: '',
  logoText: 'SL ENTERPRISES',
  description: 'Contemporary menswear, womenswear, and kids couture curated with Shauq Libaas.',
  copyrightText: '© 2026 SL Enterprises. All rights reserved.',
  showAbout: true,
  showContact: true,
  showPrivacy: true,
  showTerms: true,
  showReturns: true,
  showShipping: true,
  socialLinks: {
    instagram: 'https://www.instagram.com/shauq_libaas/',
    facebook: '',
    twitter: '',
    youtube: '',
    linkedin: '',
  },
  shippingPolicyHeading: 'Shipping & Dispatch Policy',
  shippingPolicyBody: 'Insured pan-India dispatch within 24–48 business hours after UPI verification.',
};

function getInitialPage(): SLPage {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('portal') === 'owner') return 'admin';
    const param = params.get('page') as SLPage | null;
    if (param && VALID_PAGES.includes(param)) return param;
  } catch {
    // ignore URL errors
  }
  return 'home';
}

export default function App() {
  const [page, setPage] = useState<SLPage>(getInitialPage);
  const [darkMode, setDarkMode] = useState(false);
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<SLProduct[]>([]);
  const [categories, setCategories] = useState<SLCategory[]>([]);
  const [coupons, setCoupons] = useState<SLPublicCoupon[]>([]);
  const [settings, setSettings] = useState<SLStoreSettings | null>(null);
  const [aboutContent, setAboutContent] = useState<SLAboutContent>(FALLBACK_ABOUT);
  const [contactContent, setContactContent] = useState<SLContactContent>(FALLBACK_CONTACT);
  const [footerContent, setFooterContent] = useState<SLFooterContent>(FALLBACK_FOOTER);
  const [banners, setBanners] = useState<SLBanner[]>([]);

  // Auth tokens kept strictly in React state memory
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<SLUser | null>(null);

  const [cart, setCart] = useState<SLCartItem[]>(() => {
    try {
      const raw = localStorage.getItem('sl_enterprises_bag_v1');
      return raw ? (JSON.parse(raw) as SLCartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [guestWishlist, setGuestWishlist] = useState<number[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPaise: number } | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<SLProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<SLOrder | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('sl_enterprises_bag_v1', JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const navigate = useCallback((nextPage: SLPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setCoupons(data.coupons || []);
      if (data.settings) setSettings(data.settings);
      if (data.aboutContent) setAboutContent(data.aboutContent);
      if (data.contactContent) setContactContent(data.contactContent);
      if (data.footerContent) setFooterContent(data.footerContent);
      if (Array.isArray(data.banners)) setBanners(data.banners);
    } catch {
      notify('Unable to load storefront catalog.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const activeWishlist = user ? user.wishlistProductIds : guestWishlist;

  const handleToggleWishlist = async (productId: number) => {
    if (user && authToken) {
      const res = await fetch('/api/auth/wishlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser({ ...user, wishlistProductIds: data.wishlistProductIds });
        notify('Wishlist updated.');
      }
      return;
    }
    setGuestWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    notify('Saved to session wishlist.');
  };

  const handleSelectProduct = (product: SLProduct) => {
    setSelectedProduct(product);
    setRecentlyViewedIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 8));
  };

  const handleAddToBag = (productId: number, variantId: number, quantity = 1) => {
    const product = products.find((p) => p.id === productId);
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !variant || variant.stockQuantity <= 0) {
      notify('Selected size or color variant is currently sold out.', 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId && i.variantId === variantId);
      if (existing) {
        const nextQty = Math.min(variant.stockQuantity, existing.quantity + quantity);
        return prev.map((i) =>
          i.productId === productId && i.variantId === variantId ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { productId, variantId, quantity: Math.min(variant.stockQuantity, quantity) }];
    });
    setSelectedProduct(null);
    setCartOpen(true);
    notify(`Added ${product.name} to bag.`);
  };

  const handleQuickAdd = (product: SLProduct) => {
    const firstAvail = product.variants.find((v) => v.stockQuantity > 0) || product.variants[0];
    if (!firstAvail) return;
    handleAddToBag(product.id, firstAvail.id, 1);
  };

  const handleUpdateQty = (productId: number, variantId: number, delta: number) => {
    const product = products.find((p) => p.id === productId);
    const variant = product?.variants.find((v) => v.id === variantId);
    const maxQty = variant?.stockQuantity ?? 1;

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.variantId !== variantId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(maxQty, next) };
        })
        .filter((x): x is SLCartItem => Boolean(x))
    );
  };

  const handleRemoveItem = (productId: number, variantId: number) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
  };

  const bagCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const isShopPage =
    page === 'shop' ||
    page === 'mens' ||
    page === 'womens' ||
    page === 'kids' ||
    page === 'new-arrivals' ||
    page === 'best-sellers';

  const isInfoPage =
    page === 'track' ||
    page === 'privacy' ||
    page === 'terms' ||
    page === 'returns' ||
    page === 'shipping';

  return (
    <div className="relative min-h-screen flex flex-col bg-[#EDEBE5] dark:bg-[#090A0D] text-[#141413] dark:text-[#F4F3EF] transition-colors">
      {/* Subtle monochrome ambient depth orbs for glassmorphism translucency */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full bg-stone-300/60 dark:bg-zinc-800/45 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-[520px] w-[520px] rounded-full bg-amber-100/45 dark:bg-stone-800/30 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-[420px] w-[420px] rounded-full bg-stone-400/35 dark:bg-zinc-900/60 blur-3xl" />
      </div>

      <SLNavbar
        activePage={page}
        onNavigate={navigate}
        bagCount={bagCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => {
          navigate('shop');
          setFocusSearchTrigger((n) => n + 1);
        }}
        onOpenAuth={() => setAuthOpen(true)}
        user={user}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] rounded-2xl glass-panel animate-pulse"
              />
            ))}
          </div>
        ) : page === 'home' ? (
          <SLHomePage
            products={products}
            settings={settings}
            banners={banners}
            wishlistIds={activeWishlist}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={handleQuickAdd}
            onNavigate={navigate}
          />
        ) : isShopPage ? (
          <SLShopView
            mode={page}
            products={products}
            categories={categories}
            wishlistIds={activeWishlist}
            recentlyViewedIds={recentlyViewedIds}
            focusSearchTrigger={focusSearchTrigger}
            onNavigate={navigate}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={handleQuickAdd}
          />
        ) : page === 'about' ? (
          <SLAboutPage about={aboutContent} onNavigate={navigate} />
        ) : page === 'contact' ? (
          <SLContactPage contact={contactContent} settings={settings} onNotify={notify} />
        ) : isInfoPage ? (
          <SLInfoPages
            page={page}
            settings={settings}
            footer={footerContent}
            authToken={authToken}
            onOpenInvoice={(ord) => setInvoiceOrder(ord)}
          />
        ) : (
          <SLAdminDashboard
            customerToken={authToken}
            customerRole={user?.role}
            onExitToStore={() => navigate('home')}
            onStoreCatalogChanged={() => void loadBootstrap()}
            onNotify={notify}
          />
        )}
      </main>

      {page !== 'admin' && <SLSupportChatWidget user={user} onNotify={notify} />}

      <SLFooter footer={footerContent} settings={settings} onNavigate={navigate} />

      {selectedProduct && (
        <SLProductDetailModal
          product={selectedProduct}
          wishlistIds={activeWishlist}
          whatsappNumber={contactContent.whatsapp || settings?.whatsappNumber || '+919820144510'}
          user={user}
          authToken={authToken}
          onClose={() => setSelectedProduct(null)}
          onAddToBag={handleAddToBag}
          onToggleWishlist={handleToggleWishlist}
          onSelectProduct={handleSelectProduct}
          onRequireLogin={() => {
            setSelectedProduct(null);
            setAuthOpen(true);
          }}
          onNotify={notify}
        />
      )}

      <SLCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        coupons={coupons}
        settings={settings}
        user={user}
        appliedCoupon={appliedCoupon}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onApplyCoupon={setAppliedCoupon}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
        onNotify={notify}
      />

      <SLCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        couponCode={appliedCoupon?.code}
        user={user}
        authToken={authToken}
        onOrderCreated={() => {
          setCart([]);
          setAppliedCoupon(null);
          void loadBootstrap();
        }}
        onOpenInvoice={(ord) => {
          setCheckoutOpen(false);
          setInvoiceOrder(ord);
        }}
        onNotify={notify}
      />

      <SLAuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        authToken={authToken}
        products={products}
        onAuthSuccess={(token, authenticatedUser) => {
          setAuthToken(token);
          setUser(authenticatedUser);
        }}
        onLogout={() => {
          setAuthToken(null);
          setUser(null);
          notify('Signed out.');
        }}
        onOpenInvoice={(ord) => {
          setAuthOpen(false);
          setInvoiceOrder(ord);
        }}
        onSelectProduct={handleSelectProduct}
        onOpenAdmin={() => navigate('admin')}
        onNotify={notify}
      />

      {invoiceOrder && (
        <SLInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-xs font-medium backdrop-blur-xl no-print ${
            toast.type === 'error'
              ? 'bg-red-950/85 text-red-50 border border-red-400/30 shadow-xl'
              : 'glass-modal text-stone-950 dark:text-stone-50'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
