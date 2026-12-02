"use client";

import React, { useEffect, useState } from "react";
import { Mic2, Copy, ArrowLeftRight, Sparkles, Info } from "lucide-react";
import Navbar from "@/components/Navbar";
import DarijaStudio from "@/components/DarijaStudio";
import VoiceCloner from "@/components/VoiceCloner";
import VoiceChanger from "@/components/VoiceChanger";
import AudioStudioBar from "@/components/AudioStudioBar";
import SettingsModal from "@/components/SettingsModal";
import {
  ClonedVoiceItem,
  DEFAULT_CLONED_VOICES,
  GeneratedAudioItem,
  UILang,
} from "@/lib/catalog";

type ActiveTab = "darija" | "clone" | "changer";

export default function HomePage() {
  const [lang, setLang] = useState<UILang>("ar");
  const [activeTab, setActiveTab] = useState<ActiveTab>("darija");

  const [voice213Key, setVoice213Key] = useState("");
  const [elevenLabsKey, setElevenLabsKey] = useState("");
  const [serverStatus, setServerStatus] = useState({
    voice213Configured: false,
    elevenLabsConfigured: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [clonedVoices, setClonedVoices] = useState<ClonedVoiceItem[]>(DEFAULT_CLONED_VOICES);
  const [selectedClonedVoiceId, setSelectedClonedVoiceId] = useState<string>(
    DEFAULT_CLONED_VOICES[0].voice_id
  );

  const [history, setHistory] = useState<GeneratedAudioItem[]>([]);
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);

  useEffect(() => {
    const savedV213 = localStorage.getItem("voicer_v213_key") || "";
    const savedEleven = localStorage.getItem("voicer_eleven_key") || "";
    if (savedV213) setVoice213Key(savedV213);
    if (savedEleven) setElevenLabsKey(savedEleven);

    fetch("/api/status")
      .then((r) => r.json())
      .then((data) => {
        setServerStatus({
          voice213Configured: Boolean(data.voice213Configured),
          elevenLabsConfigured: Boolean(data.elevenLabsConfigured),
        });
      })
      .catch(() => {});
  }, []);

  // Load live cloned/account voices from ElevenLabs if a key is available
  useEffect(() => {
    if (!elevenLabsKey && !serverStatus.elevenLabsConfigured) return;
    const headers: Record<string, string> = {};
    if (elevenLabsKey) headers["x-elevenlabs-key"] = elevenLabsKey;

    fetch("/api/elevenlabs/voices", { headers })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.voices) && data.voices.length > 0) {
          const liveVoices: ClonedVoiceItem[] = data.voices.map(
            (v: { voice_id: string; name: string; description?: string; preview_url?: string; labels?: Record<string, string> }) => ({
              voice_id: v.voice_id,
              name: v.name,
              description: v.description || "",
              accent: v.labels?.accent,
              gender: v.labels?.gender,
              age: v.labels?.age,
              source: "elevenlabs" as const,
              sampleUrl: v.preview_url,
              createdAt: new Date().toISOString(),
            })
          );
          setClonedVoices([...liveVoices, ...DEFAULT_CLONED_VOICES]);
          setSelectedClonedVoiceId(liveVoices[0].voice_id);
        }
      })
      .catch(() => {});
  }, [elevenLabsKey, serverStatus.elevenLabsConfigured]);

  const handleSaveKeys = (v213: string, eleven: string) => {
    setVoice213Key(v213);
    setElevenLabsKey(eleven);
    localStorage.setItem("voicer_v213_key", v213);
    localStorage.setItem("voicer_eleven_key", eleven);
  };

  const handleAudioGenerated = (item: GeneratedAudioItem) => {
    setHistory((prev) => [item, ...prev]);
    setActiveAudioId(item.id);
  };

  const handleVoiceCloned = (voice: ClonedVoiceItem) => {
    setClonedVoices((prev) => [voice, ...prev]);
    setSelectedClonedVoiceId(voice.voice_id);
  };

  const handleUseClonedVoice = (voiceId: string) => {
    setSelectedClonedVoiceId(voiceId);
    setActiveTab("changer");
  };

  const v213Ready = serverStatus.voice213Configured || Boolean(voice213Key);
  const elevenReady = serverStatus.elevenLabsConfigured || Boolean(elevenLabsKey);

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[#070b0f] text-slate-100">
      <Navbar
        lang={lang}
        onLangChange={setLang}
        v213Ready={v213Ready}
        elevenReady={elevenReady}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Hero Banner */}
        <section className="relative mb-6 overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-[#0e1a18] via-[#0b1219] to-[#0a1520] p-6 sm:p-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>مبني على تحليل REA الهندسي لموقعي Voice213 و ElevenLabs</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {lang === "ar"
                ? "استوديو الدارجة الجزائرية + استنساخ وتحويل أي صوت"
                : lang === "fr"
                ? "Studio Darija Algérienne + Clonage & Conversion Vocale"
                : "Algerian Darija TTS + AI Voice Cloning & Changer"}
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {lang === "ar"
                ? "حوّل نصوصك إلى تعليق صوتي طبيعي بالدارجة الجزائرية (30 صوتاً و7 لهجات و23 نبرة)، أو استنسخ أي صوت برفع مقاطع له وحوّل أي تسجيل إلى صوتك المستنسخ في ثوانٍ."
                : "Convert scripts into authentic Algerian Darija speech (30 voices, 7 dialects, 23 tones), or clone and transform any voice from uploaded audio clips."}
            </p>
          </div>

          {!v213Ready || !elevenReady ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  الموقع يعمل الآن بوضع المعاينة المحلية. للتشغيل الاحترافي الحي، أدخل مفاتيح{" "}
                  <strong>Voice213</strong> و/أو <strong>ElevenLabs</strong>.
                </span>
              </div>
              <button
                onClick={() => setSettingsOpen(true)}
                className="rounded-xl bg-amber-500 px-3 py-1.5 font-bold text-slate-950 transition hover:bg-amber-400"
              >
                ضبط المفاتيح الآن
              </button>
            </div>
          ) : null}
        </section>

        {/* Primary Workspace Tabs */}
        <nav className="mb-6 grid gap-3 sm:grid-cols-3">
          <button
            onClick={() => setActiveTab("darija")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${
              activeTab === "darija"
                ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Mic2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">1. الدارجة الجزائرية (Voice213)</p>
              <p className="text-xs text-slate-400">تحويل النص لصوت بـ 30 صوتاً و7 لهجات</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("clone")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${
              activeTab === "clone"
                ? "border-cyan-500 bg-cyan-500/10 shadow-lg shadow-cyan-500/10"
                : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Copy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">2. استنساخ صوت (ElevenLabs)</p>
              <p className="text-xs text-slate-400">رفع مقاطع أو تسجيل لبناء نسخة صوتية</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("changer")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${
              activeTab === "changer"
                ? "border-teal-400 bg-teal-500/10 shadow-lg shadow-teal-500/10"
                : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">3. تحويل الصوت والجسر الذكي</p>
              <p className="text-xs text-slate-400">تحويل أي مقطع + نطق الدارجة بصوتك</p>
            </div>
          </button>
        </nav>

        {/* Active Studio Panel */}
        {activeTab === "darija" && (
          <DarijaStudio
            lang={lang}
            voice213Key={voice213Key}
            v213Configured={v213Ready}
            onAudioGenerated={handleAudioGenerated}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === "clone" && (
          <VoiceCloner
            lang={lang}
            elevenLabsKey={elevenLabsKey}
            elevenConfigured={elevenReady}
            clonedVoices={clonedVoices}
            onVoiceCloned={handleVoiceCloned}
            onUseClonedVoice={handleUseClonedVoice}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === "changer" && (
          <VoiceChanger
            voice213Key={voice213Key}
            elevenLabsKey={elevenLabsKey}
            clonedVoices={clonedVoices}
            selectedTargetVoiceId={selectedClonedVoiceId}
            onSelectTargetVoice={setSelectedClonedVoiceId}
            onAudioGenerated={handleAudioGenerated}
          />
        )}

        {/* Audio Player & Generation History */}
        <AudioStudioBar
          history={history}
          activeId={activeAudioId}
          onSelect={setActiveAudioId}
          onDelete={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
        />
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        voice213Key={voice213Key}
        elevenLabsKey={elevenLabsKey}
        serverV213Configured={serverStatus.voice213Configured}
        serverElevenConfigured={serverStatus.elevenLabsConfigured}
        onSaveKeys={handleSaveKeys}
      />
    </div>
  );
}
