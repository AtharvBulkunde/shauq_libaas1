import { Moon, Search, ShoppingBag, Sun, User } from 'lucide-react';
import { CustomerProfile } from '../types/store';
import { LanguageCode, TRANSLATIONS } from '../utils/format';

export type ActiveRoute = 'home' | 'catalog' | 'track' | 'support' | 'admin';

interface NavbarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  bagCount: number;
  onOpenBag: () => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  customer: CustomerProfile | null;
  darkMode: boolean;
  onToggleDark: () => void;
  lang: LanguageCode;
}

export function Navbar({
  activeRoute,
  onNavigate,
  bagCount,
  onOpenBag,
  onOpenSearch,
  onOpenAccount,
  customer,
  darkMode,
  onToggleDark,
  lang,
}: NavbarProps) {
  const t = TRANSLATIONS[lang];

  const navItems: { id: ActiveRoute; label: string }[] = [
    { id: 'home', label: t.navHome },
    { id: 'catalog', label: t.navCatalog },
    { id: 'track', label: t.navTrack },
    { id: 'support', label: t.navSupport },
    { id: 'admin', label: t.navAdmin },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F9F8F6]/90 dark:bg-[#0E0F12]/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => onNavigate('home')}
          className="font-display text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Vespera
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600 dark:text-stone-400">
          {navItems.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b ${
                  active
                    ? 'text-stone-900 dark:text-stone-100 border-stone-900 dark:border-stone-100'
                    : 'border-transparent hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact action utilities + Primary Bag CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onOpenSearch}
            aria-label="Search catalog"
            className="p-2 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={onToggleDark}
            aria-label="Toggle color theme"
            className="p-2 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenAccount}
            aria-label="Customer account"
            className="p-2 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <User className="w-4 h-4" />
            {customer && (
              <span className="hidden lg:inline text-xs font-medium max-w-[96px] truncate">
                {customer.name.split(' ')[0]}
              </span>
            )}
          </button>

          <button
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              {t.bag} ({bagCount})
            </span>
          </button>
        </div>
      </div>

      {/* Mobile compact single-line nav strip */}
      <div className="md:hidden border-t border-stone-200/70 dark:border-stone-800/70 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto text-xs font-medium text-stone-600 dark:text-stone-400">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`whitespace-nowrap shrink-0 px-1 py-0.5 ${
              activeRoute === item.id
                ? 'text-stone-900 dark:text-stone-100 underline underline-offset-4'
                : ''
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
