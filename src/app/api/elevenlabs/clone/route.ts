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
    const name = incoming.get("name")?.toString().trim();
    const files = incoming.getAll("files");

    if (!name || files.length === 0) {
      return NextResponse.json(
        { error: "Voice name and at least one audio clip are required." },
        { status: 400 }
      );
    }

    const upstreamForm = new FormData();
    upstreamForm.append("name", name);

    const description = incoming.get("description")?.toString();
    if (description) upstreamForm.append("description", description);

    const removeNoise = incoming.get("remove_background_noise")?.toString();
    if (removeNoise) upstreamForm.append("remove_background_noise", removeNoise);

    const labels = incoming.get("labels")?.toString();
    if (labels) upstreamForm.append("labels", labels);

    for (const file of files) {
      if (file instanceof Blob) {
        const fileName = (file as File).name || "sample.webm";
        upstreamForm.append("files", file, fileName);
      }
    }

    const upstream = await fetch(`${elevenLabsBase}/voices/add`, {
      method: "POST",
      headers: {
        "xi-api-key": elevenLabsKey,
      },
      body: upstreamForm,
    });

    if (!upstream.ok) {
      const msg = await safeJsonOrText(upstream);
      return NextResponse.json({ error: `ElevenLabs Clone error: ${msg}` }, { status: upstream.status });
    }

    const data = await upstream.json();
    return NextResponse.json({ ...data, source: "elevenlabs" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice cloning failed" },
      { status: 500 }
    );
  }
}
