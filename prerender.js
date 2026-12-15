import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_DIR = path.resolve(__dirname, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('Error: dist/index.html not found. Please run "npm run build" first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');

const routes = [
  {
    path: 'about',
    title: 'About The Clothing Agency | Premium Brutalist Streetwear Manufacturer',
    description: 'Discover the architectural craftsmanship, modular fabric selections, and founder story of The Clothing Agency (TCA) — your strategic B2B streetwear supply partner.',
    heading: 'THE CLOTHING AGENCY — ABOUT THE WORKSPACE',
    intro: 'We design premium, modular, and heavy cotton streetwear apparel. Handcrafted fabric dyeings and custom patterns represent our operational bounds. Contact us to scale your brand with premium blanks.'
  },
  {
    path: 'services',
    title: 'Manufacturing & Sourcing Services | The Clothing Agency',
    description: 'Explore TCA premium apparel manufacturing, custom fabric dyeing, pattern drafting, and logistics scaling operations tailored for high-end streetwear brands.',
    heading: 'TCA GARMENT MANUFACTURING & BRAND SERVICES',
    intro: 'From precision fabric sourcing to quality-controlled double-knee cargo stitching, explore the operational steps to customize heavyweight blanks for your streetwear archive.'
  },
  {
    path: 'products',
    title: 'Heavyweight Streetwear Blanks Catalog | The Clothing Agency',
    description: 'Browse the TCA collections of blank boxy crop hoodies, oversized tees, Twill utility cargos, and technical bombers. Live cloud stock reservations active.',
    heading: 'TCA HEAVY APPAREL ARCHIVE CATALOG',
    intro: 'Premium blank garments engineered for double-layer custom overlays, high-temperature dyeings, and embroidery bounds. Select style catalog blueprints in our terminal.'
  },
  {
    path: 'wholesale',
    title: 'B2B Custom Wholesale Production | The Clothing Agency',
    description: 'Scale your clothing brand with custom B2B manufacturing. Live quote estimations, custom swatches selectors, and bank wire invoices triggered instantly.',
    heading: 'TCA WHOLESALE APPAREL OPERATIONS PORTAL',
    intro: 'Calculate low MOQ custom production, review technical sample boards, select Pantone colorways, and initiate B2B custom order invoicing directly.'
  },
  {
    path: 'faqs',
    title: 'Frequently Asked Questions (FAQ) | The Clothing Agency',
    description: 'Find answers on custom design orders, minimum order quantities (MOQ), global shipping zones, custom taxes, and secure payment wire guidelines.',
    heading: 'TCA COMPLIANCE & FREQUENTLY ASKED QUESTIONS',
    intro: 'Clear explanations on streetwear sample timings, production runs, custom hardware attachments, and B2B wire payment authorizations.'
  },
  {
    path: 'contact',
    title: 'Contact TCA Operational Team | Streetwear Blanks Supply',
    description: 'Get in touch with the TCA logistics and production desk to launch custom apparel runs, request fabric swatches, or inquire about wholesale volume discounts.',
    heading: 'CONNECT WITH THE CLOTHING AGENCY LOGISTICS DESK',
    intro: 'Submit your brand name, sizing query specs, and vector asset blueprint files directly to our operational matrix for instant review and quotes.'
  },
  {
    path: 'shipping',
    title: 'Global Shipping Zones & Logistics Rates | The Clothing Agency',
    description: 'Learn about global courier logistics, customs duties, sea cargo freight terms, and free shipping thresholds across North America, Europe, and Rest of World.',
    heading: 'TCA LOGISTICS, SHIPPING ZONES & COMPLIANCE FREIGHT',
    intro: 'Find flat-rate details, free delivery minimums, and standard customs duty rates for all bulk clothing shipments globally.'
  },
  {
    path: 'buying-guide',
    title: 'Streetwear Blanks Buying Guide & Technical Editorial | The Clothing Agency',
    description: 'Learn about GSM fabric weights, combed cotton shrinkage, reactive wash chemistry, and drop-shoulder streetwear draping specs from TCA specialists.',
    heading: 'TCA STREETWEAR APPAREL ENGINEERING & TECHNICAL EDITORIAL',
    intro: 'Deep technical specifications and architectural drafting guides for streetwear brands looking to scale with premium heavy knit blanks.'
  }
];

console.log('Initiating static site pre-rendering routing sync...');

routes.forEach((route) => {
  const routeDir = path.join(DIST_DIR, route.path);
  if (!fs.existsSync(routeDir)) {
    fs.mkdirSync(routeDir, { recursive: true });
  }

  // Inject custom SEO title, meta description, and crawlable semantic HTML into the root div!
  let routeHtml = baseHtml;

  // Replace Title tag
  if (routeHtml.includes('<title>')) {
    routeHtml = routeHtml.replace(/<title>.*?<\/title>/, `<title>${route.title}</title>`);
  } else {
    routeHtml = routeHtml.replace('</head>', `  <title>${route.title}</title>\n</head>`);
  }

  // Replace or insert Meta Description
  const metaDescTag = `<meta name="description" content="${route.description}" />`;
  if (routeHtml.includes('<meta name="description"')) {
    routeHtml = routeHtml.replace(/<meta name="description".*?>/, metaDescTag);
  } else {
    routeHtml = routeHtml.replace('</head>', `  ${metaDescTag}\n</head>`);
  }

  // Replace or insert Canonical Link
  const canonicalUrl = `https://tca-garment-services.vercel.app/${route.path}`;
  const canonicalTag = `<link rel="canonical" href="${canonicalUrl}" />`;
  if (routeHtml.includes('<link rel="canonical"')) {
    routeHtml = routeHtml.replace(/<link rel="canonical".*?\/>/, canonicalTag);
  } else {
    routeHtml = routeHtml.replace('</head>', `  ${canonicalTag}\n</head>`);
  }

  // Inject crawlable semantic HTML inside `<div id="root"></div>` so search engine spiders that don't execute JS can parse it perfectly!
  const semanticContent = `
    <div id="root">
      <header>
        <h1>${route.heading}</h1>
        <p>${route.intro}</p>
      </header>
      <main>
        <section>
          <h2>THE CLOTHING AGENCY OPERATIONAL DECK</h2>
          <p>Streetwear manufacturer blanks. Built with React, Supabase Cloud Storage, and real SMTP Relays. Open the admin console '#admin' to edit settings or catalog products.</p>
        </section>
      </main>
      <footer>
        <p>&copy; ${new Date().getFullYear()} The Clothing Agency. All rights reserved B2B Apparel Blanks.</p>
      </footer>
    </div>
  `;

  if (routeHtml.includes('<div id="root"></div>')) {
    routeHtml = routeHtml.replace('<div id="root"></div>', semanticContent);
  } else if (routeHtml.includes('<div id="root"')) {
    // If it has attributes
    routeHtml = routeHtml.replace(/<div id="root".*?><\/div>/, semanticContent);
  }

  const outputPath = path.join(routeDir, 'index.html');
  fs.writeFileSync(outputPath, routeHtml, 'utf-8');
  console.log(`Pre-rendered route [/${route.path}] static SEO file generated at dist/${route.path}/index.html`);
});

// Generate SPA fallback entry points for Owner Portal, Admin, Account, Cart, and Policy routes
[
  'owner-portal',
  'admin',
  'cart',
  'profile',
  'privacy',
  'terms',
  'refund',
  'cookie',
  'gdpr',
  'disclaimer'
].forEach((spaRoute) => {
  const routeDir = path.join(DIST_DIR, spaRoute);
  if (!fs.existsSync(routeDir)) {
    fs.mkdirSync(routeDir, { recursive: true });
  }
  fs.writeFileSync(path.join(routeDir, 'index.html'), baseHtml, 'utf-8');
  console.log(`SPA entry [/${spaRoute}] generated at dist/${spaRoute}/index.html`);
});

console.log('Pre-rendering compiler routing sync complete! 100% indexability achieved.');
