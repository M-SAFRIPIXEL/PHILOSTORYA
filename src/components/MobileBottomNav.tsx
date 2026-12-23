import React, { useEffect, useState } from 'react';
import { Home, Flame, Search, Heart, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface MobileBottomNavProps {
  onNavigateHome: () => void;
  onNavigateShop: () => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  cartCount: number;
  cartTotalMAD: number;
  wishlistCount: number;
}

type ActiveSection = 'home' | 'shop' | null;

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  onNavigateHome,
  onNavigateShop,
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
  cartCount,
  cartTotalMAD,
  wishlistCount,
}) => {
  const { t, dir } = useLanguage();
  const [activeSection, setActiveSection] = useState<ActiveSection>('home');

  useEffect(() => {
    const updateActive = () => {
      const shop = document.getElementById('shop');
      const hero = document.getElementById('hero');
      if (!shop) {
        setActiveSection(null);
        return;
      }
      const threshold = window.innerHeight * 0.45;
      const shopRect = shop.getBoundingClientRect();
      const heroRect = hero?.getBoundingClientRect();
      if (shopRect.top <= threshold && shopRect.bottom > 120) {
        setActiveSection('shop');
      } else if (heroRect && heroRect.top <= threshold && heroRect.bottom > 120) {
        setActiveSection('home');
      } else {
        setActiveSection(null);
      }
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center py-1 rounded-xl transition active:scale-90 touch-manipulation min-h-[46px] ${
      active ? 'text-[#CCFF00]' : 'text-white/65 hover:text-white'
    }`;

  return (
    <nav
      aria-label={t('nav.menu')}
      dir={dir}
      className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0E0E0E]/95 backdrop-blur-xl border-t border-[#262626] px-2 sm:px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.8)] transition-all select-none"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-center gap-0.5 text-center">
        {/* Home */}
        <button
          type="button"
          onClick={onNavigateHome}
          aria-current={activeSection === 'home' ? 'page' : undefined}
          className={itemClass(activeSection === 'home')}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold font-arabic tracking-tight whitespace-nowrap">{t('nav.home')}</span>
        </button>

        {/* Shop */}
        <button
          type="button"
          onClick={onNavigateShop}
          aria-current={activeSection === 'shop' ? 'page' : undefined}
          className={itemClass(activeSection === 'shop')}
        >
          <Flame className="w-5 h-5 mb-0.5" />
          <span className={`text-[10px] font-bold font-arabic tracking-tight whitespace-nowrap ${activeSection === 'shop' ? 'font-black' : ''}`}>
            {t('nav.shop')}
          </span>
        </button>

        {/* Search */}
        <button
          type="button"
          onClick={onOpenSearch}
          className={itemClass(false)}
        >
          <Search className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold font-arabic tracking-tight whitespace-nowrap">{t('nav.search')}</span>
        </button>

        {/* Wishlist */}
        <button
          type="button"
          onClick={onOpenWishlist}
          className={`${itemClass(false)} relative`}
          aria-label={`${t('nav.wishlist')}${wishlistCount > 0 ? ` (${wishlistCount})` : ''}`}
        >
          <div className="relative">
            <Heart className="w-5 h-5 mb-0.5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -end-2.5 min-w-4 h-4 px-1 rounded-full bg-[#CCFF00] text-black text-[9px] font-black flex items-center justify-center font-mono">
                {wishlistCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold font-arabic tracking-tight whitespace-nowrap">{t('nav.wishlist')}</span>
        </button>

        {/* Cart Bag CTA */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`${t('nav.cart')}${cartCount > 0 ? ` (${cartCount})` : ''}`}
          className="flex flex-col items-center justify-center py-1 px-1 rounded-xl bg-gradient-to-b from-[#1C1C1C] to-[#121212] border border-[#CCFF00]/40 text-[#CCFF00] active:scale-95 shadow-md hover:border-[#CCFF00] transition touch-manipulation min-h-[46px]"
        >
          <div className="relative flex items-center justify-center">
            <ShoppingBag className="w-4 h-4 mb-0.5 text-[#CCFF00]" />
            {cartCount > 0 && (
              <span className="absolute -top-2 -end-3 min-w-4 h-4 px-1 rounded-full bg-[#CCFF00] text-black text-[9px] font-black flex items-center justify-center font-mono shadow-sm">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[9px] font-black font-mono leading-none mt-0.5 truncate max-w-[64px]">
            {cartTotalMAD > 0 ? `${cartTotalMAD} MAD` : t('nav.cart')}
          </span>
        </button>
      </div>
    </nav>
  );
};
