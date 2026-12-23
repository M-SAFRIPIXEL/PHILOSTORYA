import React, { useState, useMemo } from 'react';
import { ArrowUpDown, Zap, Flame, ArrowRight, ZoomIn, ChevronDown, PackageX } from 'lucide-react';
import { Product, ProductColor } from '../types';
import { ProductCard } from './ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryName, getFabricLine, getProductImage, getProductName } from '../lib/productDisplay';
import { SafeImage } from './SafeImage';

interface FeaturedProductsProps {
  products: Product[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: string, color: ProductColor) => void;
  wishlistIds: string[];
  onToggleWishlist: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'gsm';

export const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  products,
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
  onAddToCart,
  wishlistIds,
  onToggleWishlist,
}) => {
  const { lang, t } = useLanguage();
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showUpcoming, setShowUpcoming] = useState<boolean>(false);
  const [isSpotlightZoomed, setIsSpotlightZoomed] = useState<boolean>(false);
  const [spotlightZoomPos, setSpotlightZoomPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const handleSpotlightMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlightZoomPos({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  const availableProducts = useMemo(() => products.filter((p) => p.inStock), [products]);
  const upcomingProducts = useMemo(() => products.filter((p) => !p.inStock), [products]);

  const categoryTabs = useMemo(() => {
    const counts = new Map<string, number>();
    availableProducts.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([category, count]) => ({
      id: category,
      label: getCategoryName(category, lang),
      count,
    }));
  }, [availableProducts, lang]);

  const sortList = (list: Product[]): Product[] => {
    const result = [...list];
    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.priceMAD - b.priceMAD);
        break;
      case 'price-desc':
        result.sort((a, b) => b.priceMAD - a.priceMAD);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'gsm':
        result.sort((a, b) => b.gsm - a.gsm);
        break;
      default:
        break;
    }
    return result;
  };

  const filteredAvailable = useMemo(() => {
    const base = selectedCategory === 'all'
      ? availableProducts
      : availableProducts.filter((p) => p.category === selectedCategory);
    return sortList(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableProducts, selectedCategory, sortBy]);

  const filteredUpcoming = useMemo(() => {
    const base = selectedCategory === 'all'
      ? upcomingProducts
      : upcomingProducts.filter((p) => p.category === selectedCategory);
    return sortList(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcomingProducts, selectedCategory, sortBy]);

  const forceUpcoming = selectedCategory !== 'all' && filteredAvailable.length === 0 && filteredUpcoming.length > 0;
  const isUpcomingVisible = filteredUpcoming.length > 0 && (showUpcoming || forceUpcoming);

  const spotlightProduct =
    availableProducts.find((p) => p.category === 't-shirts') || availableProducts[0];
  const spotlightImage = spotlightProduct ? getProductImage(spotlightProduct) : '';
  const spotlightFabric = spotlightProduct ? getFabricLine(spotlightProduct, lang) : '';
  const spotlightCategory = spotlightProduct ? getCategoryName(spotlightProduct.category, lang) : '';
  const spotlightTitle = spotlightProduct
    ? lang === 'ar'
      ? `${t('shop.spotlightTitle')} — ${spotlightCategory}`
      : `${spotlightCategory} — ${t('shop.spotlightTitle')}`
    : '';
  const spotlightName = spotlightProduct ? getProductName(spotlightProduct, lang) : '';

  return (
    <section id="shop" className="py-14 sm:py-20 bg-[#0A0A0A] border-t border-[#1C1C1C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Spotlight Banner: Active Collection */}
        {spotlightProduct && (
          <div className="relative bg-gradient-to-r from-[#121212] to-[#1A1A1A] border border-[#2A2A2A] hover:border-[#CCFF00]/50 rounded-3xl p-4 sm:p-8 mb-10 sm:mb-14 overflow-hidden shadow-2xl transition-all">
            <div className="absolute -right-10 top-0 bottom-0 w-80 bg-[#CCFF00]/10 blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center">
              {/* Copy */}
              <div className="md:col-span-7 space-y-2 z-10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 bg-[#CCFF00] text-black text-[10px] font-black uppercase rounded font-kvant inline-flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 fill-black" /> {t('shop.spotlightBadge')}
                  </span>
                  {spotlightFabric && (
                    <span className="text-[11px] sm:text-xs font-bold text-[#CCFF00] font-mono">
                      {spotlightFabric}
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-4xl font-black font-display text-white tracking-tight uppercase leading-tight">
                  {spotlightTitle}
                </h3>

                <p className="text-sm sm:text-lg font-black font-arabic text-[#CCFF00] tracking-normal">
                  {spotlightName}
                </p>

                <p className="text-[11px] sm:text-sm text-white/70 max-w-md font-arabic leading-relaxed">
                  {t('shop.spotlightDesc')}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <span className="text-lg sm:text-xl font-black text-[#CCFF00] font-kvant whitespace-nowrap">
                    {spotlightProduct.priceMAD} {t('currency.mad')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(spotlightProduct)}
                    className="px-4 py-2.5 bg-[#CCFF00] text-black text-[11px] sm:text-xs font-black rounded-xl hover:bg-[#B8E600] transition inline-flex items-center gap-1.5 font-kvant min-h-[40px] active:scale-95 whitespace-nowrap"
                  >
                    <span>{t('shop.shopNow')}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                </div>
              </div>

              {/* Image Cutout */}
              <div className="md:col-span-5 relative flex justify-center md:justify-end">
                <div
                  className="w-32 sm:w-48 md:w-56 aspect-square rounded-2xl overflow-hidden bg-[#0A0A0A] border border-[#333] relative cursor-crosshair"
                  onMouseEnter={() => setIsSpotlightZoomed(true)}
                  onMouseLeave={() => {
                    setIsSpotlightZoomed(false);
                    setSpotlightZoomPos({ x: 50, y: 50 });
                  }}
                  onMouseMove={handleSpotlightMouseMove}
                >
                  <SafeImage
                    src={spotlightImage}
                    alt={spotlightName}
                    style={{
                      transformOrigin: `${spotlightZoomPos.x}% ${spotlightZoomPos.y}%`,
                      transform: isSpotlightZoomed ? 'scale(2.2)' : 'scale(1)',
                    }}
                    className="w-full h-full object-cover transition-transform duration-200 ease-out will-change-transform"
                  />
                  {spotlightFabric && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/80 text-[#CCFF00] text-[9px] font-black rounded font-mono z-10 max-w-[85%] truncate">
                      {spotlightFabric}
                    </span>
                  )}
                  <div
                    className={`absolute top-2 right-2 z-10 pointer-events-none transition-all duration-300 ${
                      isSpotlightZoomed ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <span className="px-2 py-0.5 bg-black/90 backdrop-blur-md border border-[#CCFF00]/40 text-[#CCFF00] text-[8px] font-black rounded uppercase tracking-wider flex items-center gap-1 font-mono">
                      <ZoomIn className="w-2.5 h-2.5" /> 2.2X ZOOM
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#CCFF00] mb-1 font-kvant">
              <Flame className="w-3.5 h-3.5 fill-[#CCFF00]" /> {t('shop.eyebrow')}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white uppercase">
              {t('shop.title')}
            </h2>
          </div>
          <p className="text-xs text-white/50 max-w-xs font-medium">
            {t('shop.subtitle')}
          </p>
        </div>

        {/* Filter Tabs & Sort Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8 border-b border-[#222] pb-4">
          {/* Category Tabs (derived from live available products) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              aria-pressed={selectedCategory === 'all'}
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-black uppercase transition font-kvant flex-shrink-0 cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] ${
                selectedCategory === 'all'
                  ? 'bg-[#CCFF00] text-black shadow-lg shadow-[#CCFF00]/20'
                  : 'bg-[#141414] border border-[#242424] text-white/70 hover:border-[#CCFF00]/40 hover:text-white'
              }`}
            >
              <span>{t('shop.filterAll')}</span>
              <span className={selectedCategory === 'all' ? 'text-black/60' : 'text-white/40'}>
                {availableProducts.length}
              </span>
            </button>
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onCategoryChange(tab.id)}
                aria-pressed={selectedCategory === tab.id}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-black uppercase transition font-kvant flex-shrink-0 cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] ${
                  selectedCategory === tab.id
                    ? 'bg-[#CCFF00] text-black shadow-lg shadow-[#CCFF00]/20'
                    : 'bg-[#141414] border border-[#242424] text-white/70 hover:border-[#CCFF00]/40 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className={selectedCategory === tab.id ? 'text-black/60' : 'text-white/40'}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 self-end lg:self-auto">
            <label htmlFor="shop-sort" className="text-xs font-bold text-white/50 flex items-center gap-1 whitespace-nowrap">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#CCFF00]" /> {t('shop.sort')}
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3 py-2 bg-[#141414] border border-[#242424] rounded-xl text-xs font-bold text-white focus:outline-[#CCFF00] cursor-pointer min-h-[38px]"
            >
              <option value="featured">{t('shop.sortFeatured')}</option>
              <option value="price-asc">{t('shop.sortPriceAsc')}</option>
              <option value="price-desc">{t('shop.sortPriceDesc')}</option>
              <option value="rating">{t('shop.sortRating')}</option>
              <option value="gsm">{t('shop.sortGsm')}</option>
            </select>
          </div>
        </div>

        {/* Available Products Grid */}
        {filteredAvailable.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredAvailable.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onAddToCart={onAddToCart}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-[#242424] bg-[#141414] p-8 sm:p-12 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center text-amber-400 mb-4">
              <PackageX className="w-7 h-7" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-white font-display uppercase mb-1">
              {t('shop.emptyTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-white/55 max-w-sm mx-auto mb-4">
              {t('shop.emptyDesc')}
            </p>
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className="px-4 py-2.5 bg-[#CCFF00] hover:bg-[#B8E600] text-black text-xs font-black rounded-xl transition font-kvant min-h-[42px]"
            >
              {t('shop.showAvailable')}
            </button>
          </div>
        )}

        {/* Upcoming Toggle */}
        {filteredUpcoming.length > 0 && filteredAvailable.length > 0 && (
          <div className="mt-8 flex flex-col items-center gap-2 border-t border-[#1F1F1F] pt-6">
            <button
              type="button"
              onClick={() => setShowUpcoming((v) => !v)}
              aria-expanded={showUpcoming}
              aria-controls="upcoming-products"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141414] border border-[#2A2A2A] hover:border-[#CCFF00]/40 text-xs font-black text-white/80 hover:text-white transition min-h-[42px]"
            >
              <span>
                {showUpcoming
                  ? t('shop.upcomingHide')
                  : t('shop.upcomingShow').replace('{count}', String(filteredUpcoming.length))}
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showUpcoming ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}

        {/* Upcoming Products (collapsed by default) */}
        {isUpcomingVisible && (
          <div id="upcoming-products" className="mt-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mb-3">
              <h3 className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-400/90 font-kvant">
                {t('shop.upcomingTitle')} ({filteredUpcoming.length})
              </h3>
              <p className="text-[11px] sm:text-xs text-white/45">
                {t('shop.upcomingHint')}
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredUpcoming.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelectProduct={onSelectProduct}
                  onAddToCart={onAddToCart}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
