import { NextRequest, NextResponse } from "next/server";
import { resolveApiKeys } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const {
    voice213Key,
    elevenLabsKey,
    hfToken,
    localEngineUrl,
    voice213Base,
    elevenLabsBase,
  } = resolveApiKeys(req);
  return NextResponse.json({
    voice213Configured: Boolean(voice213Key),
    elevenLabsConfigured: Boolean(elevenLabsKey),
    hfTokenConfigured: Boolean(hfToken),
    localEngineConfigured: Boolean(localEngineUrl),
    localEngineUrl,
    voice213Base,
    elevenLabsBase,
  });
}
