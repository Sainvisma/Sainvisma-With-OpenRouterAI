// ============================================
// Pollinations Image Proxy
// ============================================
// Browser tidak bisa fetch langsung ke Pollinations karena CORS.
// Route ini mem-proxy request melalui server kita (Next.js backend)
// sehingga browser hanya berkomunikasi dengan localhost.

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const prompt = searchParams.get('prompt');
    const width = searchParams.get('width') || '1024';
    const height = searchParams.get('height') || '1024';
    const seed = searchParams.get('seed') || Math.floor(Math.random() * 9999999);

    if (!prompt) {
      return Response.json({ error: 'Missing prompt parameter' }, { status: 400 });
    }

    const encodedPrompt = encodeURIComponent(prompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&nologo=true`;

    console.log(`[Pollinations Proxy] Fetching image: ${prompt.substring(0, 80)}...`);

    // Fetch dari server (tidak ada CORS di server-side)
    const response = await fetch(pollinationsUrl, {
      headers: {
        'User-Agent': 'AkademiSainvisma/1.0',
      },
    });

    if (!response.ok) {
      console.error(`[Pollinations Proxy] Failed with status: ${response.status}`);
      return Response.json(
        { error: `Pollinations returned status ${response.status}` },
        { status: response.status }
      );
    }

    // Ambil image sebagai buffer
    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    console.log(`[Pollinations Proxy] Success! Size: ${imageBuffer.byteLength} bytes`);

    // Kembalikan image langsung ke browser
    return new Response(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
    });

  } catch (error) {
    console.error('[Pollinations Proxy] Error:', error.message);
    return Response.json(
      { error: `Proxy error: ${error.message}` },
      { status: 500 }
    );
  }
}
