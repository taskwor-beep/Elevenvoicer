"use client";

import React, { useEffect, useState } from "react";
import { Mic2, Copy, ArrowLeftRight, Sparkles, Cpu } from "lucide-react";
import Navbar from "@/components/Navbar";
import OpenSourceStudio from "@/components/OpenSourceStudio";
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

type ActiveTab = "opensource" | "darija" | "clone" | "changer";

export default function HomePage() {
  const [lang, setLang] = useState<UILang>("ar");
  const [activeTab, setActiveTab] = useState<ActiveTab>("opensource");

  const [voice213Key, setVoice213Key] = useState("");
  const [elevenLabsKey, setElevenLabsKey] = useState("");
  const [hfToken, setHfToken] = useState("");
  const [localEngineUrl, setLocalEngineUrl] = useState("");
  const [serverStatus, setServerStatus] = useState({
    voice213Configured: false,
    elevenLabsConfigured: false,
    hfTokenConfigured: false,
    localEngineConfigured: false,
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
    const savedHf = localStorage.getItem("voicer_hf_token") || "";
    const savedLocalUrl = localStorage.getItem("voicer_local_tts_url") || "";
    if (savedV213) setVoice213Key(savedV213);
    if (savedEleven) setElevenLabsKey(savedEleven);
    if (savedHf) setHfToken(savedHf);
    if (savedLocalUrl) setLocalEngineUrl(savedLocalUrl);

    fetch("/api/status")
      .then((r) => r.json())
      .then((data) => {
        setServerStatus({
          voice213Configured: Boolean(data.voice213Configured),
          elevenLabsConfigured: Boolean(data.elevenLabsConfigured),
          hfTokenConfigured: Boolean(data.hfTokenConfigured),
          localEngineConfigured: Boolean(data.localEngineConfigured),
        });
      })
      .catch(() => { });
  }, []);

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
      .catch(() => { });
  }, [elevenLabsKey, serverStatus.elevenLabsConfigured]);

  const handleSaveKeys = (v213: string, eleven: string, hf: string, localUrl: string) => {
    setVoice213Key(v213);
    setElevenLabsKey(eleven);
    setHfToken(hf);
    setLocalEngineUrl(localUrl);
    localStorage.setItem("voicer_v213_key", v213);
    localStorage.setItem("voicer_eleven_key", eleven);
    localStorage.setItem("voicer_hf_token", hf);
    localStorage.setItem("voicer_local_tts_url", localUrl);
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
  const hfReady = serverStatus.hfTokenConfigured || Boolean(hfToken);
  const localReady = serverStatus.localEngineConfigured || Boolean(localEngineUrl);

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[#070b0f] text-slate-100">
      <Navbar
        lang={lang}
        onLangChange={setLang}
        v213Ready={v213Ready || hfReady || localReady}
        elevenReady={elevenReady || hfReady}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Hero Banner */}
        <section className="relative mb-6 overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-[#0e1a18] via-[#0b1219] to-[#0a1520] p-6 sm:p-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>مدمج بمحركات مفتوحة المصدر عالية الجودة للدارجة الجزائرية (KasbahTTS & OmniVoice)</span>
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
                ? "يدمج المنصة المفتوحة المصدر لـ Voice213 (KasbahTTS-V0/V1) ولهجتنا OmniVoice v2 وChatterbox وEL-HARRACHI-Lite للدارجة الجزائرية عالية الجودة، مع استوديو استنساخ وتحويل الأصوات عبر رفع المقاطع."
                : "Integrates open-source Algerian Darija engines (KasbahTTS, Lahgtna OmniVoice v2, Chatterbox, Hadra-TTS-Kokoro) with instant voice cloning and voice changing."}
            </p>
          </div>
        </section>

        {/* Primary Workspace Tabs */}
        <nav className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            onClick={() => setActiveTab("opensource")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${activeTab === "opensource"
              ? "border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/10"
              : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">1. الدارجة المجانية والمفتوحة</p>
              <p className="text-xs text-slate-400">Edge الجزائر + KasbahTTS + Colab</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("darija")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${activeTab === "darija"
              ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
              : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Mic2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">2. استوديو Voice213</p>
              <p className="text-xs text-slate-400">30 صوتاً و7 لهجات و23 نبرة</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("clone")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${activeTab === "clone"
              ? "border-cyan-500 bg-cyan-500/10 shadow-lg shadow-cyan-500/10"
              : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Copy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">3. استنساخ صوت (ElevenLabs)</p>
              <p className="text-xs text-slate-400">رفع مقاطع أو تسجيل لبناء نسخة صوتية</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("changer")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${activeTab === "changer"
              ? "border-teal-400 bg-teal-500/10 shadow-lg shadow-teal-500/10"
              : "border-slate-800 bg-[#0d141c] hover:border-slate-700"
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">4. تحويل الصوت والجسر</p>
              <p className="text-xs text-slate-400">تحويل أي مقطع + الدارجة بصوتك</p>
            </div>
          </button>
        </nav>

        {activeTab === "opensource" && (
          <OpenSourceStudio
            lang={lang}
            hfToken={hfToken}
            localEngineUrl={localEngineUrl}
            hfConfigured={hfReady}
            localConfigured={localReady}
            onSaveLocalUrl={(url) => {
              setLocalEngineUrl(url);
              localStorage.setItem("voicer_local_tts_url", url);
            }}
            onAudioGenerated={handleAudioGenerated}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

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
        hfToken={hfToken}
        localEngineUrl={localEngineUrl}
        serverV213Configured={serverStatus.voice213Configured}
        serverElevenConfigured={serverStatus.elevenLabsConfigured}
        serverHfConfigured={serverStatus.hfTokenConfigured}
        serverLocalConfigured={serverStatus.localEngineConfigured}
        onSaveKeys={handleSaveKeys}
      />
    </div>
  );
}
