"use client";

import React, { useState } from "react";
import { X, KeyRound, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  voice213Key: string;
  elevenLabsKey: string;
  hfToken: string;
  localEngineUrl: string;
  serverV213Configured: boolean;
  serverElevenConfigured: boolean;
  serverHfConfigured: boolean;
  serverLocalConfigured: boolean;
  onSaveKeys: (v213: string, eleven: string, hf: string, localUrl: string) => void;
}

export default function SettingsModal({
  open,
  onClose,
  voice213Key,
  elevenLabsKey,
  hfToken,
  localEngineUrl,
  serverV213Configured,
  serverElevenConfigured,
  serverHfConfigured,
  serverLocalConfigured,
  onSaveKeys,
}: SettingsModalProps) {
  const [v213, setV213] = useState(voice213Key);
  const [eleven, setEleven] = useState(elevenLabsKey);
  const [hf, setHf] = useState(hfToken);
  const [localUrl, setLocalUrl] = useState(localEngineUrl);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKeys(v213.trim(), eleven.trim(), hf.trim(), localUrl.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#0d131a] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">إعداد المحركات والمفاتيح (Open-Source & API)</h2>
              <p className="text-xs text-slate-400">
                تُمرّر المفاتيح بأمان عبر خادم Next.js المحلي
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Open Source Free HF Token */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-emerald-300">
                توكن Hugging Face المجاني (لتشغيل KasbahTTS & OmniVoice)
              </label>
              {serverHfConfigured ? (
                <span className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط
                </span>
              ) : (
                <span className="text-xs text-slate-400">اختياري / يرفع حصة ZeroGPU</span>
              )}
            </div>
            <input
              type="password"
              dir="ltr"
              value={hf}
              onChange={(e) => setHf(e.target.value)}
              placeholder="hf_..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>مجاني 100% — لتجاوز حد ZeroGPU المجهول</span>
              <a
                href="https://huggingface.co/settings/tokens"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
              >
                أنشئ توكن مجاني <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Local Self-Hosted Python Worker */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-teal-300">
                رابط الخادم المحلي المفتوح المصدر (python-engine)
              </label>
              {serverLocalConfigured && (
                <span className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط
                </span>
              )}
            </div>
            <input
              type="url"
              dir="ltr"
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
              placeholder="http://127.0.0.1:8000"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-emerald-300">
                مفتاح Voice213 API (اختياري — النسخة التجارية)
              </label>
              {serverV213Configured ? (
                <span className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> غير مضبوط
                </span>
              )}
            </div>
            <input
              type="password"
              dir="ltr"
              value={v213}
              onChange={(e) => setV213(e.target.value)}
              placeholder="sk_live_..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-cyan-300">
                مفتاح ElevenLabs API (لاستنساخ وتحويل الأصوات)
              </label>
              {serverElevenConfigured ? (
                <span className="flex items-center gap-1 text-xs text-cyan-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> غير مضبوط
                </span>
              )}
            </div>
            <input
              type="password"
              dir="ltr"
              value={eleven}
              onChange={(e) => setEleven(e.target.value)}
              placeholder="sk_..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110"
            >
              حفظ وتطبيق
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
