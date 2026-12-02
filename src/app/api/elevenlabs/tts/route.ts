import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys, safeJsonOrText } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const { elevenLabsKey, elevenLabsBase } = resolveApiKeys(req);
  if (!elevenLabsKey) {
    return NextResponse.json(
      {
        error: "ELEVENLABS_API_KEY is not configured.",
        demoRequired: true,
      },
      { status: 424 }
    );
  }

  try {
    const body = await req.json();
    const { voice_id, text, model_id, voice_settings, output_format } = body;

    if (!voice_id || !text) {
      return NextResponse.json({ error: "voice_id and text are required." }, { status: 400 });
    }

    const fmt = output_format || "mp3_44100_128";
    const upstream = await fetch(
      `${elevenLabsBase}/text-to-speech/${encodeURIComponent(voice_id)}?output_format=${encodeURIComponent(fmt)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          model_id: model_id || "eleven_multilingual_v2",
          voice_settings: voice_settings || {
            stability: 0.5,
            similarity_boost: 0.78,
            style: 0.25,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!upstream.ok) {
      const msg = await safeJsonOrText(upstream);
      return NextResponse.json({ error: `ElevenLabs TTS error: ${msg}` }, { status: upstream.status });
    }

    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "audio/mpeg",
        "X-Engine-Mode": "live-elevenlabs-tts",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ElevenLabs TTS failed" },
      { status: 500 }
    );
  }
}
