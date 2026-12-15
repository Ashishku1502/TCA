import { CatalogProduct } from '../types';

const PLACEHOLDER_URLS = [
  'photo-1620799140408-edc6dcb6d633',
];

export function normalizeProductCategory(
  name?: string | null,
  rawCategory?: string | null
): CatalogProduct['category'] {
  const n = (name || '').toLowerCase();
  const c = (rawCategory || '').toLowerCase().trim();

  // Fix misclassified tees/tops (e.g. "Nomad 100% Tee", "Kinetic 100% Tee" listed under bottoms)
  if (/\b(tee|t-shirt|shirt|crewneck|longsleeve|top)\b/.test(n) || c === 'tops' || c === 'tshirts') {
    return 'tops';
  }

  // Fix "outwear" typo and outerwear items
  if (
    c === 'outwear' ||
    c === 'outerwear' ||
    /\b(hoodie|jacket|coat|bomber|vest|zip|fleece|parka)\b/.test(n)
  ) {
    return 'outerwear';
  }

  // Bottoms / shorts / cargos / coveralls
  if (
    c === 'bottoms' ||
    c === 'shorts' ||
    c === 'utility' ||
    /\b(pant|sweatpant|cargo|short|trouser|jogger|coverall)\b/.test(n)
  ) {
    return 'utility';
  }

  return 'outerwear';
}

export function normalizeWholesaleUnitPrice(
  name?: string | null,
  category?: CatalogProduct['category']
): number {
  const n = (name || '').toLowerCase();
  if (/\b(jacket|bomber|coat|parka|coverall)\b/.test(n)) return 36;
  if (/\bhoodie\b/.test(n)) return 28;
  if (/\b(crewneck|pullover|sweatshirt)\b/.test(n)) return 24;
  if (/\b(pant|sweatpant|cargo|trouser|jogger)\b/.test(n)) return 22;
  if (/\bshort(s)?\b/.test(n)) return 16;
  if (/\b(tee|t-shirt|shirt|longsleeve)\b/.test(n)) return 12;

  if (category === 'tops') return 12;
  if (category === 'utility') return 22;
  return 28;
}

export function normalizeProductImage(
  name?: string | null,
  category?: CatalogProduct['category'],
  rawImage?: string | null,
  isAlt = false
): string {
  const url = (rawImage || '').trim();
  const isPlaceholder =
    !url || PLACEHOLDER_URLS.some((bad) => url.includes(bad));

  if (!isPlaceholder) {
    return url;
  }

  const n = (name || '').toLowerCase();
  if (/\bshort(s)?\b/.test(n)) {
    return isAlt ? '/images/streetwear/prod-shorts-alt.webp' : '/images/streetwear/prod-shorts.webp';
  }
  if (/\b(pant|sweatpant|cargo|trouser|jogger)\b/.test(n)) {
    return isAlt ? '/images/streetwear/prod-pant-alt.webp' : '/images/streetwear/prod-pant.webp';
  }
  if (/\b(jacket|bomber|coat|parka)\b/.test(n)) {
    return isAlt ? '/images/streetwear/prod-jacket-alt.webp' : '/images/streetwear/prod-jacket.webp';
  }
  if (/\bcoverall\b/.test(n)) {
    return isAlt ? '/images/streetwear/prod-coverall-alt.webp' : '/images/streetwear/prod-coverall.webp';
  }
  if (category === 'tops' || /\b(tee|t-shirt|shirt|crewneck|longsleeve)\b/.test(n)) {
    return isAlt ? '/images/streetwear/prod-tee-alt.webp' : '/images/streetwear/prod-tee.webp';
  }
  if (category === 'utility') {
    return isAlt ? '/images/streetwear/prod-pant-alt.webp' : '/images/streetwear/prod-pant.webp';
  }
  return isAlt ? '/images/streetwear/prod-hoodie-alt.webp' : '/images/streetwear/prod-hoodie.webp';
}
