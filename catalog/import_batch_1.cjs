/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TCA BATCH 1 IMPORT & SYNCHRONIZATION PIPELINE
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Coordinates the entire import pipeline:
 * 1. Loads Batch 1 products, compiled size charts, price listings, and mappings.
 * 2. Matches item codes to obtain wholesale/retail pricing.
 * 3. Builds and transforms products into standard Supabase (snake_case) & 
 *    Frontend static TS (camelCase) formats.
 * 4. Bulk upserts to Supabase using service role credentials (bypasses RLS).
 * 5. Rewrites e:\Projects\TCA\src\app\data\products.ts with merged items.
 *
 * Usage:  node catalog/import_batch_1.cjs
 * ═══════════════════════════════════════════════════════════════════════════════
 */

const fs = require('fs');
const path = require('path');

// Paths
const BATCH_1_PATH = path.join(__dirname, 'batch_1_completed_products.json');
const PRICE_LISTINGS_PATH = path.join(__dirname, 'TCA_Product_Price_Listings.json');
const MAPPING_PATH = 'E:/Projects/TCA/temp/size_charts/mapping.json';
const COMPILED_CHARTS_PATH = 'E:/Projects/TCA/temp/size_charts/compiled_charts.json';
const PRODUCTS_TS_PATH = 'E:/Projects/TCA/src/app/data/products.ts';

// Supabase Credentials
const SUPABASE_URL = 'https://qecfjauopwbtpcpyauvx.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlY2ZqYXVvcHdidHBjcHlhdXZ4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDA2ODQzOSwiZXhwIjoyMDk1NjQ0NDM5fQ.VSClNpoSMPc-1FdjZ5bJspPoNKTv8lLl8_kJbQduDr4';

// Hex Swatch Map
const COLOR_HEX_MAP = {
  'black': '#0f0f10',
  'white': '#f4f4f0',
  'grey': '#71717a',
  'gray': '#71717a',
  'dark grey': '#3f3f46',
  'dark gray': '#3f3f46',
  'light grey': '#a1a1aa',
  'light gray': '#a1a1aa',
  'cement grey': '#9ca3af',
  'green': '#2d5a27',
  'olive green': '#3f423b',
  'cement green': '#6b7c5e',
  'brown': '#6b4423',
  'maroon': '#6b1a1a',
  'red': '#b91c1c',
  'pink': '#ec4899',
  'light pink': '#f9a8d4',
  'yellow': '#eab308',
  'cream': '#f5f0e1',
  'cream color': '#f5f0e1',
  'navy blue': '#1e3a5f',
  'royal blue': '#2563eb',
  'sky blue': '#38bdf8',
  'khakhee': '#b8a98e',
  'khaki': '#b8a98e',
  'ash': '#8b8680',
  'washed green': '#7c9473',
  'olive': '#3f423b',
  'apricot': '#ffd0a9',
  'sand': '#e2caaa',
  'coffee': '#4b3c30',
  'blue': '#2563eb',
  'camo army green': '#4b5320',
  'army green': '#4b5320',
  'army black': '#1a1a1a',
  'light yellow': '#fef08a',
  'washed black': '#27272a',
  'black purple': '#3b0764',
  'dark green': '#14532d',
  'burgundy': '#7f1d1d',
  'dark purple': '#581c87',
  'army green': '#3f6212',
  'apricot color': '#fed7aa',
  'grey green': '#52525b',
  'camo': '#3f4f3f'
};

function getHexForColor(colorName) {
  const lower = (colorName || '').toLowerCase().trim().replace(/^\/?\\n/, '');
  return COLOR_HEX_MAP[lower] || '#71717a'; // fallback grey
}

// GSM list for filter
const GSMS = new Set([
  '165', '180', '190', '200', '210', '220', '230', '235', '240', '245', '250', 
  '255', '260', '270', '275', '280', '285', '290', '305', '310', '315', '320', 
  '325', '330', '340', '345', '350', '360', '365', '390', '400', '420', '430', 
  '440', '450', '500'
]);

