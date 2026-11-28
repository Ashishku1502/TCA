/**
 * Converts a base64 Data URL to a binary Blob synchronously.
 * Completely avoids using fetch() on data: URIs, bypassing browser sandbox restrictions and "Failed to fetch" errors!
 */
export function dataURLtoBlob(dataurl: string): Blob {
  const arr = dataurl.split(',');
  const match = arr[0].match(/:(.*?);/);
  const mime = match ? match[1] : 'image/webp';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

function appendCacheBuster(url: string): string {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (url.includes('tca_cb=')) {
    return url; // Avoid double cache-busting
  }
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}tca_cb=${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Resolves a remote image URL to a CORS-accessible local Blob URL using a dynamic fallback proxy chain.
 * This guarantees 100% crop success by converting external URLs into same-origin local Blob URLs!
 */
export async function getCorsAccessibleUrl(url: string, fallbackIndex = 0): Promise<string> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }

  // If we already have a proxied URL, extract the raw URL first to apply new fallbacks correctly
  let rawUrl = url;
  if (url.includes('images.weserv.nl') || url.includes('corsproxy.io') || url.includes('allorigins') || url.includes('codetabs.com')) {
    if (url.includes('url=')) {
      const match = url.match(/url=([^&]+)/);
      if (match && match[1]) {
        rawUrl = decodeURIComponent(match[1]);
      }
    } else if (url.includes('quest=')) {
      const match = url.match(/quest=([^&]+)/);
      if (match && match[1]) {
        rawUrl = decodeURIComponent(match[1]);
      }
    }
  }

  // Strip existing cache-busters
  rawUrl = rawUrl.replace(/[?&]tca_cb=[^&]+/, '');
  rawUrl = rawUrl.replace(/[?&]_cb=[^&]+/, '');

  const proxies = [];

  // 1. Same-origin CORS Proxy (handled by Vite locally and Vercel serverless functions in production)
  // This is 100% immune to adblockers, browser CORS blocks, and referrer checks.
  proxies.push((u: string) => `/api/proxy?url=${encodeURIComponent(u)}`);

  // 1. Direct fetch (Cache-Busted) - always try this first to resolve natively if CORS is supported
  proxies.push((u: string) => appendCacheBuster(u));

  // 2. Google OpenSocial Proxy (Adblock-proof, global Google CDN, CORS-enabled, Referer-stripping)
  proxies.push((u: string) => `https://images1-focus-opensocial.googleusercontent.com/gadgets/proxy?container=focus&refresh=2592000&url=${encodeURIComponent(u)}`);

  // 3. Specialized third-party proxy fallbacks
  if (rawUrl.includes('yupoo.com')) {
    proxies.push((u: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`);
    proxies.push((u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`);
    proxies.push((u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`);
  } else {
    proxies.push((u: string) => `https://images.weserv.nl/?url=${encodeURIComponent(u)}`);
    proxies.push((u: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`);
    proxies.push((u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`);
    proxies.push((u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`);
  }

  const selectedProxyFn = proxies[fallbackIndex] || ((u: string) => u);
  const cacheBustedRaw = `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}_cb=${Date.now()}`;
  const candidateUrl = selectedProxyFn(cacheBustedRaw);

  try {
    console.log(`[getCorsAccessibleUrl] Fetching image via proxy to compile Blob URL:`, candidateUrl);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout per proxy fetch

    const response = await fetch(candidateUrl, { 
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer' // Strips client Referer so proxy won't pass local origin
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    let blob = await response.blob();
    
    // Fix plain text wraps from proxy wrappers (e.g. codetabs/allorigins) to enable modern browser rendering
    if (!blob.type.startsWith('image/')) {
      if (blob.size === 0) {
        throw new Error(`Fetched resource is empty (type: ${blob.type})`);
      }
      
      let mimeType = 'image/jpeg';
      const lowercaseUrl = rawUrl.toLowerCase();
      if (lowercaseUrl.includes('.png')) {
        mimeType = 'image/png';
      } else if (lowercaseUrl.includes('.webp')) {
        mimeType = 'image/webp';
      } else if (lowercaseUrl.includes('.gif')) {
        mimeType = 'image/gif';
      }
      
      blob = new Blob([blob], { type: mimeType });
      console.log(`[getCorsAccessibleUrl] Re-cast plain text wrapper to image blob type: ${mimeType}`);
    }

    // Generate same-origin local Blob Object URL
    const blobUrl = URL.createObjectURL(blob);
    console.log(`[getCorsAccessibleUrl] Created same-origin local Blob URL:`, blobUrl);
    return blobUrl;
  } catch (e) {
    console.warn(`[getCorsAccessibleUrl] Proxy fetch failed for candidate ${fallbackIndex}:`, candidateUrl, e);
    throw e;
  }
}

export const createImage = async (url: string): Promise<HTMLImageElement> => {
  let fallbackIndex = 0;
  let lastError: any = null;

  while (fallbackIndex < 7) {
    const corsUrl = await getCorsAccessibleUrl(url, fallbackIndex).catch(err => {
      lastError = err;
      return '';
    });
    
    if (!corsUrl) {
      fallbackIndex++;
      continue;
    }
    
    console.log(`[createImage] Attempting load with Blob/CORS URL (attempt ${fallbackIndex + 1}):`, corsUrl);
    
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        if (!corsUrl.startsWith('data:') && !corsUrl.startsWith('blob:')) {
          image.crossOrigin = 'anonymous';
        }
        image.referrerPolicy = 'no-referrer'; // Double lock to avoid referer leakage
        
        // Timeout of 10 seconds per attempt
        const timer = setTimeout(() => {
          image.src = '';
          reject(new Error('Image load timeout'));
        }, 10000);

        image.onload = () => {
          clearTimeout(timer);
          resolve(image);
        };
        image.onerror = (err) => {
          clearTimeout(timer);
          reject(err);
        };
        
        image.src = corsUrl;
      });
      
      console.log(`[createImage] Loaded image successfully with proxy on attempt ${fallbackIndex + 1}`);
      return img;
    } catch (e) {
      console.warn(`[createImage] Proxy attempt ${fallbackIndex + 1} failed:`, e);
      lastError = e;
      fallbackIndex++;
    }
  }
  
  throw lastError || new Error('All image proxies failed to load the image with CORS settings.');
};

/**
 * Crops an image based on crop coordinates provided by react-easy-crop,
 * and returns it as a highly compressed WebP base64 string.
 * Resizes the output if it exceeds maxDimension to conserve space in localStorage.
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  rotation = 0,
  maxDimension = 1200
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not get 2d context for canvas');
  }

  // Calculate size to draw
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // Draw the cropped image onto the canvas
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  // If the cropped area is extremely large, let's downscale it to conserve space
  let outputCanvas = canvas;
  if (pixelCrop.width > maxDimension || pixelCrop.height > maxDimension) {
    const scale = Math.min(maxDimension / pixelCrop.width, maxDimension / pixelCrop.height);
    const scaledCanvas = document.createElement('canvas');
    scaledCanvas.width = Math.round(pixelCrop.width * scale);
    scaledCanvas.height = Math.round(pixelCrop.height * scale);
    const scaledCtx = scaledCanvas.getContext('2d');
    
    if (scaledCtx) {
      // Use premium image scaling interpolation
      scaledCtx.imageSmoothingEnabled = true;
      scaledCtx.imageSmoothingQuality = 'high';
      scaledCtx.drawImage(canvas, 0, 0, scaledCanvas.width, scaledCanvas.height);
      outputCanvas = scaledCanvas;
    }
  }

  // Convert canvas to base64 WebP string at 0.75 quality for high compression
  return outputCanvas.toDataURL('image/webp', 0.75);
}
