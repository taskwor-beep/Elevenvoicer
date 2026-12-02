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
    const incoming = await req.formData();
    const voiceId = incoming.get("voice_id")?.toString().trim();
    const audio = incoming.get("audio");

    if (!voiceId || !(audio instanceof Blob)) {
      return NextResponse.json(
        { error: "Target voice_id and source audio clip are required." },
        { status: 400 }
      );
    }

    const upstreamForm = new FormData();
    const fileName = (audio as File).name || "source.webm";
    upstreamForm.append("audio", audio, fileName);

    const modelId = incoming.get("model_id")?.toString() || "eleven_multilingual_sts_v2";
    upstreamForm.append("model_id", modelId);

    const voiceSettings = incoming.get("voice_settings")?.toString();
    if (voiceSettings) upstreamForm.append("voice_settings", voiceSettings);

    const removeNoise = incoming.get("remove_background_noise")?.toString();
    if (removeNoise) upstreamForm.append("remove_background_noise", removeNoise);

    const outputFormat = incoming.get("output_format")?.toString() || "mp3_44100_128";
    const upstream = await fetch(
      `${elevenLabsBase}/speech-to-speech/${encodeURIComponent(voiceId)}?output_format=${encodeURIComponent(outputFormat)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsKey,
        },
        body: upstreamForm,
      }
    );

    if (!upstream.ok) {
      const msg = await safeJsonOrText(upstream);
      return NextResponse.json({ error: `ElevenLabs STS error: ${msg}` }, { status: upstream.status });
    }

    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "audio/mpeg",
        "X-Engine-Mode": "live-elevenlabs-sts",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice conversion failed" },
      { status: 500 }
    );
  }
}
