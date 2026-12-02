import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys, safeJsonOrText } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const { voice213Key, voice213Base } = resolveApiKeys(req);
  if (!voice213Key) {
    return NextResponse.json(
      {
        error: "VOICE213_API_KEY is not configured.",
        demoRequired: true,
      },
      { status: 424 }
    );
  }

  try {
    const body = await req.json();
    const { text, voice_id, model, dialect, tone, output_format } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    const upstream = await fetch(`${voice213Base}/tts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${voice213Key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        voice_id: voice_id || "sohila",
        model: model || "Voice213 Lite",
        dialect: dialect || "algiers",
        tone: tone || "natural",
        format: output_format || "mp3",
      }),
    });

    if (!upstream.ok) {
      const msg = await safeJsonOrText(upstream);
      return NextResponse.json({ error: `Voice213 API error: ${msg}` }, { status: upstream.status });
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await upstream.json();
      if (json.audio_url || json.url) {
        const audioRes = await fetch(json.audio_url || json.url);
        if (audioRes.ok) {
          const buf = await audioRes.arrayBuffer();
          return new NextResponse(buf, {
            status: 200,
            headers: {
              "Content-Type": audioRes.headers.get("content-type") || "audio/mpeg",
              "X-Engine-Mode": "live-voice213",
            },
          });
        }
      }
      return NextResponse.json(json);
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType || "audio/mpeg",
        "X-Engine-Mode": "live-voice213",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach Voice213 API" },
      { status: 500 }
    );
  }
}
