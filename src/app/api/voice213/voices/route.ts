import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys } from "@/lib/api-helpers";
import { VOICE213_VOICES, VOICE213_MODELS, VOICE213_TONES } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const { voice213Key, voice213Base } = resolveApiKeys(req);
  if (!voice213Key) {
    return NextResponse.json({
      source: "catalog",
      voices: VOICE213_VOICES,
      models: VOICE213_MODELS,
      tones: VOICE213_TONES,
    });
  }

  try {
    const res = await fetch(`${voice213Base}/voices`, {
      headers: { Authorization: `Bearer ${voice213Key}` },
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({
        source: "live",
        voices: data.voices || data || VOICE213_VOICES,
        models: VOICE213_MODELS,
        tones: VOICE213_TONES,
      });
    }
  } catch {
    // Fallback to analyzed catalog
  }

  return NextResponse.json({
    source: "catalog",
    voices: VOICE213_VOICES,
    models: VOICE213_MODELS,
    tones: VOICE213_TONES,
  });
}
