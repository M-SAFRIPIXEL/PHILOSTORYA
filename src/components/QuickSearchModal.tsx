import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Star, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryName,
  getProductColors,
  getProductImage,
  getProductName,
  getProductSubtitle,
} from '../lib/productDisplay';
import { SafeImage } from './SafeImage';

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

type SearchTag = 'all' | 't-shirts' | 'hoodies' | 'pants' | 'limited' | 'bestseller';

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  onClose,
  products,
  onSelectProduct,
}) => {
  const { t, lang, dir } = useLanguage();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<SearchTag>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const tags: { id: SearchTag; label: string }[] = [
    { id: 'all', label: t('search.tagAll') },
    { id: 't-shirts', label: getCategoryName('t-shirts', lang) },
    { id: 'hoodies', label: getCategoryName('hoodies', lang) },
    { id: 'pants', label: getCategoryName('pants', lang) },
    { id: 'limited', label: getCategoryName('limited', lang) },
    { id: 'bestseller', label: t('product.bestSeller') },
  ];

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const name = getProductName(p, lang).toLowerCase();
      const secondary = getProductSubtitle(p, lang).toLowerCase();
      const matchesSearch =
        !term ||
        name.includes(term) ||
        secondary.includes(term) ||
        (p.name || '').toLowerCase().includes(term) ||
        (p.arabicName || '').includes(searchTerm.trim()) ||
        (p.categoryLabel || '').toLowerCase().includes(term) ||
        getCategoryName(p.category, lang).toLowerCase().includes(term) ||
        (p.tags || []).some((tag) => tag.toLowerCase().includes(term));

      let matchesTag = true;
      if (selectedTag === 'limited') {
        matchesTag = p.category === 'limited';
      } else if (selectedTag === 'bestseller') {
        matchesTag = Boolean(p.isBestSeller);
      } else if (selectedTag !== 'all') {
        matchesTag = p.category === selectedTag;
      }

      return matchesSearch && matchesTag;
    });
  }, [products, searchTerm, selectedTag, lang]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20 animate-fade-in pb-safe"
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={t('action.search')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121212] border border-[#2A2A2A] rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col text-white">
        {/* Search Bar Input */}
        <div className="p-3.5 sm:p-5 border-b border-[#222] bg-[#161616] flex items-center gap-3">
          <Search className="w-5 h-5 text-[#CCFF00] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 text-xs sm:text-base font-semibold bg-transparent focus:outline-none text-white placeholder:text-white/40 min-h-[40px] font-arabic"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-white/40 hover:text-white p-2 text-xs font-arabic min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {t('action.clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-white/60 hover:text-white hover:bg-[#222] rounded-full transition min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={t('action.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Filter Tags */}
        <div className="p-3 bg-[#181818] border-b border-[#242424] flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => setSelectedTag(tag.id)}
              aria-pressed={selectedTag === tag.id}
              className={`px-3 py-1.5 rounded-full text-xs font-black uppercase transition font-kvant flex-shrink-0 min-h-[34px] touch-manipulation ${
                selectedTag === tag.id
                  ? 'bg-[#CCFF00] text-black shadow-sm'
                  : 'bg-[#121212] border border-[#2A2A2A] text-white/70 hover:border-[#CCFF00]/40'
              }`}
            >
              {tag.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-3 sm:p-4 space-y-2">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-10 text-white/40 text-xs font-arabic">
              {t('search.noResults')}{searchTerm ? ` "${searchTerm}"` : ''}.
            </div>
          ) : (
            filteredProducts.map((prod) => {
              const image = getProductImage(prod);
              const name = getProductName(prod, lang);
              const subtitle = getProductSubtitle(prod, lang);
              const colors = getProductColors(prod, lang);
              const isUnavailable = !prod.inStock;
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => {
                    onSelectProduct(prod);
                    onClose();
                  }}
                  className="w-full text-start flex items-center gap-3 p-2.5 sm:p-3 bg-[#181818] rounded-xl border border-[#262626] hover:border-[#CCFF00]/40 hover:shadow-lg cursor-pointer transition group touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CCFF00]"
                >
                  <SafeImage
                    src={image}
                    alt={name}
                    loading="lazy"
                    className={`w-13 h-16 sm:w-14 sm:h-16 object-cover rounded-lg bg-[#0A0A0A] transition shrink-0 ${isUnavailable ? 'opacity-50 grayscale' : 'group-hover:scale-105'}`}
                  />
                  <div className="flex-1 min-w-0 font-arabic">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="text-[10px] font-black text-[#CCFF00] uppercase font-kvant truncate">
                        {getCategoryName(prod.category, lang)}
                      </span>
                      {prod.gsm > 0 && (
                        <span className="text-[9px] bg-black/60 px-1.5 py-0.5 rounded font-mono text-white/80">
                          {prod.gsm}GSM
                        </span>
                      )}
                      {isUnavailable && (
                        <span className="text-[9px] bg-amber-400/10 border border-amber-400/30 px-1.5 py-0.5 rounded font-arabic text-amber-400">
                          {lang === 'ar' ? 'غير متاح' : 'Unavailable'}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-xs sm:text-sm text-white truncate group-hover:text-[#CCFF00] transition">
                      {name}
                    </h4>
                    {subtitle && (
                      <p className="text-[11px] text-white/50 truncate">{subtitle}</p>
                    )}
                    {colors.length > 0 && prod.colors?.length > 0 && (
                      <div className="flex items-center gap-1 mt-1" aria-hidden="true">
                        {colors.slice(0, 4).map((c) => (
                          <span
                            key={c.name}
                            className="w-2.5 h-2.5 rounded-full border border-white/20"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-black text-xs sm:text-sm text-[#CCFF00] font-kvant block">
                      {prod.priceMAD} <span className="text-[10px] text-white font-sans">{t('currency.mad')}</span>
                    </span>
                    <div className="flex items-center gap-1 text-[#CCFF00] text-[10px] justify-end">
                      <Star className="w-3 h-3 fill-[#CCFF00]" />
                      <span>{prod.rating}</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-white/40 group-hover:text-[#CCFF00] group-hover:translate-x-0.5 rtl:rotate-180 transition shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
