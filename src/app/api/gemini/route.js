// Simple rate limit queuing via in-memory locks
let lastRequestTime = 0;
const MIN_DELAY_MS = 4000;

async function rateLimitQueue() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_DELAY_MS) {
    const delay = MIN_DELAY_MS - timeSinceLastRequest;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  lastRequestTime = Date.now();
}

export async function POST(req) {
  try {
    const body = await req.json();

    await rateLimitQueue();

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return Response.json(data);

  } catch (error) {
    console.error("Gemini API Proxy Error:", error);
    let msg = error.message;
    if (msg.includes("429") || msg.includes("Quota")) {
      msg = "Sistem perlindungan antrean API aktif. Anda terlalu cepat mengirim permintaan. Harap tunggu beberapa detik lalu coba lagi.";
    }
    return Response.json({ error: { message: msg } }, { status: 500 });
  }
}
