export async function POST(req) {
  try {
    const body = await req.json();
    const { text, voiceId, pitch, volume } = body;

    let instructions = "";
    if (pitch > 2) instructions += "Speak with a higher pitch and excited tone. ";
    else if (pitch < -2) instructions += "Speak with a deeper, lower pitch. ";
    
    if (volume > 2) instructions += "Speak loudly and clearly. ";
    else if (volume < -2) instructions += "Speak softly, almost whispering. ";

    const finalText = instructions ? `${instructions} Say: "${text}"` : text;

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const payload = {
      model: "gemini-1.5-flash",
      contents: [{ parts: [{ text: finalText }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceId } }
        }
      },
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || `API Error: ${response.status}`);
    }

    const result = await response.json();

    if (result.promptFeedback && result.promptFeedback.blockReason) {
      throw new Error(`Generasi diblokir oleh filter keamanan: ${result.promptFeedback.blockReason}`);
    }

    const part = result?.candidates?.[0]?.content?.parts?.[0];
    if (part?.inlineData?.data) {
      return Response.json({
        success: true,
        audioBase64: part.inlineData.data,
        mimeType: part.inlineData.mimeType
      });
    } else {
      throw new Error("Tidak ada data audio dari API.");
    }

  } catch (error) {
    console.error("Gemini Audio Error:", error);
    let msg = error.message;
    if (msg.includes("429") || msg.includes("Quota")) {
      msg = "Sistem sibuk. Limit API tercapai, mohon tunggu beberapa detik.";
    }
    return Response.json({ success: false, error: msg }, { status: 500 });
  }
}
