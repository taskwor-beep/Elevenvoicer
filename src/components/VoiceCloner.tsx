"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Upload,
  Mic,
  Square,
  Trash2,
  Sparkles,
  ShieldCheck,
  Loader2,
  Volume2,
  CheckCircle2,
  FileAudio,
} from "lucide-react";
import { ClonedVoiceItem, UILang } from "@/lib/catalog";

interface AudioSample {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
  url: string;
}

interface VoiceClonerProps {
  lang: UILang;
  elevenLabsKey: string;
  elevenConfigured: boolean;
  clonedVoices: ClonedVoiceItem[];
  onVoiceCloned: (voice: ClonedVoiceItem) => void;
  onUseClonedVoice: (voiceId: string) => void;
  onOpenSettings: () => void;
}

export default function VoiceCloner({
  lang,
  elevenLabsKey,
  elevenConfigured,
  clonedVoices,
  onVoiceCloned,
  onUseClonedVoice,
  onOpenSettings,
}: VoiceClonerProps) {
  const [samples, setSamples] = useState<AudioSample[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [description, setDescription] = useState("");
  const [accent, setAccent] = useState("Algerian Darija");
  const [gender, setGender] = useState("male");
  const [age, setAge] = useState("young");
  const [removeNoise, setRemoveNoise] = useState(true);
  const [consentChecked, setConsentChecked] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const next: AudioSample[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|webm|flac)$/i.test(file.name)) {
        continue;
      }
      next.push({
        id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        sizeLabel: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        url: URL.createObjectURL(file),
      });
    }
    setSamples((prev) => [...prev, ...next]);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      // Live volume meter
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], `mic-sample-${Date.now()}.webm`, { type: "audio/webm" });
        setSamples((prev) => [
          ...prev,
          {
            id: `rec-${Date.now()}`,
            file,
            name: file.name,
            sizeLabel: `${(file.size / 1024).toFixed(0)} KB`,
            url: URL.createObjectURL(blob),
          },
        ]);
        stream.getTracks().forEach((t) => t.stop());
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
        setMicLevel(0);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setError("تعذر الوصول للميكروفون. يرجى منح الإذن للمتصفح أو رفع ملف صوتي.");
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const removeSample = (id: string) => {
    setSamples((prev) => prev.filter((s) => s.id !== id));
  };

  const handleClone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (!voiceName.trim()) {
      setError("يرجى إدخال اسم للصوت المستنسخ.");
      return;
    }
    if (samples.length === 0) {
      setError("يرجى رفع مقطع صوتي واحد على الأقل (أو التسجيل من الميكروفون).");
      return;
    }
    if (!consentChecked) {
      setError("يرجى تأكيد امتلاكك الحق والموافقة لاستنساخ هذا الصوت.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", voiceName.trim());
      formData.append("description", description.trim() || "Cloned voice via Voicer213 Studio");
      formData.append("remove_background_noise", String(removeNoise));
      formData.append(
        "labels",
        JSON.stringify({ accent, gender, age, language: "ar" })
      );
      samples.forEach((s) => formData.append("files", s.file, s.name));

      const headers: Record<string, string> = {};
      if (elevenLabsKey) headers["x-elevenlabs-key"] = elevenLabsKey;

      const res = await fetch("/api/elevenlabs/clone", {
        method: "POST",
        headers,
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.voice_id) {
        const created: ClonedVoiceItem = {
          voice_id: data.voice_id,
          name: voiceName.trim(),
          description: description.trim(),
          accent,
          gender,
          age,
          language: "ar",
          source: "elevenlabs",
          sampleUrl: samples[0]?.url,
          createdAt: new Date().toISOString(),
        };
        onVoiceCloned(created);
        setStatusMsg(`تم استنساخ الصوت بنجاح في ElevenLabs! المعرّف: ${data.voice_id}`);
        setVoiceName("");
        setDescription("");
        setSamples([]);
      } else if (res.status === 424 || data.demoRequired) {
        // Local sandbox clone profile so user can test Voice Changer / Studio immediately
        const demoId = `local-clone-${Date.now()}`;
        const pitchShift = gender === "female" ? 1.15 : 0.88;
        const created: ClonedVoiceItem = {
          voice_id: demoId,
          name: `${voiceName.trim()} (محلي)`,
          description: description.trim() || "بصمة صوتية محلية جاهزة للتجربة",
          accent,
          gender,
          age,
          language: "ar",
          source: "local-demo",
          sampleUrl: samples[0]?.url,
          pitchShift,
          createdAt: new Date().toISOString(),
        };
        onVoiceCloned(created);
        setStatusMsg(
          "تم حفظ بصمة الصوت محلياً للتجربة (Sandbox). أضف مفتاح ElevenLabs API لتدريب النموذج السحابي الفعلي."
        );
        setVoiceName("");
        setDescription("");
      } else {
        setError(data.error || "فشل استنساخ الصوت عبر ElevenLabs.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Instant Voice Cloning Builder */}
      <form
        onSubmit={handleClone}
        className="space-y-5 rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              {lang === "ar"
                ? "استنساخ صوت فوري (Instant Voice Cloning)"
                : "Instant Voice Cloning (IVC)"}
            </h2>
            <p className="text-xs text-slate-400">
              مستلهم من ElevenLabs: ارفع مقاطع صوتية نقية (10 ثوانٍ إلى 5 دقائق) أو سجل صوتك مباشرة
            </p>
          </div>
          <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300">
            POST /v1/voices/add
          </span>
        </div>

        {/* Drag & Drop Upload + Mic Recorder */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-5 text-center transition hover:border-cyan-500/60 hover:bg-slate-900/60">
            <Upload className="mb-2 h-7 w-7 text-cyan-400" />
            <span className="text-sm font-bold text-white">رفع مقاطع صوتية</span>
            <span className="mt-1 text-xs text-slate-400">MP3, WAV, M4A, WebM (يمكن تحديد عدة ملفات)</span>
            <input
              type="file"
              multiple
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/60 p-5 text-center">
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="flex flex-col items-center gap-2 text-slate-200 transition hover:text-cyan-300"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-400">
                  <Mic className="h-6 w-6" />
                </div>
                <span className="text-sm font-bold">سجّل صوتك الآن</span>
                <span className="text-xs text-slate-400">10 ثوانٍ على الأقل في مكان هادئ</span>
              </button>
            ) : (
              <div className="flex w-full flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex h-12 w-12 animate-pulse items-center justify-center rounded-full bg-rose-500 text-white"
                >
                  <Square className="h-5 w-5" />
                </button>
                <span className="text-sm font-bold text-rose-400">جاري التسجيل... {recordSeconds}ث</span>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Uploaded Samples List */}
        {samples.length > 0 && (
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs font-bold text-slate-300">المقاطع المرفقة ({samples.length}):</p>
            {samples.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <FileAudio className="h-4 w-4 text-cyan-400" />
                  <span className="max-w-[180px] truncate text-xs font-medium text-white">{s.name}</span>
                  <span className="text-[11px] text-slate-500">{s.sizeLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <audio controls src={s.url} className="h-7 w-40" />
                  <button
                    type="button"
                    onClick={() => removeSample(s.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Voice Metadata */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">اسم الصوت المستنسخ *</label>
            <input
              type="text"
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              placeholder="مثال: صوتي الشخصي - إعلانات"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">اللهجة / اللغة</label>
            <input
              type="text"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">الجنس</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="male">رجالي (Male)</option>
              <option value="female">نسائي (Female)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">الفئة العمرية</label>
            <select
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="young">شبابي (Young)</option>
              <option value="middle_aged">متوسط العمر (Middle Aged)</option>
              <option value="old">وقور / كبير (Mature)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">وصف الصوت (اختياري)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="صوت واضح وهادئ مناسب للبودكاست والدارجة..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        {/* Noise Removal & Consent */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-white">إزالة ضجيج الخلفية تلقائياً (Audio Isolation)</span>
              <p className="text-[11px] text-slate-400">ينقي العينات من الصدى والضوضاء قبل التدريب</p>
            </div>
            <input
              type="checkbox"
              checked={removeNoise}
              onChange={(e) => setRemoveNoise(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 border-t border-slate-800 pt-3">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-emerald-500"
            />
            <span className="text-xs leading-relaxed text-slate-300">
              أؤكد أنني أملك الحقوق القانونية أو موافقة صاحب الصوت لاستنساخ هذه العينات الصوتية واستخدامها بشكل مشروع.
            </span>
          </label>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              {statusMsg}
            </span>
            {!elevenConfigured && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-lg bg-cyan-500 px-2.5 py-1 font-bold text-slate-950"
              >
                إضافة مفتاح ElevenLabs
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              جاري تحليل واستنساخ الصوت...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              إنشاء نسخة الصوت الآن (Clone Voice)
            </>
          )}
        </button>
      </form>

      {/* Right: Cloned Voices Vault */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">أصواتي المستنسخة (Voice Vault)</h3>
          </div>
          <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            {clonedVoices.length} أصوات
          </span>
        </div>

        <div className="space-y-3">
          {clonedVoices.map((cv) => (
            <div
              key={cv.voice_id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-cyan-500/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{cv.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        cv.source === "elevenlabs"
                          ? "bg-cyan-500/15 text-cyan-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {cv.source === "elevenlabs" ? "ElevenLabs Live" : "Sandbox"}
                    </span>
                  </div>
                  {cv.description && <p className="mt-1 text-xs text-slate-400">{cv.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-400">
                    {cv.accent && <span className="rounded bg-slate-800 px-2 py-0.5">{cv.accent}</span>}
                    {cv.gender && <span className="rounded bg-slate-800 px-2 py-0.5">{cv.gender}</span>}
                    {cv.age && <span className="rounded bg-slate-800 px-2 py-0.5">{cv.age}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onUseClonedVoice(cv.voice_id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  استخدمه
                </button>
              </div>
              {cv.sampleUrl && (
                <audio controls src={cv.sampleUrl} className="mt-3 h-8 w-full" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
