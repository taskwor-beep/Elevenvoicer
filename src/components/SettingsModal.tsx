"use client";

import React, { useState } from "react";
import { X, KeyRound, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  voice213Key: string;
  elevenLabsKey: string;
  serverV213Configured: boolean;
  serverElevenConfigured: boolean;
  onSaveKeys: (v213: string, eleven: string) => void;
}

export default function SettingsModal({
  open,
  onClose,
  voice213Key,
  elevenLabsKey,
  serverV213Configured,
  serverElevenConfigured,
  onSaveKeys,
}: SettingsModalProps) {
  const [v213, setV213] = useState(voice213Key);
  const [eleven, setEleven] = useState(elevenLabsKey);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKeys(v213.trim(), eleven.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d131a] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">إعداد مفاتيح التشغيل الحقيقي (API Keys)</h2>
              <p className="text-xs text-slate-400">
                تُرسل المفاتيح بأمان عبر خادم Next.js المحلي ولا تُنشر للعلن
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
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-emerald-300">
                1. مفتاح Voice213 API (تحويل النص إلى دارجة جزائرية)
              </label>
              {serverV213Configured ? (
                <span className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط في .env.local
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> غير مضبوط في الخادم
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
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>Endpoint: https://api.voice213.com/api/v1/tts</span>
              <a
                href="https://docs.voice213.com/api-reference/introduction"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
              >
                وثائق Voice213 <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-bold text-cyan-300">
                2. مفتاح ElevenLabs API (استنساخ وتحويل الأصوات)
              </label>
              {serverElevenConfigured ? (
                <span className="flex items-center gap-1 text-xs text-cyan-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> مضبوط في .env.local
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> غير مضبوط في الخادم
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
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>Endpoints: /v1/voices/add & /v1/speech-to-speech</span>
              <a
                href="https://elevenlabs.io/app/developers/api-keys"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
              >
                احصل على المفتاح <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200/90">
            <strong>ملاحظة:</strong> بدون مفاتيح API يعمل الموقع في <strong>وضع المعاينة التجريبي</strong> (توليد تجريبي بالمتصفح + معالجة صوتية محلية عبر Web Audio API). بمجرد إضافة المفاتيح هنا أو في ملف <code className="rounded bg-black/40 px-1">.env.local</code> يتحول الموقع فوراً للتشغيل الاحترافي الحي.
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
