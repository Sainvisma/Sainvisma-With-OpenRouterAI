// ============================================
// OpenRouter API Adapter (Penerjemah Gemini → OpenRouter)
// ============================================
// File ini menerjemahkan format request Gemini dari frontend
// ke format OpenAI yang dipakai OpenRouter, lalu menerjemahkan
// respons balik ke format Gemini agar frontend tidak perlu diubah.

// Simple rate limit queuing via in-memory locks
let lastRequestTime = 0;
const MIN_DELAY_MS = 2000;

async function rateLimitQueue() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_DELAY_MS) {
    const delay = MIN_DELAY_MS - timeSinceLastRequest;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  lastRequestTime = Date.now();
}

/**
 * Membersihkan respons AI dari markdown code fences
 * Contoh: ```json\n{...}\n``` → {...}
 */
function cleanJsonResponse(text) {
  if (!text) return text;
  // Remove ```json ... ``` or ``` ... ```
  let cleaned = text.replace(/```(?:json)?\s*\n?/gi, '').replace(/```\s*$/gi, '').trim();
  return cleaned;
}

export async function POST(req) {
  try {
    const geminiBody = await req.json();

    await rateLimitQueue();

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY belum dipasang di .env.local");
    }

    const apiUrl = "https://openrouter.ai/api/v1/chat/completions";

    // ============================================
    // 1. Translate Gemini Payload → OpenRouter (OpenAI format)
    // ============================================
    let messages = [];
    let expectsJson = false;

    // Cek apakah frontend mengharapkan respons JSON
    if (geminiBody.generationConfig?.responseMimeType === "application/json") {
      expectsJson = true;
    }

    // System prompt
    let systemContent = "";
    if (geminiBody.systemInstruction?.parts?.[0]?.text) {
      systemContent = geminiBody.systemInstruction.parts[0].text;
    }

    // Jika frontend mengharapkan JSON, tambahkan instruksi eksplisit ke system prompt
    if (expectsJson) {
      systemContent += "\n\nIMPORTANT: You MUST respond with ONLY valid JSON. No markdown formatting, no code fences, no explanation text before or after the JSON. Just pure JSON.";
    }

    if (systemContent) {
      messages.push({
        role: "system",
        content: systemContent
      });
    }

    // User prompt, Images, and Chat History
    if (geminiBody.contents && geminiBody.contents.length > 0) {
      for (const item of geminiBody.contents) {
        const role = item.role === "model" ? "assistant" : "user";
        let content = [];

        if (item.parts) {
          for (const part of item.parts) {
            if (part.text) {
              content.push({ type: "text", text: part.text });
            } else if (part.inlineData) {
              content.push({
                type: "image_url",
                image_url: {
                  url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
                }
              });
            }
          }
        }

        // Jika content hanya berisi 1 item teks, kirim sebagai string biasa
        // (beberapa model gratis tidak mendukung array content)
        if (content.length === 1 && content[0].type === "text") {
          messages.push({ role, content: content[0].text });
        } else {
          messages.push({ role, content });
        }
      }
    }

    const openRouterPayload = {
      model: "openrouter/auto",  // Router otomatis – pilih model gratis terbaik yang tersedia
      messages: messages,
    };

    console.log(`[OpenRouter] Sending request | Model: ${openRouterPayload.model} | Messages: ${messages.length} | ExpectsJSON: ${expectsJson}`);

    // ============================================
    // 2. Fetch from OpenRouter
    // ============================================
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Akademi Sainvisma',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(openRouterPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData?.error?.message || `OpenRouter HTTP error! status: ${response.status}`;
      console.error(`[OpenRouter] API Error: ${errorMsg}`);
      throw new Error(errorMsg);
    }

    const openRouterData = await response.json();

    console.log(`[OpenRouter] Response received | Model used: ${openRouterData.model || 'unknown'} | Finish: ${openRouterData.choices?.[0]?.finish_reason || 'unknown'}`);

    // ============================================
    // 3. Translate OpenRouter Response → Gemini format
    // ============================================
    let textResponse = "";
    if (openRouterData.choices && openRouterData.choices.length > 0) {
      textResponse = openRouterData.choices[0].message.content || "";
    }

    // Bersihkan markdown code fences jika ada
    if (expectsJson) {
      textResponse = cleanJsonResponse(textResponse);
    }

    const geminiStyleResponse = {
      candidates: [
        {
          content: {
            parts: [
              { text: textResponse }
            ]
          }
        }
      ]
    };

    return Response.json(geminiStyleResponse);

  } catch (error) {
    console.error("[OpenRouter] Proxy Error:", error.message);
    let msg = error.message;
    if (msg.includes("429") || msg.includes("rate limit") || msg.includes("Rate limit")) {
      msg = "Sistem perlindungan antrean API aktif. Anda terlalu cepat mengirim permintaan. Harap tunggu beberapa detik lalu coba lagi.";
    }
    return Response.json({ error: { message: msg } }, { status: 500 });
  }
}
