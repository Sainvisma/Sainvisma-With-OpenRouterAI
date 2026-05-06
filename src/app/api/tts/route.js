// ============================================
// Edge TTS Proxy — Free Text-to-Speech
// ============================================
// Menggunakan edge-tts-universal (gratis, tanpa API key)
// Mendukung banyak bahasa termasuk Indonesia
// Mengembalikan audio MP3 yang bisa didownload

import { Communicate } from 'edge-tts-universal';
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// Daftar suara yang tersedia (subset populer)
const AVAILABLE_VOICES = [
  // Indonesian
  { id: 'id-ID-ArdiNeural', name: 'Ardi (Pria)', lang: 'id-ID', gender: 'Male' },
  { id: 'id-ID-GadisNeural', name: 'Gadis (Wanita)', lang: 'id-ID', gender: 'Female' },
  // English US
  { id: 'en-US-AndrewNeural', name: 'Andrew (Male)', lang: 'en-US', gender: 'Male' },
  { id: 'en-US-AvaNeural', name: 'Ava (Female)', lang: 'en-US', gender: 'Female' },
  { id: 'en-US-BrianNeural', name: 'Brian (Male)', lang: 'en-US', gender: 'Male' },
  { id: 'en-US-EmmaMultilingualNeural', name: 'Emma (Female)', lang: 'en-US', gender: 'Female' },
  // English UK
  { id: 'en-GB-RyanNeural', name: 'Ryan (Male UK)', lang: 'en-GB', gender: 'Male' },
  { id: 'en-GB-SoniaNeural', name: 'Sonia (Female UK)', lang: 'en-GB', gender: 'Female' },
  // Japanese
  { id: 'ja-JP-KeitaNeural', name: 'Keita (Male JP)', lang: 'ja-JP', gender: 'Male' },
  { id: 'ja-JP-NanamiNeural', name: 'Nanami (Female JP)', lang: 'ja-JP', gender: 'Female' },
  // Korean
  { id: 'ko-KR-InJoonNeural', name: 'InJoon (Male KR)', lang: 'ko-KR', gender: 'Male' },
  { id: 'ko-KR-SunHiNeural', name: 'SunHi (Female KR)', lang: 'ko-KR', gender: 'Female' },
];

// GET: Daftar suara yang tersedia
export async function GET() {
  return Response.json({ voices: AVAILABLE_VOICES });
}

// POST: Generate audio — collect chunks, write to temp file, serve file
export async function POST(req) {
  try {
    const body = await req.json();
    const { text, voiceId, rate, pitch, volume } = body;

    if (!text || text.trim().length === 0) {
      return Response.json({ error: 'Text is required' }, { status: 400 });
    }

    if (text.length > 5000) {
      return Response.json({ error: 'Text too long (max 5000 chars)' }, { status: 400 });
    }

    const selectedVoice = voiceId || 'id-ID-GadisNeural';

    console.log(`[TTS] Generating audio | Voice: ${selectedVoice} | Length: ${text.length} chars`);

    const communicate = new Communicate(text, {
      voice: selectedVoice,
      rate: rate || '+0%',
      pitch: pitch || '+0Hz',
      volume: volume || '+0%',
    });

    // Kumpulkan semua audio chunks
    const audioChunks = [];
    for await (const chunk of communicate.stream()) {
      if (chunk.type === 'audio' && chunk.data) {
        audioChunks.push(chunk.data);
      }
    }

    if (audioChunks.length === 0) {
      throw new Error('Tidak ada audio yang dihasilkan');
    }

    const audioBuffer = Buffer.concat(audioChunks);
    console.log(`[TTS] Collected ${audioChunks.length} chunks, total: ${audioBuffer.length} bytes`);

    // Tulis ke temp file lalu baca kembali sebagai Uint8Array murni
    const tmpDir = join(process.cwd(), '.next', 'tts-tmp');
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true });
    const tmpFile = join(tmpDir, `tts-${Date.now()}.mp3`);
    writeFileSync(tmpFile, audioBuffer);
    const fileData = readFileSync(tmpFile);
    // Hapus temp file
    try { unlinkSync(tmpFile); } catch (e) { /* ignore */ }

    console.log(`[TTS] File round-trip: ${fileData.length} bytes`);

    // Kirim sebagai base64 JSON sebagai fallback anti-bug
    const base64Audio = fileData.toString('base64');

    return Response.json({
      audio: base64Audio,
      size: fileData.length,
      contentType: 'audio/mpeg',
    });
  } catch (error) {
    console.error('[TTS] Error:', error.message || error);
    return Response.json(
      { error: `TTS Error: ${error.message || 'Unknown error'}` },
      { status: 500 }
    );
  }
}
