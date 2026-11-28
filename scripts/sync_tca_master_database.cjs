const fs = require('fs');
const path = require('path');
const https = require('https');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from .env if present
function loadEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    for (const line of envContent.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}
loadEnv();

// 1. Google Sheet & Supabase Configuration
const SPREADSHEET_ID = '1yoml8mUfDWLUV3lSmUfbIZfYu1Xqa5kzE-fAV5sxRek';
const SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv`;

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://qecfjauopwbtpcpyauvx.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY in environment or .env file.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchUrl(res.headers.location));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to fetch sheet. Status: ${res.statusCode}`));
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

// RFC 4180 compliant CSV parser
function parseCSV(text) {
  const rows = [];
  let row = [];
  let entry = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        entry += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(entry.trim());
      entry = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && next === '\n') i++;
      row.push(entry.trim());
      if (row.some(val => val.length > 0)) {
        rows.push(row);
      }
      row = [];
      entry = '';
    } else {
      entry += char;
    }
  }

  if (entry.length > 0 || row.length > 0) {
    row.push(entry.trim());
    if (row.some(val => val.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

// Color hex fallback map
const COLOR_MAP = {
  'black': '#0f0f10',
  'white': '#f4f4f0',
  'grey': '#71717a',
  'gray': '#71717a',
  'cement': '#9ca3af',
  'olive': '#3f423b',
  'green': '#2d5a27',
  'brown': '#6b4423',
  'navy': '#1e3a5f',
  'blue': '#2563eb',
  'cream': '#f5f0e1',
  'sand': '#e2caaa',
  'khaki': '#b8a98e',
  'yellow': '#eab308',
  'red': '#b91c1c',
  'burgundy': '#7f1d1d'
};

function parseColors(colorsStr) {
  if (!colorsStr) return [{ name: 'Core Black', hex: '#0f0f10' }];
  
  // Extract colors from string
  const rawList = colorsStr.split(/[\n,;/]/).map(s => s.trim()).filter(Boolean);
  const colors = [];

  for (const item of rawList) {
    const cleaned = item.replace(/https?:\/\/\S+/g, '').replace(/[^a-zA-Z\s]/g, '').trim();
    if (!cleaned || cleaned.length < 2) continue;
    
    let hex = '#71717a';
    const lower = cleaned.toLowerCase();
    for (const [key, value] of Object.entries(COLOR_MAP)) {
      if (lower.includes(key)) {
        hex = value;
        break;
      }
    }
    colors.push({ name: cleaned, hex });
  }

  return colors.length > 0 ? colors : [{ name: 'Core Black', hex: '#0f0f10' }];
}

async function runSync() {
  console.log(`🌐 [1/4] Connecting to Google Sheet TCA_MASTER_DATABASE...`);
  console.log(`URL: ${SHEET_CSV_URL}`);

  const rawCSV = await fetchUrl(SHEET_CSV_URL);
  console.log(`✅ [1/4] Downloaded ${Math.round(rawCSV.length / 1024)} KB of spreadsheet data.`);

  console.log(`📊 [2/4] Parsing CSV rows...`);
  const rows = parseCSV(rawCSV);
  console.log(`Parsed total rows: ${rows.length}`);

  if (rows.length < 2) {
    throw new Error('Spreadsheet does not contain data.');
  }

  const header = rows[0];
  console.log('Headers found:', header.filter(Boolean).slice(0, 8));

  // Locate column indices dynamically
  let nameCol = -1;
  let skuCol = -1;
  let catCol = -1;
  let descCol = -1;
  let img1Col = -1;
  let img2Col = -1;
  let colorsCol = -1;
  let chartCol = -1;
  let specsCol = -1;

  for (let c = 0; c < header.length; c++) {
    const h = (header[c] || '').toLowerCase();
    if (h.includes('sequential sku') || h === 'sku id' || (h === 'sku' && c > 5)) skuCol = c;
    if (h === 'product name' && c > nameCol) nameCol = c;
    if (h === 'category' && c > catCol) catCol = c;
    if (h.includes('description') || h.includes('fit')) descCol = c;
    if (h.includes('technical') || h.includes('blueprint')) specsCol = c;
    if (h.includes('primary image 1') || h === 'main image') img1Col = c;
    if (h.includes('primary image 2')) img2Col = c;
    if (h.includes('colors')) colorsCol = c;
    if (h.includes('size chart')) chartCol = c;
  }

  // Fallbacks if columns are shifted
  if (skuCol === -1) skuCol = 9;
  if (nameCol === -1) nameCol = 8;
  if (catCol === -1) catCol = 10;
  if (specsCol === -1) specsCol = 11;
  if (descCol === -1) descCol = 12;
  if (img1Col === -1) img1Col = 14;
  if (img2Col === -1) img2Col = 15;
  if (colorsCol === -1) colorsCol = 16;
  if (chartCol === -1) chartCol = 17;

  console.log(`Detected column layout:`, {
    skuCol, nameCol, catCol, specsCol, descCol, img1Col, img2Col, colorsCol, chartCol
  });

  const productsToUpsert = [];
  const seenSkus = new Set();

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    let sku = (row[skuCol] || '').trim();

    // Check if another column holds the TCA-SKU
    if (!sku.startsWith('TCA-SKU')) {
      const found = row.find(v => /^TCA-SKU-\d+/i.test(v));
      if (found) sku = found.trim();
    }

    if (!sku || !sku.startsWith('TCA-SKU')) continue;

    const id = sku.toLowerCase();
    if (seenSkus.has(id)) continue;
    seenSkus.add(id);

    const name = (row[nameCol] || 'Streetwear Apparel').trim();
    let category = (row[catCol] || 'tops').toLowerCase().trim();
    if (category.includes('fleece') || category.includes('hoodie')) category = 'tops';
    if (category.includes('pant') || category.includes('bottom')) category = 'bottoms';
    if (category.includes('outerwear') || category.includes('jacket')) category = 'outerwear';
    if (category.includes('accessory') || category.includes('hat')) category = 'accessories';

    const desc = (row[descCol] || 'Crafted with premium heavyweight fabric and contemporary streetwear silhouette.').trim();
    const specsRaw = (row[specsCol] || '').trim();
    const specs = specsRaw ? specsRaw.split(/[\n;]/).map(s => s.trim()).filter(Boolean) : [
      'Heavyweight Fabric Construction',
      'Relaxed Oversized Fit',
      'Reinforced Seam Stitching'
    ];

    const img1 = (row[img1Col] || '').trim();
    const img2 = (row[img2Col] || '').trim();
    const sizeChart = (row[chartCol] || '').trim();
    const colors = parseColors(row[colorsCol]);

    // Compute realistic price based on category
    let price = 145;
    if (category === 'tops') price = 165;
    if (category === 'outerwear') price = 245;
    if (category === 'bottoms') price = 155;
    if (category === 'accessories') price = 85;

    productsToUpsert.push({
      id: id,
      name: name,
      category: category,
      price: price,
      price_string: `$${price} USD`,
      image: img1 || 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=800',
      alt_image: img2 || null,
      description: desc,
      colors: colors,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      specs: specs,
      stock: 500,
      scarcity_markup: false,
      size_chart: sizeChart || null,
      images: [img1, img2].filter(Boolean)
    });
  }

  console.log(`📦 [3/4] Extracted ${productsToUpsert.length} unique products from Google Sheet.`);

  // Save local JSON backup
  const outPath = path.join(__dirname, '../catalog/tca_master_database_synced.json');
  fs.writeFileSync(outPath, JSON.stringify(productsToUpsert, null, 2));
  console.log(`💾 Saved catalog snapshot to ${outPath}`);

  // 4. Batch upsert to Supabase
  console.log(`🚀 [4/4] Upserting products to Supabase (URL: ${SUPABASE_URL})...`);
  const BATCH_SIZE = 50;
  let insertedCount = 0;

  for (let i = 0; i < productsToUpsert.length; i += BATCH_SIZE) {
    const batch = productsToUpsert.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.from('products').upsert(batch, { onConflict: 'id' });
    if (error) {
      console.error(`❌ Upsert error in batch ${i / BATCH_SIZE + 1}:`, error.message);
    } else {
      insertedCount += batch.length;
      process.stdout.write(`   Synched ${insertedCount}/${productsToUpsert.length} products...\r`);
    }
  }

  console.log(`\n🎉 TCA_MASTER_DATABASE synchronized successfully: ${insertedCount} products active in Supabase!`);
}

runSync().catch(err => {
  console.error("❌ Sync failed:", err);
  process.exit(1);
});
