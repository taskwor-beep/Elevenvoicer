"use client";

import React, { useMemo, useState } from "react";
import {
  Sparkles,
  Play,
  Wand2,
  MapPin,
  Volume2,
  Loader2,
  Check,
  Search,
  User,
} from "lucide-react";
import {
  DARIJA_DIALECTS,
  DARIJA_PRESET_SCRIPTS,
  VOICE213_MODELS,
  VOICE213_TONES,
  VOICE213_VOICES,
  DarijaVoice,
  GeneratedAudioItem,
  UILang,
  applyDarijaTashkeelHelper,
} from "@/lib/catalog";
import { generateDemoSpeechPreview } from "@/lib/audio-engine";

interface DarijaStudioProps {
  lang: UILang;
  voice213Key: string;
  v213Configured: boolean;
  onAudioGenerated: (item: GeneratedAudioItem) => void;
  onOpenSettings: () => void;
}

export default function DarijaStudio({
  lang,
  voice213Key,
  v213Configured,
  onAudioGenerated,
  onOpenSettings,
}: DarijaStudioProps) {
  const [text, setText] = useState(DARIJA_PRESET_SCRIPTS[0].text);
  const [selectedVoice, setSelectedVoice] = useState<DarijaVoice>(VOICE213_VOICES[0]);
  const [dialect, setDialect] = useState("algiers");
  const [model, setModel] = useState("Voice213 Pro");
  const [tone, setTone] = useState("natural");
  const [genderFilter, setGenderFilter] = useState<"all" | "female" | "male">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  const filteredVoices = useMemo(() => {
    return VOICE213_VOICES.filter((v) => {
      if (genderFilter !== "all" && v.gender !== genderFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          v.name.toLowerCase().includes(q) ||
          v.nameAr.includes(q) ||
          v.traitAr.includes(q) ||
          v.region.includes(q)
        );
      }
      return true;
    });
  }, [genderFilter, search]);

  const handleTashkeel = () => {
    setText((prev) => applyDarijaTashkeelHelper(prev));
  };

  const handlePreviewVoice = async (voice: DarijaVoice) => {
    setPreviewingId(voice.id);
    try {
      const { audioUrl } = await generateDemoSpeechPreview(voice.sampleText, voice.pitchHint, 1.0);
      const audio = new Audio(audioUrl);
      audio.onended = () => setPreviewingId(null);
      await audio.play();
    } catch {
      setPreviewingId(null);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("يرجى كتابة النص بالدارجة الجزائرية أو العربية أولاً.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (voice213Key) headers["x-voice213-key"] = voice213Key;

      const res = await fetch("/api/voice213/tts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          text: text.trim(),
          voice_id: selectedVoice.id,
          model,
          dialect,
          tone,
          output_format: "mp3",
        }),
      });

      if (res.ok && res.headers.get("content-type")?.includes("audio")) {
        const blob = await res.blob();
        const audioUrl = URL.createObjectURL(blob);
        onAudioGenerated({
          id: `v213-${Date.now()}`,
          title: `دارجة جزائرية — ${selectedVoice.nameAr}`,
          engine: "voice213",
          voiceName: `${selectedVoice.nameAr} (${selectedVoice.name})`,
          dialect: DARIJA_DIALECTS.find((d) => d.id === dialect)?.labelAr,
          text: text.trim(),
          audioUrl,
          format: "mp3",
          createdAt: new Date().toISOString(),
          isDemo: false,
        });
        setLoading(false);
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 424 || data.demoRequired) {
        // Fallback to local browser demo preview
        const { audioUrl } = await generateDemoSpeechPreview(
          text.trim(),
          selectedVoice.pitchHint,
          1.0
        );
        onAudioGenerated({
          id: `v213-demo-${Date.now()}`,
          title: `معاينة دارجة — ${selectedVoice.nameAr}`,
          engine: "demo-preview",
          voiceName: `${selectedVoice.nameAr} (${selectedVoice.name})`,
          dialect: DARIJA_DIALECTS.find((d) => d.id === dialect)?.labelAr,
          text: text.trim(),
          audioUrl,
          format: "wav",
          createdAt: new Date().toISOString(),
          isDemo: true,
        });
        setError(
          "تم التوليد بوضع المعاينة المحلية (Browser Demo). للحصول على صوت Voice213 الحقيقي أضف مفتاح VOICE213_API_KEY من الإعدادات."
        );
      } else {
        setError(data.error || "تعذر توليد الصوت من خادم Voice213.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left / Main Editor Column */}
      <div className="space-y-5 lg:col-span-7">
        {/* Dialect Map Strip */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">
                {lang === "ar" ? "اختر اللهجة الجزائرية أو المغاربية" : "Select Regional Dialect"}
              </h2>
            </div>
            <span className="text-xs text-slate-400">مأخوذ من بنية Voice213</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DARIJA_DIALECTS.map((d) => {
              const active = dialect === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => setDialect(d.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-emerald-500/10"
                      : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-amber-400">
                    {d.regionTag}
                  </span>
                  <span>{lang === "ar" ? d.labelAr : lang === "fr" ? d.labelFr : d.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Script Textarea + Helpers */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-bold text-white">
              {lang === "ar" ? "النص بالدارجة الجزائرية أو العربية" : "Darija / Arabic Script"}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTashkeel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
              >
                <Wand2 className="h-3.5 w-3.5" />
                تشكيل ذكي للنص
              </button>
              <span className="text-xs text-slate-500">{text.length} حرف</span>
            </div>
          </div>

          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="اكتب هنا نص الإعلان أو القصة بالدارجة الجزائرية... مثال: مرحبا بيكم! اليوم جبنالكم عرض هايل والتوصيل لـ 58 ولاية."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/90 p-4 text-base leading-relaxed text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
          />

          {/* Preset Darija Scripts */}
          <div className="mt-3">
            <p className="mb-2 text-xs text-slate-400">نماذج سريعة بالدارجة الجزائرية:</p>
            <div className="flex flex-wrap gap-2">
              {DARIJA_PRESET_SCRIPTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setText(p.text)}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                >
                  {lang === "ar" ? p.titleAr : p.titleEn}
                </button>
              ))}
            </div>
          </div>

          {/* Model & Tone Controls */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                نموذج الصوت (Voice213 Model)
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {VOICE213_MODELS.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name} — {m.badge}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                النبرة والتوجيه الصوتي (23 نبرة)
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {VOICE213_TONES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {lang === "ar" ? t.labelAr : t.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <span>{error}</span>
              {!v213Configured && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-400"
                >
                  إضافة مفتاح Voice213
                </button>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Volume2 className="h-4 w-4 text-emerald-400" />
              <span>
                الصوت المختار:{" "}
                <strong className="text-white">
                  {selectedVoice.nameAr} ({selectedVoice.name})
                </strong>
              </span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري التوليد...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  توليد الصوت بالدارجة
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: 30 Official Algerian Voices Library */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d141c] p-5 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">مكتبة الأصوات الجزائرية (30 صوتاً)</h3>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            {filteredVoices.length} صوت
          </span>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الصوت أو الطابع..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pr-9 pl-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-0.5 text-xs">
            {(["all", "female", "male"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                  genderFilter === g ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
                }`}
              >
                {g === "all" ? "الكل" : g === "female" ? "نسائي" : "رجالي"}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[470px] space-y-2 overflow-y-auto pl-1">
          {filteredVoices.map((v) => {
            const isSelected = selectedVoice.id === v.id;
            return (
              <div
                key={v.id}
                onClick={() => setSelectedVoice(v)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold ${
                      v.gender === "female"
                        ? "bg-pink-500/15 text-pink-300"
                        : "bg-cyan-500/15 text-cyan-300"
                    }`}
                  >
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{v.nameAr}</span>
                      <span className="text-xs text-slate-400">({v.name})</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                    </div>
                    <p className="text-xs text-slate-400">
                      {lang === "ar" ? v.traitAr : lang === "fr" ? v.traitFr : v.traitEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePreviewVoice(v);
                  }}
                  title="معاينة الصوت"
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    previewingId === v.id
                      ? "border-emerald-400 bg-emerald-500 text-slate-950"
                      : "border-slate-700 bg-slate-800 text-slate-200 hover:border-emerald-500"
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
