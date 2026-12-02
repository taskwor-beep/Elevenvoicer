import { NextRequest } from "next/server";

export function resolveApiKeys(req: NextRequest) {
  const headerV213 = req.headers.get("x-voice213-key")?.trim();
  const headerEleven = req.headers.get("x-elevenlabs-key")?.trim();

  const voice213Key = headerV213 || process.env.VOICE213_API_KEY?.trim() || "";
  const elevenLabsKey = headerEleven || process.env.ELEVENLABS_API_KEY?.trim() || "";

  const voice213Base = (process.env.VOICE213_API_BASE || "https://api.voice213.com/api/v1").replace(/\/+$/, "");
  const elevenLabsBase = (process.env.ELEVENLABS_API_BASE || "https://api.elevenlabs.io/v1").replace(/\/+$/, "");

  return {
    voice213Key,
    elevenLabsKey,
    voice213Base,
    elevenLabsBase,
  };
}

export async function safeJsonOrText(res: Response): Promise<string> {
  try {
    const text = await res.text();
    try {
      const json = JSON.parse(text);
      return json?.detail?.message || json?.detail || json?.error || json?.message || text;
    } catch {
      return text;
    }
  } catch {
    return `HTTP ${res.status}`;
  }
}
