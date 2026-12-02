export interface GradioFileData {
  path: string;
  url?: string;
  orig_name?: string;
  mime_type?: string;
  meta: { _type: "gradio.FileData" };
}

/**
 * Uploads an audio Blob to a Gradio Space so it can be referenced in /gradio_api/call/<fn>.
 */
export async function uploadToGradioSpace(
  spaceBaseUrl: string,
  file: Blob,
  fileName: string,
  hfToken?: string
): Promise<GradioFileData> {
  const form = new FormData();
  form.append("files", file, fileName);

  const headers: Record<string, string> = {};
  if (hfToken) headers["Authorization"] = `Bearer ${hfToken}`;

  const res = await fetch(`${spaceBaseUrl}/gradio_api/upload`, {
    method: "POST",
    headers,
    body: form,
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gradio upload failed (${res.status}): ${txt}`);
  }

  const paths = (await res.json()) as string[];
  if (!Array.isArray(paths) || !paths[0]) {
    throw new Error("Gradio upload returned empty path list.");
  }

  return {
    path: paths[0],
    orig_name: fileName,
    mime_type: file.type || "audio/wav",
    meta: { _type: "gradio.FileData" },
  };
}

/**
 * Invokes a Gradio 5 named endpoint (/gradio_api/call/<endpoint>) and reads the SSE result stream.
 * Returns the audio file URL produced by the Space.
 */
export async function callGradioAudioEndpoint(
  spaceBaseUrl: string,
  endpoint: string,
  data: unknown[],
  hfToken?: string
): Promise<{ audioBytes: ArrayBuffer; contentType: string }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (hfToken) headers["Authorization"] = `Bearer ${hfToken}`;

  const cleanEp = endpoint.replace(/^\/+/, "");
  const initRes = await fetch(`${spaceBaseUrl}/gradio_api/call/${cleanEp}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ data }),
  });

  if (!initRes.ok) {
    const msg = await initRes.text();
    throw new Error(`Gradio init error (${initRes.status}): ${msg}`);
  }

  const { event_id } = (await initRes.json()) as { event_id?: string };
  if (!event_id) {
    throw new Error("Gradio endpoint did not return an event_id.");
  }

  const sseRes = await fetch(`${spaceBaseUrl}/gradio_api/call/${cleanEp}/${event_id}`, {
    headers: hfToken ? { Authorization: `Bearer ${hfToken}` } : undefined,
  });

  if (!sseRes.ok) {
    const msg = await sseRes.text();
    throw new Error(`Gradio SSE error (${sseRes.status}): ${msg}`);
  }

  const sseText = await sseRes.text();
  const lines = sseText.split(/\r?\n/);

  let lastEvent = "";
  let errorPayload: string | null = null;
  let completeData: unknown = null;

  for (const line of lines) {
    if (line.startsWith("event:")) {
      lastEvent = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      const raw = line.slice(5).trim();
      if (lastEvent === "error") {
        errorPayload = raw;
      } else if (lastEvent === "complete") {
        try {
          completeData = JSON.parse(raw);
        } catch {
          completeData = raw;
        }
      }
    }
  }

  if (errorPayload) {
    try {
      const parsed = JSON.parse(errorPayload);
      const errMsg = parsed?.error || parsed?.message || errorPayload;
      throw new Error(errMsg);
    } catch (e) {
      if (e instanceof Error && e.message !== errorPayload) throw e;
      throw new Error(errorPayload === "null" ? "Space execution returned an error (ZeroGPU quota or invalid input)." : errorPayload);
    }
  }

  if (!Array.isArray(completeData) || completeData.length === 0) {
    throw new Error("Space completed without returning an audio output.");
  }

  // Locate the audio object or path in Gradio output array
  let audioUrl = "";
  for (const item of completeData) {
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      if (typeof rec.url === "string" && rec.url) {
        audioUrl = rec.url;
        break;
      }
      if (typeof rec.path === "string" && rec.path) {
        audioUrl = `${spaceBaseUrl}/gradio_api/file=${rec.path}`;
        break;
      }
    } else if (typeof item === "string" && (item.startsWith("http") || item.endsWith(".wav") || item.endsWith(".mp3"))) {
      audioUrl = item.startsWith("http") ? item : `${spaceBaseUrl}/gradio_api/file=${item}`;
      break;
    }
  }

  if (!audioUrl) {
    throw new Error("Could not locate audio URL in Space response.");
  }

  const audioRes = await fetch(audioUrl, {
    headers: hfToken ? { Authorization: `Bearer ${hfToken}` } : undefined,
  });
  if (!audioRes.ok) {
    throw new Error(`Failed to fetch generated audio (${audioRes.status}).`);
  }

  const audioBytes = await audioRes.arrayBuffer();
  const contentType = audioRes.headers.get("content-type") || "audio/wav";
  return { audioBytes, contentType };
}
