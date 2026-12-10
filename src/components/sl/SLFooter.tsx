import { Facebook, Instagram, Linkedin, Twitter, Youtube } from 'lucide-react';
import { SLFooterContent, SLPage, SLStoreSettings } from '../../types/slStore';

interface SLFooterProps {
  footer: SLFooterContent;
  settings: SLStoreSettings | null;
  onNavigate: (page: SLPage) => void;
}

function safeHref(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return '';
}

export function SLFooter({ footer, settings, onNavigate }: SLFooterProps) {
  const socialIcons = [
    { label: 'Instagram', url: safeHref(footer.socialLinks.instagram), icon: Instagram },
    { label: 'Facebook', url: safeHref(footer.socialLinks.facebook), icon: Facebook },
    { label: 'X / Twitter', url: safeHref(footer.socialLinks.twitter), icon: Twitter },
    { label: 'YouTube', url: safeHref(footer.socialLinks.youtube), icon: Youtube },
    { label: 'LinkedIn', url: safeHref(footer.socialLinks.linkedin), icon: Linkedin },
  ].filter((s) => Boolean(s.url));

  return (
    <footer className="border-t border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#0E0F14]/70 backdrop-blur-2xl py-12 mt-auto no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-12 gap-8 text-xs text-stone-600 dark:text-stone-400">
        {/* Column 1: Logo & Description */}
        <div className="md:col-span-5 space-y-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <img
              src={footer.logoUrl || '/assets/aistudio/Screenshot_2026-12-09_110534_9555fb37.png'}
              alt={footer.logoText || 'SL Clothing'}
              className="h-9 w-9 object-cover rounded-full border border-black/10 dark:border-white/15"
            />
            <span className="font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
              {footer.logoText || 'SL ENTERPRISES'}
            </span>
          </button>
          <p className="max-w-sm leading-relaxed">{footer.description}</p>
          <div className="font-mono-tabular text-[11px]">
            Verified UPI Merchant: {settings?.upiId || 'bulkundeatharv@oksbi'}
          </div>
        </div>

        {/* Column 2: Collections & Tracking */}
        <div className="md:col-span-3 space-y-2.5">
          <div className="text-[11px] uppercase tracking-widest font-semibold text-stone-900 dark:text-stone-100">
            Collections
          </div>
          <div className="flex flex-col items-start gap-2">
            <button type="button" onClick={() => onNavigate('shop')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
              Shop All Clothing
            </button>
            <button type="button" onClick={() => onNavigate('mens')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
              Men&apos;s Clothing
            </button>
            <button type="button" onClick={() => onNavigate('womens')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
              Women&apos;s Clothing
            </button>
            <button type="button" onClick={() => onNavigate('kids')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
              Kids&apos; Clothing
            </button>
            <button type="button" onClick={() => onNavigate('track')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
              Order Tracking
            </button>
          </div>
        </div>

        {/* Column 3: Company & Policies (Admin Controlled) */}
        <div className="md:col-span-2 space-y-2.5">
          <div className="text-[11px] uppercase tracking-widest font-semibold text-stone-900 dark:text-stone-100">
            Company &amp; Policies
          </div>
          <div className="flex flex-col items-start gap-2">
            {footer.showAbout && (
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                About Us
              </button>
            )}
            {footer.showContact && (
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                Contact Us
              </button>
            )}
            {footer.showShipping && (
              <button type="button" onClick={() => onNavigate('shipping')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                Shipping Policy
              </button>
            )}
            {footer.showReturns && (
              <button type="button" onClick={() => onNavigate('returns')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                Return &amp; Refund Policy
              </button>
            )}
            {footer.showPrivacy && (
              <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                Privacy Policy
              </button>
            )}
            {footer.showTerms && (
              <button type="button" onClick={() => onNavigate('terms')} className="hover:text-stone-950 dark:hover:text-white cursor-pointer">
                Terms &amp; Conditions
              </button>
            )}
          </div>
        </div>

        {/* Column 4: Social */}
        <div className="md:col-span-2 space-y-3">
          <div className="text-[11px] uppercase tracking-widest font-semibold text-stone-900 dark:text-stone-100">
            Connect
          </div>
          <div className="flex flex-wrap gap-2">
            {socialIcons.map((s) => {
              const Icon = s.icon;
              return (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="p-2 glass-subtle rounded-lg hover:border-stone-900 dark:hover:border-stone-200 text-stone-700 dark:text-stone-300"
                >
                  <Icon className="w-4 h-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
        <span>{footer.copyrightText}</span>
        <span>All prices in INR · GST Compliant Tax Invoices</span>
      </div>
    </footer>
  );
}
