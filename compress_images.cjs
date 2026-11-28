const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const directories = [
  path.join(__dirname, 'public', 'images', 'streetwear'),
  path.join(__dirname, 'public', 'images', 'steps')
];

async function processImage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== '.png' && ext !== '.jpg' && ext !== '.jpeg') return;

  const dir = path.dirname(filePath);
  const baseName = path.basename(filePath, ext);
  
  const webpPath = path.join(dir, `${baseName}.webp`);
  const avifPath = path.join(dir, `${baseName}.avif`);

  // Compress to WebP
  try {
    await sharp(filePath)
      .webp({ quality: 80, effort: 6 })
      .toFile(webpPath);
    console.log(`[WebP] Converted: ${baseName}${ext} -> ${baseName}.webp`);
  } catch (err) {
    console.error(`Failed to convert ${filePath} to WebP:`, err.message);
  }

  // Compress to AVIF
  try {
    await sharp(filePath)
      .avif({ quality: 75, effort: 4 })
      .toFile(avifPath);
    console.log(`[AVIF] Converted: ${baseName}${ext} -> ${baseName}.avif`);
  } catch (err) {
    console.error(`Failed to convert ${filePath} to AVIF:`, err.message);
  }
}

async function processDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    console.warn(`Directory not found: ${dirPath}`);
    return;
  }

  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      await processDirectory(fullPath);
    } else {
      await processImage(fullPath);
    }
  }
}

async function run() {
  console.log('Starting image compression & format conversion...');
  for (const dir of directories) {
    await processDirectory(dir);
  }
  console.log('Image compression finished.');
}

run();
