"use client";

import React, { useRef, useState } from "react";
import {
  ArrowLeftRight,
  Upload,
  Mic,
  Square,
  Sliders,
  Sparkles,
  Loader2,
  GitMerge,
} from "lucide-react";
import {
  ClonedVoiceItem,
  DARIJA_DIALECTS,
  DEFAULT_ELEVEN_SETTINGS,
  ELEVEN_STS_MODELS,
  ELEVEN_TTS_MODELS,
  ElevenVoiceSettings,
  GeneratedAudioItem,
  VOICE213_VOICES,
} from "@/lib/catalog";
import { generateDemoSpeechPreview, processLocalVoiceMorph } from "@/lib/audio-engine";

interface VoiceChangerProps {
  voice213Key: string;
  elevenLabsKey: string;
  clonedVoices: ClonedVoiceItem[];
  selectedTargetVoiceId: string;
  onSelectTargetVoice: (id: string) => void;
  onAudioGenerated: (item: GeneratedAudioItem) => void;
}

type ConversionMode = "speech-to-speech" | "cloned-tts" | "darija-bridge";

export default function VoiceChanger({
  voice213Key,
  elevenLabsKey,
  clonedVoices,
  selectedTargetVoiceId,
  onSelectTargetVoice,
  onAudioGenerated,
}: VoiceChangerProps) {
  const [mode, setMode] = useState<ConversionMode>("speech-to-speech");
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const [textInput, setTextInput] = useState(
    "مرحبا بيكم! هذا صوتي المستنسخ يتكلم بالدارجة الجزائرية بكل وضوح وطبيعية."
  );
  const [bridgeDialect, setBridgeDialect] = useState("algiers");
  const [bridgeSourceVoice, setBridgeSourceVoice] = useState(VOICE213_VOICES[5].id);

  const [stsModel, setStsModel] = useState(ELEVEN_STS_MODELS[0].id);
  const [ttsModel, setTtsModel] = useState(ELEVEN_TTS_MODELS[0].id);
  const [settings, setSettings] = useState<ElevenVoiceSettings>(DEFAULT_ELEVEN_SETTINGS);
  const [removeNoise, setRemoveNoise] = useState(true);

  const [loading, setLoading] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const targetVoice =
    clonedVoices.find((v) => v.voice_id === selectedTargetVoiceId) || clonedVoices[0];

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    setSourceUrl(URL.createObjectURL(file));
    setError(null);
  };

  const toggleMicRecord = async () => {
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
        const f = new File([blob], `voice-input-${Date.now()}.webm`, { type: "audio/webm" });
        handleFileChange(f);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError("يرجى السماح للمتصفح بالوصول للميكروفون أو رفع ملف صوتي.");
    }
  };

  const handleProcess = async () => {
    if (!targetVoice) {
      setError("لا يوجد صوت هدف محدد.");
      return;
    }
    setError(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      const headers: Record<string, string> = {};
      if (elevenLabsKey) headers["x-elevenlabs-key"] = elevenLabsKey;
      if (voice213Key) headers["x-voice213-key"] = voice213Key;

      if (mode === "speech-to-speech") {
        if (!sourceFile) {
          setError("يرجى رفع مقطع صوتي أو تسجيله أولاً لتحويله.");
          setLoading(false);
          return;
        }

        const form = new FormData();
        form.append("audio", sourceFile, sourceFile.name);
        form.append("voice_id", targetVoice.voice_id);
        form.append("model_id", stsModel);
        form.append("remove_background_noise", String(removeNoise));
        form.append("voice_settings", JSON.stringify(settings));

        const res = await fetch("/api/elevenlabs/voice-changer", {
          method: "POST",
          headers,
          body: form,
        });

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          const blob = await res.blob();
          onAudioGenerated({
            id: `sts-${Date.now()}`,
            title: `تحويل صوتي → ${targetVoice.name}`,
            engine: "elevenlabs-sts",
            voiceName: targetVoice.name,
            audioUrl: URL.createObjectURL(blob),
            format: "mp3",
            createdAt: new Date().toISOString(),
            isDemo: false,
          });
          setLoading(false);
          return;
        }

        // Local Web Audio Morph fallback
        const { url } = await processLocalVoiceMorph(sourceFile, {
          pitchShift: targetVoice.pitchShift ?? (targetVoice.gender === "female" ? 1.15 : 0.88),
          speed: settings.speed,
          removeNoise,
          speakerBoost: settings.use_speaker_boost,
          styleExaggeration: settings.style,
        });
        onAudioGenerated({
          id: `sts-demo-${Date.now()}`,
          title: `معاينة تحويل الصوت → ${targetVoice.name}`,
          engine: "demo-preview",
          voiceName: targetVoice.name,
          audioUrl: url,
          format: "wav",
          createdAt: new Date().toISOString(),
          isDemo: true,
        });
        setInfoMsg(
          "تم تطبيق تحويل الصوت محلياً عبر معالج Web Audio (وضع المعاينة). أضف مفتاح ElevenLabs API للتحويل العصبي الحقيقي."
        );
      } else if (mode === "cloned-tts") {
        if (!textInput.trim()) {
          setError("اكتب النص المطلوب نطقه بالصوت المستنسخ.");
          setLoading(false);
          return;
        }
        const res = await fetch("/api/elevenlabs/tts", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            voice_id: targetVoice.voice_id,
            text: textInput.trim(),
            model_id: ttsModel,
            voice_settings: settings,
          }),
        });

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          const blob = await res.blob();
          onAudioGenerated({
            id: `el-tts-${Date.now()}`,
            title: `نطق بصوت مستنسخ — ${targetVoice.name}`,
            engine: "elevenlabs-clone-tts",
            voiceName: targetVoice.name,
            text: textInput.trim(),
            audioUrl: URL.createObjectURL(blob),
            format: "mp3",
            createdAt: new Date().toISOString(),
            isDemo: false,
          });
          setLoading(false);
          return;
        }

        const { audioUrl } = await generateDemoSpeechPreview(
          textInput.trim(),
          targetVoice.pitchShift ?? 1.0,
          settings.speed
        );
        onAudioGenerated({
          id: `el-tts-demo-${Date.now()}`,
          title: `معاينة نطق مستنسخ — ${targetVoice.name}`,
          engine: "demo-preview",
          voiceName: targetVoice.name,
          text: textInput.trim(),
          audioUrl,
          format: "wav",
          createdAt: new Date().toISOString(),
          isDemo: true,
        });
        setInfoMsg("تم التشغيل بوضع المعاينة المحلية. أضف مفتاح ElevenLabs API لتوليد صوتك المستنسخ الفعلي.");
      } else {
        // Darija-to-Clone Bridge (Voice213 -> ElevenLabs STS)
        if (!textInput.trim()) {
          setError("اكتب النص بالدارجة الجزائرية أولاً.");
          setLoading(false);
          return;
        }
        const res = await fetch("/api/bridge/darija-clone", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            text: textInput.trim(),
            darija_voice_id: bridgeSourceVoice,
            dialect: bridgeDialect,
            target_cloned_voice_id: targetVoice.voice_id,
            voice_settings: settings,
          }),
        });

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          const blob = await res.blob();
          onAudioGenerated({
            id: `bridge-${Date.now()}`,
            title: `جسر الدارجة + صوتك (${targetVoice.name})`,
            engine: "darija-bridge",
            voiceName: targetVoice.name,
            dialect: DARIJA_DIALECTS.find((d) => d.id === bridgeDialect)?.labelAr,
            text: textInput.trim(),
            audioUrl: URL.createObjectURL(blob),
            format: "mp3",
            createdAt: new Date().toISOString(),
            isDemo: false,
          });
          setLoading(false);
          return;
        }

        const { audioUrl } = await generateDemoSpeechPreview(
          textInput.trim(),
          targetVoice.pitchShift ?? 1.0,
          settings.speed
        );
        onAudioGenerated({
          id: `bridge-demo-${Date.now()}`,
          title: `معاينة جسر الدارجة → ${targetVoice.name}`,
          engine: "demo-preview",
          voiceName: targetVoice.name,
          dialect: DARIJA_DIALECTS.find((d) => d.id === bridgeDialect)?.labelAr,
          text: textInput.trim(),
          audioUrl,
          format: "wav",
          createdAt: new Date().toISOString(),
          isDemo: true,
        });
        setInfoMsg(
          "يعمل الجسر الحي عند توفر مفتاحي Voice213 + ElevenLabs معاً: يولد Voice213 الدارجة ثم يحولها ElevenLabs لبصمة صوتك."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تنفيذ العملية.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Conversion Workspace */}
      <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-7">
        {/* Sub-mode switcher */}
        <div className="grid gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setMode("speech-to-speech")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
              mode === "speech-to-speech"
                ? "border-cyan-500 bg-cyan-500/15 text-cyan-300"
                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            تحويل مقطع صوتي
          </button>
          <button
            type="button"
            onClick={() => setMode("cloned-tts")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
              mode === "cloned-tts"
                ? "border-cyan-500 bg-cyan-500/15 text-cyan-300"
                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            نطق بالصوت المستنسخ
          </button>
          <button
            type="button"
            onClick={() => setMode("darija-bridge")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
              mode === "darija-bridge"
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
            }`}
          >
            <GitMerge className="h-4 w-4" />
            الدارجة بصوتك (Bridge)
          </button>
        </div>

        {/* Target Voice Selector */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            الصوت الهدف الذي سيتحول إليه الأداء
          </label>
          <select
            value={targetVoice?.voice_id || ""}
            onChange={(e) => onSelectTargetVoice(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {clonedVoices.map((cv) => (
              <option key={cv.voice_id} value={cv.voice_id}>
                {cv.name} ({cv.source === "elevenlabs" ? "ElevenLabs" : "Sandbox"})
              </option>
            ))}
          </select>
        </div>

        {mode === "speech-to-speech" ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-5 text-center transition hover:border-cyan-500/60">
                <Upload className="mb-2 h-6 w-6 text-cyan-400" />
                <span className="text-xs font-bold text-white">رفع المقطع الصوتي المصدر</span>
                <span className="mt-1 text-[11px] text-slate-400">
                  يحافظ على النبرة والمشاعر والدارجة ويبدل خامة الصوت
                </span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>

              <button
                type="button"
                onClick={toggleMicRecord}
                className={`flex flex-col items-center justify-center rounded-2xl border p-5 text-center transition ${
                  recording
                    ? "border-rose-500 bg-rose-500/10 text-rose-300"
                    : "border-slate-800 bg-slate-950/60 text-slate-200 hover:border-cyan-500/50"
                }`}
              >
                {recording ? <Square className="mb-2 h-6 w-6" /> : <Mic className="mb-2 h-6 w-6 text-cyan-400" />}
                <span className="text-xs font-bold">
                  {recording ? "إيقاف التسجيل" : "تسجيل المقطع مباشرة"}
                </span>
                <span className="mt-1 text-[11px] text-slate-400">
                  تحدث بأي لهجة وسيتم تحويل صوتك
                </span>
              </button>
            </div>

            {sourceUrl && sourceFile && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="mb-2 text-xs font-semibold text-cyan-300">
                  المقطع المصدر: {sourceFile.name}
                </p>
                <audio controls src={sourceUrl} className="h-9 w-full" />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                نموذج التحويل الصوتي (Speech-to-Speech Model)
              </label>
              <select
                value={stsModel}
                onChange={(e) => setStsModel(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                {ELEVEN_STS_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.badge}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {mode === "darija-bridge" && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs leading-relaxed text-emerald-200">
                <strong>الجسر الذكي (Voice213 × ElevenLabs):</strong> يولّد Voice213 النطق الجزائري الأصيل أولاً، ثم يطبّق ElevenLabs بصمة صوتك المستنسخ عليه عبر Speech-to-Speech!
              </div>
            )}

            <textarea
              rows={4}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm leading-relaxed text-white focus:border-cyan-500 focus:outline-none"
            />

            {mode === "darija-bridge" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">اللهجة الوسيطة</label>
                  <select
                    value={bridgeDialect}
                    onChange={(e) => setBridgeDialect(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    {DARIJA_DIALECTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.labelAr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    قالب الأداء الجزائري (Voice213)
                  </label>
                  <select
                    value={bridgeSourceVoice}
                    onChange={(e) => setBridgeSourceVoice(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    {VOICE213_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.nameAr} — {v.traitAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  نموذج ElevenLabs TTS
                </label>
                <select
                  value={ttsModel}
                  onChange={(e) => setTtsModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white"
                >
                  {ELEVEN_TTS_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.badge}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            {infoMsg}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleProcess}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              جاري المعالجة والتحويل...
            </>
          ) : (
            <>
              <ArrowLeftRight className="h-4 w-4" />
              {mode === "speech-to-speech"
                ? "تحويل الصوت الآن"
                : mode === "cloned-tts"
                ? "توليد الكلام بالصوت المستنسخ"
                : "توليد الدارجة بصوتك المستنسخ"}
            </>
          )}
        </button>
      </div>

      {/* Right: ElevenLabs Precision Voice Settings Sliders */}
      <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">ضبط خصائص الصوت (Voice Settings)</h3>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-slate-200">الاستقرار (Stability)</span>
              <span className="text-cyan-400">{Math.round(settings.stability * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.stability}
              onChange={(e) => setSettings({ ...settings, stability: Number(e.target.value) })}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              قيمة أقل تمنح تعبيراً عاطفياً أكثر، وقيمة أعلى تعطي ثباتاً أكثر
            </p>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-slate-200">قوة التشابه (Similarity Boost)</span>
              <span className="text-cyan-400">{Math.round(settings.similarity_boost * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.similarity_boost}
              onChange={(e) =>
                setSettings({ ...settings, similarity_boost: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-slate-200">المبالغة بالأسلوب (Style Exaggeration)</span>
              <span className="text-cyan-400">{Math.round(settings.style * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.style}
              onChange={(e) => setSettings({ ...settings, style: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-slate-200">سرعة الإلقاء (Speed)</span>
              <span className="text-cyan-400">{settings.speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.2}
              step={0.02}
              value={settings.speed}
              onChange={(e) => setSettings({ ...settings, speed: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <span className="text-xs font-bold text-white">تعزيز المتحدث (Speaker Boost)</span>
              <p className="text-[11px] text-slate-400">يرفع تشابه البصمة الصوتية ووضوح النطق</p>
            </div>
            <input
              type="checkbox"
              checked={settings.use_speaker_boost}
              onChange={(e) =>
                setSettings({ ...settings, use_speaker_boost: e.target.checked })
              }
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <span className="text-xs font-bold text-white">عزل الضوضاء قبل التحويل</span>
              <p className="text-[11px] text-slate-400">ينقي المقطع المرفوع قبل تطبيق الصوت الجديد</p>
            </div>
            <input
              type="checkbox"
              checked={removeNoise}
              onChange={(e) => setRemoveNoise(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
