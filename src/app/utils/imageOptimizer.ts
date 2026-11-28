/**
 * Central utility for optimizing image URLs to reduce file size and transmission overhead.
 * Performs direct CDN parameter adjustment for Unsplash URLs.
 * Non-Unsplash external URLs are returned as-is (no proxy available in dev/production).
 */
export function optimizeImageUrl(url: string, width: number): string {
  if (!url) return '';
  
  // Return local assets, base64 data, or blob object URLs as-is
  if (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('/') ||
    url.startsWith('chrome-extension:')
  ) {
    return url;
  }

  try {
    // 1. Optimize Unsplash images directly via their query parameter API (runs on global CDN)
    if (url.includes('images.unsplash.com')) {
      const urlObj = new URL(url);
      
      // Enforce modern WebP format
      urlObj.searchParams.set('fm', 'webp');
      
      // Enforce requested width limit
      urlObj.searchParams.set('w', width.toString());
      
      // Enforce moderate quality compression (80 is high quality but small size)
      urlObj.searchParams.set('q', '80');
      
      // Ensure fit fits constraints
      if (!urlObj.searchParams.has('fit')) {
        urlObj.searchParams.set('fit', 'max');
      }
      
      return urlObj.toString();
    }

    // 2. For other external images, return as-is (no backend proxy available)
    return url;
  } catch (error) {
    console.warn('[imageOptimizer] Failed to parse URL, returning original:', url, error);
    return url;
  }
}
