import { Moon, Search, ShoppingBag, Sun, User } from 'lucide-react';
import { SLPage, SLUser } from '../../types/slStore';

interface SLNavbarProps {
  activePage: SLPage;
  onNavigate: (page: SLPage) => void;
  bagCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
  user: SLUser | null;
  darkMode: boolean;
  onToggleDark: () => void;
}

export function SLNavbar({
  activePage,
  onNavigate,
  bagCount,
  onOpenCart,
  onOpenSearch,
  onOpenAuth,
  user,
  darkMode,
  onToggleDark,
}: SLNavbarProps) {
  const navLinks: { id: SLPage; label: string }[] = [
    { id: 'shop', label: 'Shop All' },
    { id: 'mens', label: 'Men' },
    { id: 'womens', label: 'Women' },
    { id: 'kids', label: 'Kids' },
    { id: 'track', label: 'Track Order' },
  ];

  return (
    <header className="sticky top-0 z-40 glass-nav no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark & Logo */}
        <button
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-stone-950 dark:text-stone-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/Screenshot_2026-12-09_110534_9555fb37.png"
            alt="SL Clothing"
            className="w-8 h-8 rounded-full object-cover border border-black/15 dark:border-white/20"
          />
          <span>SL ENTERPRISES</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600 dark:text-stone-400">
          {navLinks.map((link) => {
            const active = activePage === link.id;
            return (
              <button
                key={link.id}
                onClick={() => onNavigate(link.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  active
                    ? 'text-stone-950 dark:text-stone-50 border-stone-950 dark:border-stone-50'
                    : 'border-transparent hover:text-stone-950 dark:hover:text-stone-50'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utilities + Bag CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onOpenSearch}
            aria-label="Search clothing"
            className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-black/5 dark:hover:bg-white/10 hover:text-stone-950 dark:hover:text-white cursor-pointer transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={onToggleDark}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-black/5 dark:hover:bg-white/10 hover:text-stone-950 dark:hover:text-white cursor-pointer transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenAuth}
            aria-label="Account"
            className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-black/5 dark:hover:bg-white/10 hover:text-stone-950 dark:hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <User className="w-4 h-4" />
            {user && (
              <span className="hidden lg:inline text-xs font-medium max-w-[90px] truncate">
                {user.name.split(' ')[0]}
              </span>
            )}
          </button>

          <button
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile horizontal nav */}
      <div className="md:hidden border-t border-black/5 dark:border-white/10 px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto text-xs font-medium text-stone-600 dark:text-stone-400">
        {navLinks.map((link) => (
          <button
            key={link.id}
            onClick={() => onNavigate(link.id)}
            className={`whitespace-nowrap shrink-0 ${
              activePage === link.id ? 'text-stone-950 dark:text-stone-50 underline underline-offset-4' : ''
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>
    </header>
  );
}
