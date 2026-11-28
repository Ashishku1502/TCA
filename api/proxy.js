import sharp from 'sharp';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Get target URL from query
  const { url: targetUrl, w: widthParam } = req.query;
  if (!targetUrl) {
    res.status(400).send('Missing url parameter');
    return;
  }

  try {
    const decodedUrl = decodeURIComponent(targetUrl);
    console.log(`[Proxy] Fetching asset: ${decodedUrl}`);

    const response = await fetch(decodedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': decodedUrl // Bypass hotlinking checks by matching target origin
      }
    });

    if (!response.ok) {
      res.status(response.status).send(`Target server returned status: ${response.status}`);
      return;
    }

    const arrayBuffer = await response.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    // Determine target width for resizing (defaulting to 1200 for product listings)
    const targetWidth = widthParam ? parseInt(widthParam) : 1200;

    let outputBuffer;
    let contentType = 'image/webp';

    try {
      // Resize image and convert to WebP to drastically reduce transmission overhead
      outputBuffer = await sharp(inputBuffer)
        .resize(targetWidth, null, { withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    } catch (resizeError) {
      console.warn('[Proxy] Sharp image resizing failed. Falling back to original asset buffer:', resizeError.message);
      outputBuffer = inputBuffer;
      contentType = response.headers.get('content-type') || 'image/jpeg';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.status(200).send(outputBuffer);
  } catch (error) {
    console.error('[Proxy] Error:', error);
    res.status(500).send(`Proxy failed: ${error.message}`);
  }
}
