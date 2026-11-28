import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'


import fs from 'fs'
import crypto from 'crypto'
import sharp from 'sharp'

function localCorsProxyPlugin() {
  return {
    name: 'local-cors-proxy',
    configureServer(server: any) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url?.startsWith('/api/proxy')) {
          const urlObj = new URL(req.url, `http://${req.headers.host}`);
          const targetUrl = urlObj.searchParams.get('url');
          if (!targetUrl) {
            res.statusCode = 400;
            res.end('Missing url parameter');
            return;
          }

          const widthParam = urlObj.searchParams.get('w');
          const targetWidth = widthParam ? parseInt(widthParam, 10) : 1200;

          // Generate an MD5 cache hash key based on the URL and width
          const cacheKey = crypto.createHash('md5').update(`${targetUrl}_${targetWidth}`).digest('hex');
          const cacheDir = path.resolve(__dirname, 'cache');
          const cacheFilePath = path.join(cacheDir, `${cacheKey}.webp`);

          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
          res.setHeader('Cache-Control', 'public, max-age=31536000');

          // Check if cached asset exists
          if (fs.existsSync(cacheFilePath)) {
            console.log(`[Local CORS Proxy] Cache HIT: ${targetUrl} (${targetWidth}px)`);
            res.setHeader('Content-Type', 'image/webp');
            res.end(fs.readFileSync(cacheFilePath));
            return;
          }

          try {
            console.log(`[Local CORS Proxy] Cache MISS: Fetching storefront asset: ${targetUrl}`);
            const fetchResponse = await fetch(targetUrl, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': targetUrl // Bypass hotlinking checks by matching target origin
              }
            });

            if (!fetchResponse.ok) {
              res.statusCode = fetchResponse.status;
              res.end(`Target server returned status: ${fetchResponse.status}`);
              return;
            }

            const buffer = await fetchResponse.arrayBuffer();
            const inputBuffer = Buffer.from(buffer);

            let outputBuffer = inputBuffer;
            let contentType = fetchResponse.headers.get('content-type') || 'image/jpeg';

            try {
              // Convert to WebP and resize using sharp to dramatically speed up page loads locally
              outputBuffer = await sharp(inputBuffer)
                .resize(targetWidth, null, { withoutEnlargement: true })
                .webp({ quality: 90 }) // High quality for retina readiness
                .toBuffer();
              contentType = 'image/webp';

              // Save to cache asynchronously (do not block serving the response)
              if (!fs.existsSync(cacheDir)) {
                fs.mkdirSync(cacheDir, { recursive: true });
              }
              fs.writeFileSync(cacheFilePath, outputBuffer);
              console.log(`[Local CORS Proxy] Cached optimized asset: ${cacheKey}.webp`);
            } catch (sharpError: any) {
              console.warn('[Local CORS Proxy] Sharp processing failed, returning original:', sharpError.message);
            }

            res.setHeader('Content-Type', contentType);
            res.end(outputBuffer);
          } catch (error: any) {
            console.error('[Local CORS Proxy] Error:', error);
            res.statusCode = 500;
            res.end(`Proxy failed: ${error.message}`);
          }
          return;
        }
        next();
      });
    }
  };
}

function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id: string) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    localCorsProxyPlugin(),
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (id.includes('react/') || id.includes('react-dom/') || id.includes('scheduler/')) {
              return 'vendor';
            }
            if (id.includes('motion') || id.includes('framer-motion')) {
              return 'animations';
            }
            if (id.includes('jspdf') || id.includes('recharts') || id.includes('d3') || id.includes('tesseract.js')) {
              return 'utils';
            }
            if (id.includes('lucide-react') || id.includes('@radix-ui') || id.includes('@mui')) {
              return 'ui-libs';
            }
          }
        }
      }
    }
  }
})
