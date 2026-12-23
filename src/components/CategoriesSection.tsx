import React, { useMemo } from 'react';
import { ArrowUpRight, Clock3, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { CATEGORIES_DATA } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { cleanProductText, getCategoryName, getProductImage } from '../lib/productDisplay';
import { SafeImage } from './SafeImage';

interface CategoriesSectionProps {
  products: Product[];
  onSelectCategory: (categoryKey: Product['category']) => void;
  onViewAll: () => void;
}

interface CategoryEntry {
  key: Product['category'];
  nameEn: string;
  nameAr: string;
  image: string;
  count: number;
  available: boolean;
}

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({
  products,
  onSelectCategory,
  onViewAll,
}) => {
  const { lang, t } = useLanguage();

  const entries = useMemo<CategoryEntry[]>(() => {
    const metaByKey = new Map(CATEGORIES_DATA.map((c) => [c.categoryKey, c]));
    const keys: Product['category'][] = [];
    CATEGORIES_DATA.forEach((c) => {
      if (!keys.includes(c.categoryKey)) keys.push(c.categoryKey);
    });
    products.forEach((p) => {
      if (p?.category && !keys.includes(p.category)) keys.push(p.category);
    });

    return keys.map((key) => {
      const meta = metaByKey.get(key);
      const matching = products.filter((p) => p.category === key);
      const availableProducts = matching.filter((p) => p.inStock);
      const representative = availableProducts.find((p) => getProductImage(p)) || matching.find((p) => getProductImage(p));
      const image = meta?.image || (representative ? getProductImage(representative) : '');
      return {
        key,
        nameEn: cleanProductText(meta?.name) || getCategoryName(key, 'en'),
        nameAr: cleanProductText(meta?.arabicName) || getCategoryName(key, 'ar'),
        image,
        count: availableProducts.length,
        available: availableProducts.length > 0,
      };
    });
  }, [products]);

  const activeCategories = entries.filter((e) => e.available);
  const upcomingCategories = entries.filter((e) => !e.available);

  const nameFor = (entry: CategoryEntry) => (lang === 'ar' ? entry.nameAr : entry.nameEn);
  const secondaryNameFor = (entry: CategoryEntry) => (lang === 'ar' ? entry.nameEn : entry.nameAr);

  return (
    <section id="categories" className="py-14 sm:py-20 bg-[#0A0A0A] border-t border-[#1C1C1C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#CCFF00] mb-2 font-kvant">
              <Sparkles className="w-3.5 h-3.5" /> {t('categories.eyebrow')}
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white uppercase">
              {t('categories.heading')}
            </h2>
          </div>
          <div className="flex flex-col sm:items-end gap-2">
            <p className="text-xs sm:text-sm text-white/60 max-w-md font-medium">
              {t('categories.subtitle')}
            </p>
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-black text-[#CCFF00] hover:underline font-kvant uppercase self-start sm:self-end min-h-[36px]"
            >
              {t('categories.viewAll')}
            </button>
          </div>
        </div>

        {/* Active Categories */}
        {activeCategories.length > 0 ? (
          <div className="-mx-4 px-4 flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-none sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:overflow-visible">
            {activeCategories.map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() => onSelectCategory(entry.key)}
                className="group relative snap-start shrink-0 w-[80%] sm:w-auto sm:shrink rounded-3xl overflow-hidden bg-[#141414] border border-[#262626] hover:border-[#CCFF00]/50 shadow-md hover:shadow-2xl transition-all duration-500 cursor-pointer flex flex-col h-[240px] sm:h-[360px] text-start"
                aria-label={`${t('categories.explore')}: ${nameFor(entry)}`}
              >
                {/* Background Image */}
                <div className="absolute inset-0 overflow-hidden bg-[#0D0D0D]">
                  <SafeImage
                    src={entry.image}
                    alt={nameFor(entry)}
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-700 ease-out opacity-75 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
                </div>

                {/* Top Row */}
                <div className="relative z-10 p-4 sm:p-5 flex justify-between items-start w-full">
                  <span className="px-3 py-1 text-[10px] sm:text-[11px] font-black rounded-full uppercase tracking-wider shadow-sm font-kvant bg-[#CCFF00] text-black">
                    {t('categories.availableCount').replace('{count}', String(entry.count))}
                  </span>
                  <span className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md text-white flex items-center justify-center group-hover:bg-[#CCFF00] group-hover:text-black group-hover:scale-110 transition-all shadow-md">
                    <ArrowUpRight className="w-5 h-5" />
                  </span>
                </div>

                {/* Bottom Info */}
                <div className="relative z-10 p-4 sm:p-6 mt-auto text-white space-y-1 w-full">
                  <span className="text-[11px] font-black text-[#CCFF00] font-mono tracking-widest uppercase block">
                    {secondaryNameFor(entry)}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black font-display group-hover:text-[#CCFF00] transition-colors leading-tight">
                    {nameFor(entry)}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-white/70 line-clamp-2 pt-1 font-medium">
                    {t('categories.description')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-[#242424] bg-[#111] p-6 text-center text-sm text-white/60">
            {t('shop.emptyTitle')}
          </div>
        )}

        {/* Upcoming Categories (compact) */}
        {upcomingCategories.length > 0 && (
          <div className="mt-8 sm:mt-10">
            <div className="flex items-center gap-2 mb-3">
              <Clock3 className="w-3.5 h-3.5 text-amber-400" />
              <h3 className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-white/50 font-kvant">
                {t('categories.comingSoonTitle')}
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
              {upcomingCategories.map((entry) => (
                <div
                  key={entry.key}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#111] border border-[#222] px-3 py-2.5 min-w-0"
                  aria-disabled="true"
                >
                  <div className="min-w-0">
                    <span className="block text-[11px] sm:text-xs font-black text-white/80 truncate">
                      {nameFor(entry)}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] text-white/35 truncate">
                      {secondaryNameFor(entry)}
                    </span>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase text-amber-400 bg-amber-400/10 border border-amber-400/25 rounded-full px-1.5 py-1">
                    <Clock3 className="w-2.5 h-2.5" />
                    {t('categories.comingSoon')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
