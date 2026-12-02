"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, Trash2, Volume2, Radio } from "lucide-react";
import { GeneratedAudioItem } from "@/lib/catalog";

interface AudioStudioBarProps {
  history: GeneratedAudioItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function AudioStudioBar({
  history,
  activeId,
  onSelect,
  onDelete,
}: AudioStudioBarProps) {
  const activeItem = history.find((item) => item.id === activeId) || history[0] || null;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (audioRef.current && activeItem) {
      audioRef.current.src = activeItem.audioUrl;
      audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [activeItem?.id, activeItem?.audioUrl]);

  if (history.length === 0 || !activeItem) {
    return null;
  }

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0c1218] p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">استوديو التشغيل وسجل المخرجات</h3>
            <p className="text-xs text-slate-400">
              استمع مباشرة للمقاطع المولّدة أو قم بتحميلها بصيغة جاهزة للمونتاج والإعلانات
            </p>
          </div>
        </div>
        <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
          {history.length} مقطع محفوظ
        </span>
      </div>

      {/* Active Player Card */}
      <div className="mb-4 flex flex-col gap-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-slate-900 to-cyan-950/20 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:scale-105"
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white">{activeItem.title}</span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-emerald-300">
                {activeItem.voiceName}
              </span>
              {activeItem.isDemo && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                  معاينة محلية (Demo)
                </span>
              )}
            </div>
            {activeItem.text && (
              <p className="mt-1 line-clamp-1 text-xs text-slate-400">{activeItem.text}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <audio
            ref={audioRef}
            controls
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="h-9 max-w-[260px]"
          />
          <a
            href={activeItem.audioUrl}
            download={`voicer-${activeItem.id}.${activeItem.format}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 hover:text-slate-950"
          >
            <Download className="h-4 w-4" />
            تحميل
          </a>
        </div>
      </div>

      {/* History List */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {history.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`group flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
              item.id === activeItem.id
                ? "border-emerald-500/50 bg-emerald-500/10"
                : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <p className="truncate text-xs font-bold text-white">{item.title}</p>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {item.voiceName} {item.dialect ? `• ${item.dialect}` : ""}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              className="rounded-lg p-1.5 text-slate-500 opacity-70 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
              title="حذف"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
