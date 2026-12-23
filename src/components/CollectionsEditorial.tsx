import React, { useMemo, useState } from 'react';
import { ArrowRight, Sparkles, Lock } from 'lucide-react';
import { Collection, Product } from '../types';
import { COLLECTIONS_DATA } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { cleanProductText } from '../lib/productDisplay';
import { SafeImage } from './SafeImage';

interface CollectionsEditorialProps {
  products: Product[];
  onExploreCollection: (collection: Collection) => void;
}

type CollectionTab = 'all' | 'active' | 'upcoming';

interface DerivedCollection {
  collection: Collection;
  activeCount: number;
  isActive: boolean;
}

export const CollectionsEditorial: React.FC<CollectionsEditorialProps> = ({
  products,
  onExploreCollection,
}) => {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<CollectionTab>('all');

  const derived = useMemo<DerivedCollection[]>(() => {
    const liveById = new Map<string, Product>(products.map((p) => [p.id, p]));
    return COLLECTIONS_DATA.map((collection) => {
      const activeCount = collection.productIds.filter((id) => liveById.get(id)?.inStock).length;
      return { collection, activeCount, isActive: activeCount > 0 };
    });
  }, [products]);

  const activeCollections = derived.filter((d) => d.isActive);
  const upcomingCollections = derived.filter((d) => !d.isActive);

  const tabs: { id: CollectionTab; label: string }[] = [
    { id: 'all', label: t('collections.tabAll') },
    { id: 'active', label: t('collections.tabActive') },
    { id: 'upcoming', label: t('collections.tabUpcoming') },
  ];

  const showActive = activeTab === 'all' || activeTab === 'active';
  const showUpcoming = activeTab === 'all' || activeTab === 'upcoming';

  const displayTitle = (collection: Collection) => {
    if (lang === 'ar') return cleanProductText(collection.arabicTitle) || collection.title;
    return collection.title;
  };
  const secondaryTitle = (collection: Collection) => {
    if (lang === 'ar') return collection.title;
    return cleanProductText(collection.arabicTitle);
  };

  return (
    <section id="collections" className="py-14 sm:py-20 bg-[#0A0A0A] border-t border-[#1C1C1C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase text-[#CCFF00] font-kvant tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" /> {t('collections.eyebrow')}
            </div>
            <h2 className="text-3xl sm:text-5xl font-black font-display tracking-tight text-white uppercase leading-none">
              {t('collections.title')} <br />
              <span className="text-[#CCFF00] font-graffiti tracking-normal">
                {t('collections.titleAccent')}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-white/55 mt-3 max-w-md">
              {t('collections.subtitle')}
            </p>
          </div>

          {/* Working Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label={t('collections.eyebrow')}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
                className={`px-4 py-2 rounded-full text-[11px] sm:text-xs font-black uppercase transition font-kvant min-h-[38px] whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#CCFF00] text-black shadow-md'
                    : 'bg-[#181818] text-white/70 hover:text-white border border-[#2A2A2A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Collections */}
        {showActive && (
          activeCollections.length > 0 ? (
            <div className={`grid gap-5 ${activeCollections.length === 1 ? 'grid-cols-1 max-w-4xl' : 'grid-cols-1 lg:grid-cols-2'}`}>
              {activeCollections.map(({ collection, activeCount }) => (
                <article
                  key={collection.id}
                  className="group bg-[#141414] border border-[#242424] hover:border-[#CCFF00]/50 rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 grid grid-cols-1 sm:grid-cols-2"
                >
                  <div className="relative min-h-[180px] sm:min-h-[260px] bg-[#0D0D0D] overflow-hidden">
                    <SafeImage
                      src={collection.bannerImage}
                      alt={displayTitle(collection)}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-85 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 bg-[#CCFF00] text-black text-[10px] font-black rounded-full uppercase font-kvant">
                        {t('collections.tabActive')}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-[#CCFF00] uppercase font-mono tracking-widest block">
                        {collection.tagline}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black font-display text-white group-hover:text-[#CCFF00] transition leading-tight">
                        {lang === 'ar' ? cleanProductText(collection.arabicTitle) : collection.title}
                      </h3>
                      <p className="text-sm font-extrabold font-arabic text-[#CCFF00] tracking-normal">
                        {secondaryTitle(collection)}
                      </p>
                      <p className="text-xs text-white/70 line-clamp-3 leading-relaxed">
                        {collection.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#222] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-white/45">
                        {t('collections.activeItems').replace('{count}', String(activeCount))}
                      </span>
                      <button
                        type="button"
                        onClick={() => onExploreCollection(collection)}
                        className="px-3.5 py-2 text-[11px] sm:text-xs font-black rounded-xl bg-[#CCFF00] text-black shadow-lg hover:bg-white transition inline-flex items-center gap-1.5 font-kvant min-h-[38px] active:scale-95 whitespace-nowrap"
                      >
                        <span>{t('collections.explore')}</span>
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-[#242424] bg-[#111] p-8 text-center text-sm text-white/55">
              {t('collections.emptyActive')}
            </div>
          )
        )}

        {/* Upcoming Collections (compact, non-clickable) */}
        {showUpcoming && (
          <div className={showActive && activeCollections.length > 0 ? 'mt-8' : ''}>
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <h3 className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-white/50 font-kvant">
                {t('collections.tabUpcoming')}
              </h3>
            </div>
            {upcomingCollections.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {upcomingCollections.map(({ collection }) => (
                  <div
                    key={collection.id}
                    aria-disabled="true"
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[#111] border border-[#222]"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#0D0D0D] shrink-0">
                      <SafeImage
                        src={collection.bannerImage}
                        alt={displayTitle(collection)}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-55 grayscale"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-amber-400">
                        <Lock className="w-2.5 h-2.5" /> {t('collections.comingSoon')}
                      </span>
                      <h3 className="text-xs sm:text-sm font-black text-white/85 truncate mt-0.5">
                        {displayTitle(collection)}
                      </h3>
                      <p className="text-[11px] text-white/40 truncate">
                        {secondaryTitle(collection)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#242424] bg-[#111] p-5 text-center text-xs text-white/50">
                {t('collections.emptyUpcoming')}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
