import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys, safeJsonOrText } from "@/lib/api-helpers";

/**
 * Combined Bridge Pipeline:
 * 1. Generate authentic Algerian Darija speech via Voice213 TTS.
 * 2. Pipe the generated Darija audio into ElevenLabs Speech-to-Speech
 *    using the user's cloned voice_id.
 */
export async function POST(req: NextRequest) {
  const { voice213Key, elevenLabsKey, voice213Base, elevenLabsBase } = resolveApiKeys(req);
  if (!voice213Key || !elevenLabsKey) {
    return NextResponse.json(
      {
        error: "Both VOICE213_API_KEY and ELEVENLABS_API_KEY are required for the Darija-to-Clone live pipeline.",
        demoRequired: true,
      },
      { status: 424 }
    );
  }

  try {
    const body = await req.json();
    const {
      text,
      darija_voice_id,
      darija_model,
      dialect,
      tone,
      target_cloned_voice_id,
      voice_settings,
    } = body;

    if (!text || !target_cloned_voice_id) {
      return NextResponse.json(
        { error: "text and target_cloned_voice_id are required." },
        { status: 400 }
      );
    }

    // Step 1: Voice213 Darija TTS
    const v213Res = await fetch(`${voice213Base}/tts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${voice213Key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        voice_id: darija_voice_id || "amine",
        model: darija_model || "Voice213 Pro",
        dialect: dialect || "algiers",
        tone: tone || "natural",
        format: "mp3",
      }),
    });

    if (!v213Res.ok) {
      const msg = await safeJsonOrText(v213Res);
      return NextResponse.json({ error: `Step 1 (Voice213) failed: ${msg}` }, { status: v213Res.status });
    }

    let darijaAudioBytes: ArrayBuffer;
    const ct = v213Res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const json = await v213Res.json();
      const url = json.audio_url || json.url;
      if (!url) {
        return NextResponse.json({ error: "Voice213 returned JSON without audio URL." }, { status: 502 });
      }
      const dl = await fetch(url);
      if (!dl.ok) {
        return NextResponse.json({ error: "Failed to fetch Voice213 audio output." }, { status: 502 });
      }
      darijaAudioBytes = await dl.arrayBuffer();
    } else {
      darijaAudioBytes = await v213Res.arrayBuffer();
    }

    // Step 2: ElevenLabs Speech-to-Speech (Voice Changer)
    const stsForm = new FormData();
    stsForm.append("audio", new Blob([darijaAudioBytes], { type: "audio/mpeg" }), "darija_source.mp3");
    stsForm.append("model_id", "eleven_multilingual_sts_v2");
    if (voice_settings) {
      stsForm.append("voice_settings", JSON.stringify(voice_settings));
    }

    const elRes = await fetch(
      `${elevenLabsBase}/speech-to-speech/${encodeURIComponent(target_cloned_voice_id)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsKey,
        },
        body: stsForm,
      }
    );

    if (!elRes.ok) {
      const msg = await safeJsonOrText(elRes);
      return NextResponse.json({ error: `Step 2 (ElevenLabs STS) failed: ${msg}` }, { status: elRes.status });
    }

    const finalAudio = await elRes.arrayBuffer();
    return new NextResponse(finalAudio, {
      status: 200,
      headers: {
        "Content-Type": elRes.headers.get("content-type") || "audio/mpeg",
        "X-Engine-Mode": "live-darija-bridge",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Darija-to-Clone pipeline failed" },
      { status: 500 }
    );
  }
}