// Extract unique product code tokens from titles
function extractCodes(str) {
  if (!str) return [];
  const cleanStr = str.replace(/set with[:：].*$/i, '');
  const regex = /\b([a-zA-Z]+-?[0-9]+|[0-9]{3,5})\b/g;
  const matches = cleanStr.match(regex);
  if (!matches) return [];

  const codes = [];
  for (const m of matches) {
    const norm = m.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (norm === '100') continue;
    if (GSMS.has(norm)) continue;
    if (norm === 'hsm' || norm === 'gsm' || norm === 'inch') continue;
    
    let cleanCode = norm;
    if (cleanCode.startsWith('c')) {
      if (cleanCode.startsWith('ck')) cleanCode = cleanCode.substring(1);
      else if (cleanCode.startsWith('cs')) cleanCode = cleanCode.substring(1);
      else if (cleanCode.startsWith('chl')) cleanCode = cleanCode.substring(3);
      else if (/^c\d+/.test(cleanCode)) cleanCode = cleanCode.substring(1);
    } else if (cleanCode.startsWith('b')) {
      if (/^b\d+/.test(cleanCode)) cleanCode = cleanCode.substring(1);
    } else if (cleanCode.startsWith('yp')) {
      continue;
    }
    
    if (cleanCode.length >= 3) {
      codes.push(cleanCode);
    }
  }
  return Array.from(new Set(codes));
}

// Category mappings from title/name
function mapCategory(item) {
  const title = (item.originalTitle || item.name || '').toLowerCase();
  const cat = (item.category || '').toLowerCase();

  if (title.includes('hoodie') || title.includes('jacket') || title.includes('bomber') || title.includes('outerwear') || cat.includes('outerwear')) {
    return 'outerwear';
  }
  if (title.includes('shorts') || title.includes('short') || title.includes('pants') || title.includes('pant') || title.includes('jogger') || title.includes('sweatpant') || title.includes('cargo') || cat.includes('utility') || cat.includes('shorts')) {
    return 'utility';
  }
  return 'tops'; // fallback for t-shirts, shirts, tank tops
}

// Standard base prices
function getCategoryBasePrice(item) {
  const nameLower = (item.name || item.originalTitle || '').toLowerCase();
  const category = mapCategory(item);
  
  if (nameLower.includes('hoodie')) return 180;
  if (nameLower.includes('crewneck')) return 150;
  if (nameLower.includes('jacket') || nameLower.includes('bomber')) return 250;
  if (nameLower.includes('t-shirt') || nameLower.includes('tee')) return 85;
  if (nameLower.includes('shorts') || nameLower.includes('short')) return 95;
  if (nameLower.includes('sweatpant') || nameLower.includes('pants') || nameLower.includes('jogger') || nameLower.includes('cargo')) return 140;
  if (nameLower.includes('shirt')) return 120;
  if (nameLower.includes('tank top') || nameLower.includes('vest')) return 85;
  
  if (category === 'tops') return 85;
  if (category === 'utility') return 140;
  if (category === 'outerwear') return 220;
  return 120;
}

