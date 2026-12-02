import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys, safeJsonOrText } from "@/lib/api-helpers";
import { callGradioAudioEndpoint, uploadToGradioSpace } from "@/lib/gradio-client";

const KASBAH_SPACE = "https://yasuogg-kasbahtts-v1.hf.space";
const OMNIVOICE_SPACE = "https://oddadmix-lahgtna-omnivoice-demo.hf.space";
const CHATTERBOX_SPACE = "https://oddadmix-lahgtna-chatterbox-demo.hf.space";

export async function POST(req: NextRequest) {
  const { hfToken, localEngineUrl } = resolveApiKeys(req);

  try {
    const form = await req.formData();
    const engine = form.get("engine")?.toString() || "kasbah-v1";
    const text = form.get("text")?.toString().trim() || "";
    const voice = form.get("voice")?.toString() || "loubna_1";
    const refText = form.get("ref_text")?.toString() || "";
    const dialect = form.get("dialect")?.toString() || "Algerian Lahgtna";
    const speed = Number(form.get("speed")?.toString() || "1.0");
    const temperature = Number(form.get("temperature")?.toString() || "0.7");
    const exaggeration = Number(form.get("exaggeration")?.toString() || "0.5");
    const stripDiacritics = form.get("strip_diacritics")?.toString() !== "false";
    const refAudio = form.get("ref_audio");

    if (!text) {
      return NextResponse.json({ error: "النص مطلوب للتوليد." }, { status: 400 });
    }

    // Engine 4: Self-Hosted Python Open-Source Worker (KasbahTTS-V0 / Hadra-TTS-kokoro)
    if (engine === "local-python") {
      if (!localEngineUrl) {
        return NextResponse.json(
          {
            error:
              "رابط الخادم المحلي غير مضبوط. شغّل python-engine/server.py وأضف LOCAL_OPENSOURCE_TTS_URL.",
            needsSetup: true,
          },
          { status: 424 }
        );
      }

      const upstreamForm = new FormData();
      upstreamForm.append("text", text);
      upstreamForm.append("voice", voice);
      upstreamForm.append("ref_text", refText);
      upstreamForm.append("speed", String(speed));
      if (refAudio instanceof Blob) {
        upstreamForm.append("ref_audio", refAudio, (refAudio as File).name || "ref.wav");
      }

      const localRes = await fetch(`${localEngineUrl}/tts`, {
        method: "POST",
        body: upstreamForm,
      });

      if (!localRes.ok) {
        const msg = await safeJsonOrText(localRes);
        return NextResponse.json({ error: `Local Python Engine error: ${msg}` }, { status: localRes.status });
      }

      const bytes = await localRes.arrayBuffer();
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": localRes.headers.get("content-type") || "audio/wav",
          "X-Engine-Mode": "opensource-local-python",
        },
      });
    }

    // Engine 1: KasbahTTS V1 (Built on Voice213/KasbahTTS-V0 / F5-TTS)
    if (engine === "kasbah-v1") {
      let uploadedRef = null;
      const selectedVoice = refAudio instanceof Blob ? "custom" : voice;
      if (refAudio instanceof Blob) {
        uploadedRef = await uploadToGradioSpace(
          KASBAH_SPACE,
          refAudio,
          (refAudio as File).name || "ref.wav",
          hfToken
        );
      } else if (selectedVoice === "custom") {
        return NextResponse.json(
          { error: "عند اختيار الصوت المخصص في KasbahTTS يجب رفع مقطع مرجعي (5-15 ثانية)." },
          { status: 400 }
        );
      }

      const payload = [
        text,
        selectedVoice,
        uploadedRef,
        refText,
        true, // consent
        temperature,
        0.95, // top_p
        0, // top_k
        30, // max_seconds
        -1, // seed
        stripDiacritics,
      ];

      const { audioBytes, contentType } = await callGradioAudioEndpoint(
        KASBAH_SPACE,
        "synthesize",
        payload,
        hfToken
      );

      return new NextResponse(audioBytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "X-Engine-Mode": "opensource-kasbah-v1",
        },
      });
    }

    // Engine 2: Lahgtna OmniVoice v2 (Design or Zero-Shot Clone)
    if (engine === "omnivoice") {
      if (refAudio instanceof Blob) {
        const uploadedRef = await uploadToGradioSpace(
          OMNIVOICE_SPACE,
          refAudio,
          (refAudio as File).name || "ref.wav",
          hfToken
        );
        const clonePayload = [
          text,
          dialect,
          uploadedRef,
          refText || "",
          "", // instruct
          32, // ns (steps)
          2.0, // gs (guidance scale)
          true, // dn (denoise)
          speed, // sp
          null, // du
          true, // pp
          true, // po
        ];
        const { audioBytes, contentType } = await callGradioAudioEndpoint(
          OMNIVOICE_SPACE,
          "_clone_fn",
          clonePayload,
          hfToken
        );
        return new NextResponse(audioBytes, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "X-Engine-Mode": "opensource-omnivoice-clone",
          },
        });
      }

      const genderParam =
        voice === "design_female" ? "Female / أنثى" : voice === "design_male" ? "Male / ذكر" : "Auto";
      const designPayload = [
        text,
        dialect,
        32, // ns
        2.0, // gs
        true, // dn
        speed, // sp
        null, // du
        true, // pp
        true, // po
        genderParam,
        "Young Adult / شاب",
        "Moderate Pitch / درجة صوت معتدلة",
        "Auto",
        "Auto",
        "Auto",
      ];
      const { audioBytes, contentType } = await callGradioAudioEndpoint(
        OMNIVOICE_SPACE,
        "_design_fn",
        designPayload,
        hfToken
      );
      return new NextResponse(audioBytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "X-Engine-Mode": "opensource-omnivoice-design",
        },
      });
    }

    // Engine 3: Lahgtna Chatterbox Multilingual
    if (engine === "chatterbox") {
      let promptRef: unknown = null;
      if (refAudio instanceof Blob) {
        promptRef = await uploadToGradioSpace(
          CHATTERBOX_SPACE,
          refAudio,
          (refAudio as File).name || "ref.wav",
          hfToken
        );
      }
      const payload = [
        text,
        "ar",
        promptRef,
        exaggeration,
        temperature,
        42,
        0.5,
        1.75,
      ];
      const { audioBytes, contentType } = await callGradioAudioEndpoint(
        CHATTERBOX_SPACE,
        "generate_tts_audio",
        payload,
        hfToken
      );
      return new NextResponse(audioBytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "X-Engine-Mode": "opensource-chatterbox",
        },
      });
    }

    return NextResponse.json({ error: `Unknown open-source engine: ${engine}` }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Open-source TTS generation failed";
    const isQuota = /zerogpu|quota|rate limit|exceeded/i.test(message);
    return NextResponse.json(
      {
        error: message,
        quotaExceeded: isQuota,
      },
      { status: isQuota ? 429 : 500 }
    );
  }
}
