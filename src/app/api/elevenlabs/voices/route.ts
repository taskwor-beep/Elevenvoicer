import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys, safeJsonOrText } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const { elevenLabsKey, elevenLabsBase } = resolveApiKeys(req);
  if (!elevenLabsKey) {
    return NextResponse.json({ source: "demo", voices: [] });
  }

  try {
    const res = await fetch(`${elevenLabsBase}/voices`, {
      headers: { "xi-api-key": elevenLabsKey },
    });
    if (!res.ok) {
      const msg = await safeJsonOrText(res);
      return NextResponse.json({ error: msg }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json({ source: "live", voices: data.voices || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list ElevenLabs voices" },
      { status: 500 }
    );
  }
}