// Retail & Wholesale Pricing
function getPricing(item, matchedPriceRow, matchedCode) {
  let basePrice = 0;
  let wholesaleVal = 0;
  let flatRateVal = 0;

  if (matchedPriceRow) {
    // Check for explicit flat rate price
    const flatRateStr = matchedPriceRow["Price ($USD) \n     Flat Rate"] || '';
    const flatRateMatch = flatRateStr.match(/(\d+(?:\.\d+)?)/);
    if (flatRateMatch) {
      flatRateVal = parseFloat(flatRateMatch[1]);
    }

    const wholesaleStr = matchedPriceRow["Wholesale Rate"] || '';
    const nums = wholesaleStr.match(/\$(\d+(?:\.\d+)?)/g);
    
    if (nums && nums.length > 0) {
      wholesaleVal = parseFloat(nums[0].replace('$', ''));
      if (nums.length > 1) {
        const lines = wholesaleStr.split('\n');
        for (const line of lines) {
          const cleanLine = line.toLowerCase();
          if (matchedCode && cleanLine.includes(matchedCode)) {
            const lineNums = line.match(/\$(\d+(?:\.\d+)?)/);
            if (lineNums) {
              wholesaleVal = parseFloat(lineNums[1]);
              break;
            }
          }
        }
      }
    }

    if (flatRateVal > 0) {
      basePrice = flatRateVal;
    } else if (wholesaleVal > 0) {
      basePrice = wholesaleVal * 10;
    } else {
      basePrice = getCategoryBasePrice(item);
    }
  } else {
    basePrice = getCategoryBasePrice(item);
  }

  // Extract GSM from title or blueprints
  let gsm = 280;
  const gsmMatch = (item.originalTitle || '').match(/(\d+)\s*gsm/i);
  if (gsmMatch) {
    gsm = parseInt(gsmMatch[1]);
  } else if (item.technicalBlueprints) {
    for (const b of item.technicalBlueprints) {
      const m = b.match(/(\d+)\s*gsm/i);
      if (m) {
        gsm = parseInt(m[1]);
        break;
      }
    }
  }

  let premium = 0;
  // Only add premium if there is no explicit flat rate price
  if (flatRateVal <= 0) {
    if (gsm >= 400) premium = 40;
    else if (gsm >= 350) premium = 25;
    else if (gsm >= 300) premium = 15;
    else if (gsm >= 250) premium = 5;
  }

  return {
    price: basePrice + premium,
    wholesale: wholesaleVal || (basePrice / 10),
    gsm: gsm
  };
}

// Auto Specs & Description
function generateSpecsAndDescription(item, gsm) {
  const title = item.originalTitle || item.name || '';
  const specs = [];
  
  if (gsm) {
    specs.push(`${gsm}GSM Heavyweight Construction`);
  }

  if (title.toLowerCase().includes('waffle')) {
    specs.push('Premium Waffle Knit Fabric');
  } else if (title.toLowerCase().includes('cotton')) {
    specs.push('100% Combed Premium Cotton');
  } else if (title.toLowerCase().includes('bamboo')) {
    specs.push('Bamboo Cotton Blend Fabric');
  } else if (title.toLowerCase().includes('mesh')) {
    specs.push('Sport Mesh Breathable Fabric');
  } else {
    specs.push('High-Density Premium Fabric');
  }

  if (title.toLowerCase().includes('wash') || title.toLowerCase().includes('washed')) {
    specs.push('Signature Acid Wash Treatment');
  }
  if (title.toLowerCase().includes('distressed') || title.toLowerCase().includes('ripped') || title.toLowerCase().includes('damage')) {
    specs.push('Custom Distressed Edge Details');
  }
  if (title.toLowerCase().includes('spray')) {
    specs.push('Hand-Sprayed Gradient Finish');
  }

  specs.push('Reinforced Double-Needle Stitched Seams');
  specs.push('Pre-Shrunk Wash Treatment');
  
  const nameCapitalized = title.replace(/#\d+GSM/gi, '').replace(/YP-\d+/gi, '').replace(/C-/gi, '').trim();
  const cleanName = nameCapitalized.charAt(0).toUpperCase() + nameCapitalized.slice(1).toLowerCase();
  const description = `${cleanName} is meticulously crafted with high-fidelity construction to deliver outstanding structure and ultimate comfort. Designed with a perfect relaxed street silhouette, it features custom hardware and reinforced seam bindings that serve as a cornerstone for modern styling.`;

  return { specs, description };
}

// Bulk Upload function
async function uploadToDb(products) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/products`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(products)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase upload failed: ${response.status} - ${errorText}`);
  }

  return response.status;
}

