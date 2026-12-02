# Voicer213 — استوديو الدارجة الجزائرية واستنساخ وتحويل الأصوات (بمحركات مفتوحة المصدر + APIs)

تطبيق ويب متكامل مبني بـ **Next.js (App Router) + TypeScript + Tailwind CSS** يجمع بين:
1. **محركات الدارجة الجزائرية المفتوحة المصدر عالية الجودة** (بدون اشتراك مدفوع):
   - **`KasbahTTS V1` (`Voice213/KasbahTTS-V0` / `yasuogg/KasbahTTS-V1`)** — رخصة MIT، مبني على F5-TTS/Habibi-TTS من مطوري Voice213 للدارجة الجزائرية مع دعم Zero-Shot Voice Cloning.
   - **`لهجتنا OmniVoice v2` (`oddadmix/lahgtna-omnivoice-v2`)** — تصميم الصوت أو استنساخه عبر 14+ لهجة عربية من بينها الدارجة الجزائرية.
   - **`لهجتنا Chatterbox` (`oddadmix/lahgtna-chatterbox-demo`)** — استنساخ تعبيري باللهجات العربية.
   - **`EL-HARRACHI-Lite` (`algerian-nlp/Hadra-TTS-kokoro`)** — نموذج خفيف 82M (327MB) سريع حتى على المعالج (CPU) بأصوات (`kahwa`, `loubna`, `rawi`).
2. **استوديو Voice213 التجاري**: 30 صوتاً جزائرياً، 7 لهجات، 5 نماذج، 23 نبرة، والتشكيل الذكي.
3. **استنساخ وتحويل الأصوات (ElevenLabs + الجسر الذكي)**: رفع عدة مقاطع أو التسجيل المباشر من الميكروفون، Speech-to-Speech، وجسر الدارجة ← صوتك المستنسخ.

## التشغيل المحلي
```bash
npm install
cp .env.example .env.local
npm run dev
```

## تشغيل خادم النماذج المفتوحة المصدر محلياً (اختياري)
```bash
cd python-engine
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000
```
ثم أضف `LOCAL_OPENSOURCE_TTS_URL=http://127.0.0.1:8000` في `.env.local` أو من زر الإعدادات داخل الموقع.
