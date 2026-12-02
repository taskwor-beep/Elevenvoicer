"use client";

import React from "react";
import { Settings, Sparkles, Mic2, Waves, Globe } from "lucide-react";
import { UILang } from "@/lib/catalog";

interface NavbarProps {
  lang: UILang;
  onLangChange: (lang: UILang) => void;
  v213Ready: boolean;
  elevenReady: boolean;
  onOpenSettings: () => void;
}

export default function Navbar({
  lang,
  onLangChange,
  v213Ready,
  elevenReady,
  onOpenSettings,
}: NavbarProps) {
  const isAr = lang === "ar";
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b0f]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-amber-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Waves className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-white">
                Voicer<span className="text-emerald-400">213</span>
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                {isAr ? "الدارجة × الاستنساخ" : "Darija × Clone"}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isAr
                ? "محرك Voice213 للدارجة الجزائرية + محرك ElevenLabs لاستنساخ وتحويل الأصوات"
                : lang === "fr"
                ? "Synthèse Darija (Voice213) + Clonage & Conversion Vocale (ElevenLabs)"
                : "Algerian Darija TTS (Voice213) + Voice Cloning & Changer (ElevenLabs)"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs md:flex">
            <Mic2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-slate-400">Voice213:</span>
            <span className={v213Ready ? "font-semibold text-emerald-400" : "font-semibold text-amber-400"}>
              {v213Ready ? (isAr ? "متصل" : "Live") : isAr ? "تجريبي" : "Demo"}
            </span>
            <span className="mx-1 text-slate-700">|</span>
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400">ElevenLabs:</span>
            <span className={elevenReady ? "font-semibold text-cyan-400" : "font-semibold text-amber-400"}>
              {elevenReady ? (isAr ? "متصل" : "Live") : isAr ? "تجريبي" : "Demo"}
            </span>
          </div>

          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900/80 p-0.5 text-xs">
            <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
            {(["ar", "fr", "en"] as UILang[]).map((l) => (
              <button
                key={l}
                onClick={() => onLangChange(l)}
                className={`rounded-lg px-2 py-1 font-medium transition ${
                  lang === l
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {l === "ar" ? "العربية" : l.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-500/60 hover:bg-slate-800"
          >
            <Settings className="h-4 w-4 text-emerald-400" />
            <span>{isAr ? "مفاتيح الـ API" : lang === "fr" ? "Clés API" : "API Keys"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