// Main Routine
async function main() {
  console.log('---------------------------------------------------------');
  console.log('  TCA BATCH 1 BULK IMPORT PIPELINE');
  console.log('---------------------------------------------------------');

  // Load resources
  const batch1Products = JSON.parse(fs.readFileSync(BATCH_1_PATH, 'utf8'));
  const priceListings = JSON.parse(fs.readFileSync(PRICE_LISTINGS_PATH, 'utf8'));
  const mapping = JSON.parse(fs.readFileSync(MAPPING_PATH, 'utf8'));
  const compiledCharts = JSON.parse(fs.readFileSync(COMPILED_CHARTS_PATH, 'utf8'));

  console.log(`Loaded ${batch1Products.length} Batch 1 products.`);
  console.log(`Loaded compiled size charts for ${Object.keys(compiledCharts).length} index keys.`);

  const dbUpsertList = [];
  const frontendProductList = [];

  for (const item of batch1Products) {
    const id = item.sku.toLowerCase();
    
    // Match pricing
    const title = item.originalTitle || item.name || '';
    const sku = item.originalSku || item.sku || '';
    const titleCodes = extractCodes(title);
    const skuCodes = extractCodes(sku);
    const allCodes = Array.from(new Set([...titleCodes, ...skuCodes]));

    let foundPriceRow = null;
    let matchedCode = null;

    for (const code of allCodes) {
      foundPriceRow = priceListings.find(pl => {
        const itemCode = (pl["ITEM (Product #)"] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        return itemCode === code && itemCode.length > 0;
      });
      if (foundPriceRow) {
        matchedCode = code;
        break;
      }
      foundPriceRow = priceListings.find(pl => {
        const itemCode = (pl["ITEM (Product #)"] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const features = (pl["Key Features"] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const rate = (pl["Wholesale Rate"] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        return (itemCode.includes(code) || features.includes(code) || rate.includes(code)) && code.length >= 3;
      });
      if (foundPriceRow) {
        matchedCode = code;
        break;
      }
    }

    const { price, wholesale, gsm } = getPricing(item, foundPriceRow, matchedCode);
    const priceString = `$${price} USD`;

    // Map Size Chart
    let sizeChart = null;
    if (mapping[item.sku]) {
      const idx = mapping[item.sku].chartIndex;
      const chartKey = `chart_${idx}.png` in compiledCharts ? `chart_${idx}.png` : `chart_${idx}.jpg`;
      sizeChart = compiledCharts[chartKey] || null;
    }

    // Map Colors
    const colorsMapped = [];
    if (item.colors && Array.isArray(item.colors)) {
      for (const col of item.colors) {
        if (typeof col === 'string') {
          const colImages = (item.colorImages && item.colorImages[col]) || [];
          colorsMapped.push({
            name: col,
            hex: getHexForColor(col),
            image: colImages[0] || ''
          });
        } else if (col && typeof col === 'object') {
          const colImages = col.images || [];
          colorsMapped.push({
            name: col.name,
            hex: getHexForColor(col.name),
            image: colImages[0] || col.image || ''
          });
        }
      }
    }

    // Specs and Description
    let specs = item.technicalBlueprints || [];
    let description = item.description || '';
    if (specs.length === 0 || !description) {
      const generated = generateSpecsAndDescription(item, gsm);
      if (specs.length === 0) specs = generated.specs;
      if (!description) description = generated.description;
    }

    // Sizes
    const sizesMapped = (item.sizes || []).map(s => s === '2XL' ? 'XXL' : s);

    // Categories
    const categoryMapped = mapCategory(item);

    // List of images
    const imagesList = [item.primaryImage, item.secondaryImage].filter(Boolean);
    if (item.gallery && Array.isArray(item.gallery)) {
      for (const g of item.gallery) {
        if (g && !imagesList.includes(g)) imagesList.push(g);
      }
    }
    for (const c of colorsMapped) {
      if (c.image && !imagesList.includes(c.image)) {
        imagesList.push(c.image);
      }
    }

    const nameUpper = (item.name || item.originalTitle || 'Unnamed Product')
      .replace(/#\d+GSM/gi, '')
      .replace(/YP-\d+/gi, '')
      .replace(/C-/gi, '')
      .trim()
      .toUpperCase();

    // ───────────────── DB FORMAT (snake_case) ─────────────────
    const dbProduct = {
      id: id,
      name: nameUpper,
      category: categoryMapped,
      price: price,
      price_string: priceString,
      image: item.primaryImage || '',
      alt_image: item.secondaryImage || '',
      description: description,
      colors: colorsMapped,
      sizes: sizesMapped,
      specs: specs,
      images: imagesList,
      size_chart: sizeChart,
      has_changes: false,
      stock: 50,
      public_data: {
        name: nameUpper,
        category: categoryMapped,
        price: price,
        price_string: priceString,
        image: item.primaryImage || '',
        alt_image: item.secondaryImage || '',
        description: description,
        colors: colorsMapped,
        sizes: sizesMapped,
        specs: specs,
        images: imagesList,
        size_chart: sizeChart,
        stock: 50,
        scarcity_markup: false
      }
    };

    // ───────────────── FRONTEND FORMAT (camelCase) ─────────────────
    const frontProduct = {
      id: id,
      name: nameUpper,
      category: categoryMapped,
      price: price,
      priceString: priceString,
      image: item.primaryImage || '',
      altImage: item.secondaryImage || '',
      description: description,
      colors: colorsMapped,
      sizes: sizesMapped,
      specs: specs,
      stock: 50,
      scarcityMarkup: false,
      sizeChart: sizeChart
    };

    dbUpsertList.push(dbProduct);
    frontendProductList.push(frontProduct);
  }

  // 1. Write dbUpsertList in database
  console.log(`Upserting ${dbUpsertList.length} products to Supabase...`);
  try {
    const status = await uploadToDb(dbUpsertList);
    console.log(`✓ Supabase Upsert Successful (HTTP ${status}).`);
  } catch (err) {
    console.error(`✗ Supabase Upload Failed!`);
    console.error(err);
    process.exit(1);
  }

  // 2. Rewrite products.ts static file
  console.log(`Synchronizing local storefront data file...`);
  
  // Base products that were already in the file:
  const baseProducts = [
    {
      id: "m-hoodie-01",
      name: "TCA-01 HEAVYWEIGHT CROP HOODIE",
      category: "outerwear",
      price: 220,
      priceString: "$220 USD",
      image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
      altImage: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500",
      description: "Premium heavyweight boxy crop hoodie engineered with modular double-stitch seam reinforcement and industrial custom components.",
      specs: [
        "420GSM Heavyweight French Terry",
        "100% Combed Organic Cotton",
        "Reinforced double-layered hood",
        "Industrial modular cuffs"
      ],
      colors: [
        { name: "Onyx Black", hex: "#0f0f10", image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080" },
        { name: "Core Grey", hex: "#71717a", image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080" }
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: 12,
      scarcityMarkup: true,
      sizeChart: {
        headers: ['SIZE', 'LENGTH (cm)', 'BUST (cm)', 'SHOULDER (cm)', 'SLEEVE (cm)', 'RECOMMENDED WEIGHT (kg)', 'RECOMMENDED HEIGHT (cm)'],
        rows: [
          ['S', '62', '70', '64', '52', '45-55', '160-170'],
          ['M', '64', '72', '66', '53', '55-65', '165-175'],
          ['L', '66', '74', '68', '54', '60-75', '170-180'],
          ['XL', '68', '76', '70', '55', '70-85', '175-185'],
          ['XXL', '70', '78', '72', '56', '75-90', '180-195']
        ]
      }
    },
    {
      id: "m-bomber-02",
      name: "TCA-02 TECHNICAL CROPPED BOMBER",
      category: "outerwear",
      price: 350,
      priceString: "$350 USD",
      image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
      altImage: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500",
      description: "Cropped utility technical bomber jacket constructed from high-grade water-resistant nylon shell membrane with a lightweight mesh lining.",
      specs: [
        "Water-resistant nylon outer membrane",
        "Internal thermal insulation core",
        "Modular side pocket bounds",
        "Custom branded steel zip bounds"
      ],
      colors: [
        { name: "Raw Black", hex: "#0a0a0a", image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080" }
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: 2,
      scarcityMarkup: true,
      sizeChart: {
        headers: ['SIZE', 'LENGTH (cm)', 'BUST (cm)', 'SHOULDER (cm)', 'SLEEVE (cm)', 'RECOMMENDED WEIGHT (kg)', 'RECOMMENDED HEIGHT (cm)'],
        rows: [
          ['S', '62', '70', '64', '52', '45-55', '160-170'],
          ['M', '64', '72', '66', '53', '55-65', '165-175'],
          ['L', '66', '74', '68', '54', '60-75', '170-180'],
          ['XL', '68', '76', '70', '55', '70-85', '175-185'],
          ['XXL', '70', '78', '72', '56', '75-90', '180-195']
        ]
      }
    },
    {
      id: "m-cargo-03",
      name: "TCA-03 ARTICULATED TWILL CARGOS",
      category: "utility",
      price: 280,
      priceString: "$280 USD",
      image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
      altImage: "https://images.unsplash.com/photo-1617137968427-85924c800a22?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
      description: "Articulated double-knee heavyweight twill utility cargo pants featuring signature modular storage pockets and adjustable hem cinches.",
      specs: [
        "400GSM Heavyweight cotton twill",
        "Articulated double-knee reinforcements",
        "6-Pocket signature modular bounds",
        "Tactile metal hardware fasteners"
      ],
      colors: [
        { name: "Wolf Grey", hex: "#4b5563", image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080" }
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: 8,
      scarcityMarkup: false,
      sizeChart: {
        headers: ['SIZE', 'LENGTH (cm)', 'BUST (cm)', 'SHOULDER (cm)', 'SLEEVE (cm)', 'RECOMMENDED WEIGHT (kg)', 'RECOMMENDED HEIGHT (cm)'],
        rows: [
          ['S', '62', '70', '64', '52', '45-55', '160-170'],
          ['M', '64', '72', '66', '53', '55-65', '165-175'],
          ['L', '66', '74', '68', '54', '60-75', '170-180'],
          ['XL', '68', '76', '70', '55', '70-85', '175-185'],
          ['XXL', '70', '78', '72', '56', '75-90', '180-195']
        ]
      }
    },
    {
      id: "m-tee-04",
      name: "TCA-04 SIGNATURE OVERSIZED TEE",
      category: "tops",
      price: 120,
      priceString: "$120 USD",
      image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
      altImage: "https://images.unsplash.com/photo-1620799139587-2159d7296275?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=500",
      description: "Signature oversized drop-shoulder tee manufactured from premium heavyweight 280gsm cotton jersey with a tight rib collar detail.",
      specs: [
        "280GSM Heavyweight compact jersey",
        "100% Combed cotton structure",
        "Tight 1.2-inch neck rib detail",
        "Durable double-stitch bounds"
      ],
      colors: [
        { name: "Chalk White", hex: "#f4f4f0", image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080" },
        { name: "Onyx Black", hex: "#161835?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600" }
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: 15,
      scarcityMarkup: false,
      sizeChart: {
        headers: ['SIZE', 'LENGTH (cm)', 'BUST (cm)', 'SHOULDER (cm)', 'SLEEVE (cm)', 'RECOMMENDED WEIGHT (kg)', 'RECOMMENDED HEIGHT (cm)'],
        rows: [
          ['S', '62', '70', '64', '52', '45-55', '160-170'],
          ['M', '64', '72', '66', '53', '55-65', '165-175'],
          ['L', '66', '74', '68', '54', '60-75', '170-180'],
          ['XL', '68', '76', '70', '55', '70-85', '175-185'],
          ['XXL', '70', '78', '72', '56', '75-90', '180-195']
        ]
      }
    }
  ];

  const allMergedProducts = [...baseProducts, ...frontendProductList];

  const staticContent = `import { CatalogProduct } from '../types';

export const CATALOG_PRODUCTS: CatalogProduct[] = ${JSON.stringify(allMergedProducts, null, 2)};
`;

  fs.writeFileSync(PRODUCTS_TS_PATH, staticContent, 'utf8');
  console.log(`✓ Storefront synchronized. Wrote merged collection to src/app/data/products.ts.`);
  console.log('---------------------------------------------------------');
  console.log(`  IMPORT COMPLETE: ${dbUpsertList.length} Batch 1 products loaded & synced successfully.`);
  console.log('---------------------------------------------------------');
}

main().catch(err => {
  console.error('FATAL ERROR DURING IMPORT:', err);
  process.exit(1);
});
