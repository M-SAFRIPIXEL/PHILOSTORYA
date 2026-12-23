import { Product, ProductColor } from '../types';
import { Language } from '../i18n/translations';

const CATEGORY_NAMES: Record<Product['category'], { ar: string; en: string }> = {
  't-shirts': { ar: 'تيشورتات', en: 'T-Shirts' },
  hoodies: { ar: 'هوديز', en: 'Hoodies' },
  sweatshirts: { ar: 'سويت شيرت', en: 'Sweatshirts' },
  limited: { ar: 'إصدارات محدودة', en: 'Limited Edition' },
  'arabic-typography': { ar: 'خط عربي', en: 'Arabic Typography' },
  'anime-capsule': { ar: 'كابسول أنمي', en: 'Anime Capsule' },
  pants: { ar: 'بناطيل', en: 'Pants' },
};

const UNAVAILABLE_PATTERNS: RegExp[] = [
  /\s*\(\s*غير\s*متاح[^)]*\)\s*/g,
  /\s*\(\s*currently\s+unavailable\s*\)\s*/gi,
  /\s*[-–—|/•]*\s*غير\s*متاح(\s*الآن|\s*حالياً)?\s*/g,
  /\s*[-–—|/•]*\s*currently\s+unavailable\s*/gi,
  /\s*[-–—|/•]*\s*not\s+available\s*/gi,
];

/** Removes stale "(غير متاح الآن)" / "(Currently Unavailable)" markers from legacy product data. */
export function cleanProductText(value?: string | null): string {
  if (!value) return '';
  let out = value;
  for (const pattern of UNAVAILABLE_PATTERNS) {
    out = out.replace(pattern, ' ');
  }
  return out
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—|/•]+|[\s\-–—|/•]+$/g, '')
    .trim();
}

export function getCategoryName(category: string, lang: Language): string {
  const entry = CATEGORY_NAMES[category as Product['category']];
  if (entry) return entry[lang];
  return cleanProductText(category);
}

export function getProductName(product: Product, lang: Language): string {
  const primary = lang === 'ar' ? product.arabicName : product.name;
  const fallback = lang === 'ar' ? product.name : product.arabicName;
  return cleanProductText(primary) || cleanProductText(fallback) || product.slug || product.id;
}

export function getProductSubtitle(product: Product, lang: Language): string {
  const primary = getProductName(product, lang);
  const secondary = cleanProductText(lang === 'ar' ? product.name : product.arabicName);
  if (!secondary || secondary.toLowerCase() === primary.toLowerCase()) return '';
  return secondary;
}

export function getProductColors(product: Product, lang: Language = 'en'): ProductColor[] {
  if (Array.isArray(product.colors) && product.colors.length > 0) return product.colors;
  return [
    {
      name: lang === 'ar' ? 'أسود' : 'Black',
      hex: '#111111',
      bgClass: 'bg-[#111111]',
      imageIndex: 0,
    },
  ];
}

export function getProductSizes(product: Product): string[] {
  if (Array.isArray(product.sizes) && product.sizes.length > 0) return [...product.sizes];
  return ['S', 'M', 'L', 'XL'];
}

/** Short, product-accurate fabric line such as "250GSM • 100% COTTON". */
export function getFabricLine(product: Product, lang: Language): string {
  const gsm = product.gsm ? `${product.gsm}GSM` : '';
  const material = product.material || '';
  let fabric = '';
  if (/cotton|قطن/i.test(material)) {
    fabric = /100\s*%/.test(material) || /١٠٠\s*٪/.test(material)
      ? lang === 'ar'
        ? 'قطن 100%'
        : '100% COTTON'
      : lang === 'ar'
        ? 'قطن'
        : 'COTTON';
  }
  return [gsm, fabric].filter(Boolean).join(' • ');
}

export function getProductImage(product: Product, index = 0): string {
  if (!Array.isArray(product.images) || product.images.length === 0) return '';
  return product.images[index] || product.images[0] || '';
}
