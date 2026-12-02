"use client";

import React, { useRef, useState } from "react";
import {
  Cpu,
  Upload,
  Mic,
  Square,
  Sparkles,
  Loader2,
  ExternalLink,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Wand2,
} from "lucide-react";
import {
  DARIJA_PRESET_SCRIPTS,
  GeneratedAudioItem,
  OPENSOURCE_ENGINES,
  OpenSourceEngineInfo,
  UILang,
  applyDarijaTashkeelHelper,
} from "@/lib/catalog";

interface OpenSourceStudioProps {
  lang: UILang;
  hfToken: string;
  localEngineUrl: string;
  hfConfigured: boolean;
  localConfigured: boolean;
  onAudioGenerated: (item: GeneratedAudioItem) => void;
  onOpenSettings: () => void;
}

export default function OpenSourceStudio({
  hfToken,
  localEngineUrl,
  hfConfigured,
  localConfigured,
  onAudioGenerated,
  onOpenSettings,
}: OpenSourceStudioProps) {
  const [selectedEngineId, setSelectedEngineId] =
    useState<OpenSourceEngineInfo["id"]>("kasbah-v1");
  const engineInfo =
    OPENSOURCE_ENGINES.find((e) => e.id === selectedEngineId) || OPENSOURCE_ENGINES[0];

  const [voice, setVoice] = useState(engineInfo.presetVoices[0].id);
  const [dialect, setDialect] = useState("Algerian Lahgtna");
  const [text, setText] = useState(
    "صباح الخير خاوتي! واش راكم اليوم؟ هذا الصوت مولّد بنموذج مفتوح المصدر مخصص للدارجة الجزائرية."
  );
  const [refText, setRefText] = useState("");
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const [speed, setSpeed] = useState(1.0);
  const [temperature, setTemperature] = useState(0.7);
  const [exaggeration, setExaggeration] = useState(0.5);
  const [stripDiacritics, setStripDiacritics] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaHint, setQuotaHint] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleEngineSwitch = (id: OpenSourceEngineInfo["id"]) => {
    setSelectedEngineId(id);
    const next = OPENSOURCE_ENGINES.find((e) => e.id === id);
    if (next && next.presetVoices[0]) {
      setVoice(next.presetVoices[0].id);
    }
    setError(null);
    setQuotaHint(false);
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    setRefFile(file);
    setRefUrl(URL.createObjectURL(file));
    if (engineInfo.presetVoices.some((v) => v.id === "custom")) {
      setVoice("custom");
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], `darija-ref-${Date.now()}.webm`, { type: "audio/webm" });
        handleFileChange(file);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError("تعذر فتح الميكروفون. يمكنك رفع ملف صوتي مباشرة.");
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("يرجى كتابة النص بالدارجة الجزائرية أولاً.");
      return;
    }

    setLoading(true);
    setError(null);
    setQuotaHint(false);

    try {
      const form = new FormData();
      form.append("engine", selectedEngineId);
      form.append("text", text.trim());
      form.append("voice", voice);
      form.append("dialect", dialect);
      form.append("ref_text", refText.trim());
      form.append("speed", String(speed));
      form.append("temperature", String(temperature));
      form.append("exaggeration", String(exaggeration));
      form.append("strip_diacritics", String(stripDiacritics));
      if (refFile) {
        form.append("ref_audio", refFile, refFile.name);
      }

      const headers: Record<string, string> = {};
      if (hfToken) headers["x-hf-token"] = hfToken;
      if (localEngineUrl) headers["x-local-tts-url"] = localEngineUrl;

      const res = await fetch("/api/opensource/tts", {
        method: "POST",
        headers,
        body: form,
      });

      if (res.ok && res.headers.get("content-type")?.includes("audio")) {
        const blob = await res.blob();
        const engineMap: Record<OpenSourceEngineInfo["id"], GeneratedAudioItem["engine"]> = {
          "kasbah-v1": "opensource-kasbah",
          omnivoice: "opensource-omnivoice",
          chatterbox: "opensource-chatterbox",
          "local-python": "opensource-local",
        };
        onAudioGenerated({
          id: `os-${Date.now()}`,
          title: `${engineInfo.name} — ${refFile ? "استنساخ مخصص" : voice}`,
          engine: engineMap[selectedEngineId],
          voiceName: refFile ? `صوت مخصص (${refFile.name})` : voice,
          dialect: selectedEngineId === "omnivoice" ? dialect : "الدارجة الجزائرية",
          text: text.trim(),
          audioUrl: URL.createObjectURL(blob),
          format: "wav",
          createdAt: new Date().toISOString(),
          isDemo: false,
        });
        setLoading(false);
        return;
      }

      const data = await res.json().catch(() => ({}));
      setError(data.error || "تعذر التوليد من المحرك المفتوح المصدر.");
      if (data.quotaExceeded || res.status === 429) {
        setQuotaHint(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالمحرك.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Open-Source Engine Selector Cards */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {OPENSOURCE_ENGINES.map((eng) => {
          const active = eng.id === selectedEngineId;
          return (
            <button
              key={eng.id}
              type="button"
              onClick={() => handleEngineSwitch(eng.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-right transition ${
                active
                  ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                  : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    {eng.license}
                  </span>
                  <Cpu className={`h-4 w-4 ${active ? "text-emerald-400" : "text-slate-500"}`} />
                </div>
                <h3 className="text-sm font-extrabold text-white">{eng.name}</h3>
                <p className="mt-1 text-[11px] font-medium text-cyan-300">{eng.architecture}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{eng.descAr}</p>
              </div>
              <p className="mt-3 truncate border-t border-slate-800/80 pt-2 text-[10px] text-slate-500" dir="ltr">
                {eng.repo}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Text & Voice Controls */}
        <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">
              توليد الدارجة الجزائرية عبر {engineInfo.name}
            </h2>
            <div className="flex items-center gap-2 text-xs">
              {selectedEngineId === "local-python" ? (
                <span
                  className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                    localConfigured
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {localConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> خادم محلي مربوط
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" /> أضف رابط الخادم المحلي
                    </>
                  )}
                </span>
              ) : (
                <span
                  className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                    hfConfigured
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {hfConfigured ? "HF_TOKEN مفعّل (ZeroGPU)" : "يعمل عبر Hugging Face ZeroGPU"}
                </span>
              )}
            </div>
          </div>

          {/* Preset Voices & Dialect */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                الشخصية / وضع التوليد
              </label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {engineInfo.presetVoices.map((pv) => (
                  <option key={pv.id} value={pv.id}>
                    {pv.labelAr}
                  </option>
                ))}
              </select>
            </div>

            {selectedEngineId === "omnivoice" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  اللهجة المستهدفة (OmniVoice)
                </label>
                <select
                  value={dialect}
                  onChange={(e) => setDialect(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Algerian Lahgtna">الدارجة الجزائرية (Algerian Lahgtna)</option>
                  <option value="Algerian Arabic">العربية الجزائرية (Algerian Arabic)</option>
                  <option value="Algerian Saharan Arabic">الصحراوية الجزائرية</option>
                  <option value="Kabyle">القبائلية (Kabyle)</option>
                  <option value="Tunisian Lahgtna">التونسية</option>
                  <option value="Moroccan Lahgtna">المغربية</option>
                  <option value="Libyan Lahgtna">الليبية</option>
                  <option value="Auto">تلقائي (Auto)</option>
                </select>
              </div>
            )}
          </div>

          {/* Textarea */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                النص بالدارجة الجزائرية (يُفضّل كتابة الأرقام بالحروف)
              </label>
              <button
                type="button"
                onClick={() => setText((t) => applyDarijaTashkeelHelper(t))}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-300"
              >
                <Wand2 className="h-3 w-3" /> تشكيل مساعد
              </button>
            </div>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 text-base leading-relaxed text-white focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DARIJA_PRESET_SCRIPTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setText(p.text)}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  {p.titleAr}
                </button>
              ))}
            </div>
          </div>

          {/* Tuning Sliders */}
          <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">السرعة (Speed)</span>
                <span className="text-emerald-400">{speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">التنوع الصوتي (Temperature)</span>
                <span className="text-emerald-400">{temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.2}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full"
              />
            </div>

            {selectedEngineId === "chatterbox" && (
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-300">التعبير العاطفي (Exaggeration)</span>
                  <span className="text-cyan-400">{exaggeration.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={exaggeration}
                  onChange={(e) => setExaggeration(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {selectedEngineId === "kasbah-v1" && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={stripDiacritics}
                  onChange={(e) => setStripDiacritics(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                إزالة الحركات تلقائياً قبل KasbahTTS (موصى به لدقة النطق في F5-TTS)
              </label>
            )}
          </div>

          {error && (
            <div className="space-y-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <p className="font-semibold">{error}</p>
              {quotaHint && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span>
                    ملاحظة: خوادم ZeroGPU المجانية تطلب توكن Hugging Face مجاني (HF_TOKEN) عند استنفاد الحصة المجهولة.
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-slate-950"
                  >
                    إضافة HF_TOKEN مجاني
                  </button>
                  <a
                    href="https://huggingface.co/settings/tokens"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-300 underline"
                  >
                    إنشاء توكن من هنا <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                جاري التوليد عبر النموذج المفتوح المصدر...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                توليد الصوت بالدارجة الآن (مفتوح المصدر)
              </>
            )}
          </button>
        </div>

        {/* Right: Zero-Shot Reference Audio & Local Self-Host Guide */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5">
            <h3 className="mb-1 text-sm font-bold text-white">
              استنساخ فوري مفتوح المصدر (اختياري)
            </h3>
            <p className="mb-4 text-xs text-slate-400">
              ارفع مقطعاً مدته 5–15 ثانية (أو سجّل بصوتك) ليتكلم النموذج المفتوح المصدر بالدارجة بنفس خامة الصوت!
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-4 text-center transition hover:border-emerald-500/60">
                <Upload className="mb-1.5 h-6 w-6 text-emerald-400" />
                <span className="text-xs font-bold text-white">رفع مقطع مرجعي</span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.webm"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>

              <button
                type="button"
                onClick={toggleRecording}
                className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center transition ${
                  recording
                    ? "border-rose-500 bg-rose-500/15 text-rose-300"
                    : "border-slate-800 bg-slate-950/60 text-slate-200 hover:border-emerald-500/50"
                }`}
              >
                {recording ? <Square className="mb-1.5 h-6 w-6" /> : <Mic className="mb-1.5 h-6 w-6 text-emerald-400" />}
                <span className="text-xs font-bold">
                  {recording ? "إيقاف التسجيل" : "تسجيل 10 ثوانٍ"}
                </span>
              </button>
            </div>

            {refUrl && refFile && (
              <div className="mt-3 space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-semibold text-emerald-300">{refFile.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRefFile(null);
                      setRefUrl(null);
                    }}
                    className="text-rose-400 hover:underline"
                  >
                    إزالة
                  </button>
                </div>
                <audio controls src={refUrl} className="h-8 w-full" />
                <input
                  type="text"
                  value={refText}
                  onChange={(e) => setRefText(e.target.value)}
                  placeholder="النص المنطوق داخل المقطع المرجعي (اختياري، يحسّن الدقة)"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500"
                />
              </div>
            )}
          </div>

          {/* Local Self-Host Worker Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5">
            <div className="mb-2 flex items-center gap-2">
              <Terminal className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">تشغيل النماذج محلياً 100% (بدون قيود)</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              أرفقنا لك خادم بايثون مفتوح المصدر في مجلد{" "}
              <code className="rounded bg-black/50 px-1 text-emerald-300">python-engine/</code>{" "}
              يدعم:
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              <li>• <strong>algerian-nlp/Hadra-TTS-kokoro</strong> (327MB — سريع حتى على CPU)</li>
              <li>• <strong>Voice213/KasbahTTS-V0</strong> (رخصة MIT — جودة استنساخ عالية على GPU)</li>
            </ul>
            <pre
              dir="ltr"
              className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-emerald-300"
            >
{`cd python-engine
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
