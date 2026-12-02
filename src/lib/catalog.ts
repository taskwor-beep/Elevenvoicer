export type UILang = "ar" | "fr" | "en";

export interface DarijaVoice {
  id: string;
  name: string;
  nameAr: string;
  gender: "female" | "male";
  traitAr: string;
  traitEn: string;
  traitFr: string;
  region: string;
  sampleText: string;
  pitchHint: number; // used for local preview fallback
}

export interface DialectOption {
  id: string;
  labelAr: string;
  labelEn: string;
  labelFr: string;
  regionTag: string;
}

export interface VoiceModelOption {
  id: string;
  name: string;
  descAr: string;
  descEn: string;
  badge: string;
}

export interface ToneOption {
  id: string;
  labelAr: string;
  labelEn: string;
}

export interface ElevenVoiceSettings {
  stability: number;
  similarity_boost: number;
  style: number;
  speed: number;
  use_speaker_boost: boolean;
}

export interface ClonedVoiceItem {
  voice_id: string;
  name: string;
  description?: string;
  gender?: string;
  accent?: string;
  language?: string;
  age?: string;
  source: "elevenlabs" | "local-demo";
  sampleUrl?: string;
  pitchShift?: number;
  createdAt: string;
}

export interface GeneratedAudioItem {
  id: string;
  title: string;
  engine:
  | "voice213"
  | "elevenlabs-clone-tts"
  | "elevenlabs-sts"
  | "darija-bridge"
  | "opensource-edge"
  | "opensource-kasbah"
  | "opensource-omnivoice"
  | "opensource-chatterbox"
  | "opensource-local"
  | "demo-preview";
  voiceName: string;
  dialect?: string;
  text?: string;
  audioUrl: string;
  format: string;
  createdAt: string;
  isDemo: boolean;
}

export interface OpenSourceEngineInfo {
  id: "edge-dz" | "local-python" | "kasbah-v1" | "omnivoice" | "chatterbox";
  name: string;
  repo: string;
  license: string;
  architecture: string;
  descAr: string;
  supportsCloning: boolean;
  presetVoices: { id: string; labelAr: string }[];
}

export const OPENSOURCE_ENGINES: OpenSourceEngineInfo[] = [
  {
    id: "edge-dz",
    name: "Edge Neural الجزائر (مجاني وبلا حدود)",
    repo: "Microsoft Edge Neural Voices (ar-DZ)",
    license: "Free / Unlimited",
    architecture: "Neural Speech (بدون GPU وبدون حصة يومية)",
    descAr:
      "يعمل فوراً ومجاناً 100% بلا قيود ZeroGPU! يوفّر صوتين رسميين للجزائر: إسماعيل (رجالي) وأمينة (نسائي)، بالإضافة لأصوات مغاربية وعربية.",
    supportsCloning: false,
    presetVoices: [
      { id: "ar-DZ-IsmaelNeural", labelAr: "إسماعيل — جزائري (رجالي أصيل)" },
      { id: "ar-DZ-AminaNeural", labelAr: "أمينة — جزائرية (نسائي أصيل)" },
      { id: "ar-TN-HediNeural", labelAr: "هادي — تونسي (رجالي)" },
      { id: "ar-TN-ReemNeural", labelAr: "ريم — تونسية (نسائي)" },
      { id: "ar-MA-JamalNeural", labelAr: "جمال — مغربي (رجالي)" },
      { id: "ar-MA-MounaNeural", labelAr: "منى — مغربية (نسائي)" },
      { id: "ar-EG-ShakirNeural", labelAr: "شاكر — مصري (رجالي)" },
      { id: "ar-SA-HamedNeural", labelAr: "حامد — سعودي (رجالي)" },
    ],
  },
  {
    id: "local-python",
    name: "خادم Colab / المحلي (KasbahTTS & Hadra)",
    repo: "Voice213/KasbahTTS-V0 + algerian-nlp/Hadra-TTS-kokoro",
    license: "MIT / Apache-2.0 (مجاني بلا حدود)",
    architecture: "Google Colab T4 مجاني أو محلي (FastAPI)",
    descAr:
      "شغّل KasbahTTS-V0 وHadra-Kokoro مجاناً لساعات على Google Colab T4 أو جهازك، بأصوات رجالية ونسائية واستنساخ صوتي بالدارجة بدون حد 3 دقائق!",
    supportsCloning: true,
    presetVoices: [
      { id: "rawi", labelAr: "راوي — Hadra Kokoro (رجالي قصصي)" },
      { id: "kahwa", labelAr: "قهوة — Hadra Kokoro (رجالي بودكاست)" },
      { id: "loubna", labelAr: "لبنى — Hadra Kokoro (نسائي واضح)" },
      { id: "kasbah_custom", labelAr: "KasbahTTS-V0 (استنساخ أي صوت رجالي/نسائي)" },
    ],
  },
  {
    id: "kasbah-v1",
    name: "KasbahTTS V1 (ZeroGPU — حصة محدودة)",
    repo: "Voice213/KasbahTTS-V0 / yasuogg/KasbahTTS-V1",
    license: "MIT (ZeroGPU ~3.5 دقيقة/يوم)",
    architecture: "F5-TTS / Habibi-TTS (Hugging Face Space)",
    descAr:
      "ملاحظة: كل الشخصيات الجاهزة في هذا الـ Space نسائية (لبنى وقهوة). للحصول على صوت رجالي ارفع مقطعاً مرجعياً رجالياً، أو استخدم Edge / Colab بلا حدود.",
    supportsCloning: true,
    presetVoices: [
      { id: "loubna_1", labelAr: "لبنى 1 (نسائي سردي دافئ)" },
      { id: "loubna_2", labelAr: "لبنى 2 (نسائي حكايات)" },
      { id: "loubna_3", labelAr: "لبنى 3 (نسائي عفوي)" },
      { id: "kahwa_1", labelAr: "قهوة 1 (نسائي بودكاست + فرنسية)" },
      { id: "kahwa_2", labelAr: "قهوة 2 (نسائي بودكاست حيوي)" },
      { id: "kahwa_3", labelAr: "قهوة 3 (نسائي بودكاست مريح)" },
      { id: "custom", labelAr: "صوت مخصص (ارفع مقطعاً رجالياً أو نسائياً)" },
    ],
  },
  {
    id: "omnivoice",
    name: "لهجتنا OmniVoice v2 (ZeroGPU)",
    repo: "oddadmix/lahgtna-omnivoice-v2",
    license: "Apache-2.0 (ZeroGPU ~3.5 دقيقة/يوم)",
    architecture: "Diffusion Language Model (OmniVoice)",
    descAr:
      "يخضع لنفس حصة ZeroGPU اليومية على Hugging Face (~3.5 دقيقة/يوم للحساب المجاني). لتشغيله بلا حدود استخدم دفتر Colab المرفق.",
    supportsCloning: true,
    presetVoices: [
      { id: "design_male", labelAr: "تصميم صوت رجالي (بدون مقطع)" },
      { id: "design_female", labelAr: "تصميم صوت نسائي (بدون مقطع)" },
      { id: "custom", labelAr: "استنساخ صوت مخصص (رفع مقطع)" },
    ],
  },
  {
    id: "chatterbox",
    name: "لهجتنا Chatterbox (ZeroGPU)",
    repo: "oddadmix/lahgtna-chatterbox-demo",
    license: "MIT (ZeroGPU ~3.5 دقيقة/يوم)",
    architecture: "Chatterbox Arabic Dialects",
    descAr:
      "نموذج تعبيري على ZeroGPU (يشترك في نفس الحصة اليومية المجانية على Hugging Face).",
    supportsCloning: true,
    presetVoices: [{ id: "custom", labelAr: "استنساخ من مقطع مرجعي" }],
  },
];

export const DARIJA_DIALECTS: DialectOption[] = [
  { id: "algiers", labelAr: "العاصمية (الجزائر)", labelEn: "Algiers", labelFr: "Algéroise", regionTag: "16" },
  { id: "oran", labelAr: "الوهرانية (الغرب)", labelEn: "Oran", labelFr: "Oranaise", regionTag: "31" },
  { id: "kabyle", labelAr: "القبائلية", labelEn: "Kabyle", labelFr: "Kabyle", regionTag: "15" },
  { id: "setif", labelAr: "السطايفية (الشرق)", labelEn: "Sétif", labelFr: "Sétifienne", regionTag: "19" },
  { id: "sahara", labelAr: "الصحراوية (الجنوب)", labelEn: "Saharan", labelFr: "Saharienne", regionTag: "11" },
  { id: "tunisian", labelAr: "التونسية", labelEn: "Tunisian", labelFr: "Tunisienne", regionTag: "TN" },
  { id: "libyan", labelAr: "الليبية", labelEn: "Libyan", labelFr: "Libyenne", regionTag: "LY" },
];

export const VOICE213_MODELS: VoiceModelOption[] = [
  {
    id: "voice213-lite",
    name: "Voice213 Lite",
    descAr: "سريع وخفيف ومثالي للمعاينة والمحتوى اليومي",
    descEn: "Fast, reliable default model for everyday voice-overs",
    badge: "سريع",
  },
  {
    id: "voice213-lite-2",
    name: "Voice213 Lite 2",
    descAr: "الجيل الثاني من Lite بوضوح أعلى في الدارجة",
    descEn: "Next-gen Lite with crisper Darija articulation",
    badge: "محسّن",
  },
  {
    id: "voice213-pro",
    name: "Voice213 Pro",
    descAr: "جودة استوديو غنية للإعلانات والكتب الصوتية",
    descEn: "Richer studio audio suited for ads and narration",
    badge: "Pro",
  },
  {
    id: "voice213-pro-1.5",
    name: "Voice213 Pro 1.5",
    descAr: "طبيعية فائقة وتنغيم بشري عالي التعبير",
    descEn: "Maximum naturalness and expressive phrasing",
    badge: "Pro 1.5",
  },
  {
    id: "voice213-pro-2",
    name: "Voice213 Pro 2",
    descAr: "أحدث نموذج احترافي بعمق عاطفي متكامل",
    descEn: "Newest flagship model with deep emotional range",
    badge: "جديد",
  },
];

export const VOICE213_TONES: ToneOption[] = [
  { id: "natural", labelAr: "طبيعي متوازن", labelEn: "Natural" },
  { id: "ad_energetic", labelAr: "إعلاني حماسي", labelEn: "Energetic Ad" },
  { id: "warm_welcome", labelAr: "دافئ وترحيبي", labelEn: "Warm & Welcoming" },
  { id: "calm", labelAr: "هادئ ومريح", labelEn: "Calm" },
  { id: "storytelling", labelAr: "قصصي وحكواتي", labelEn: "Storytelling" },
  { id: "confident", labelAr: "واثق وحازم", labelEn: "Confident" },
  { id: "news", labelAr: "إخباري رسمي", labelEn: "News Anchor" },
  { id: "podcast", labelAr: "بودكاست عفوي", labelEn: "Podcast Casual" },
  { id: "urgent_promo", labelAr: "عرض عاجل وتخفيضات", labelEn: "Urgent Promo" },
  { id: "luxury", labelAr: "فاخر وراقي", labelEn: "Luxury Brand" },
  { id: "friendly", labelAr: "ودود وقريب", labelEn: "Friendly" },
  { id: "educational", labelAr: "تعليمي واضح", labelEn: "Educational" },
  { id: "dramatic", labelAr: "درامي ومؤثر", labelEn: "Dramatic" },
  { id: "humorous", labelAr: "خفيف وفكاهي", labelEn: "Playful" },
  { id: "empathetic", labelAr: "متعاطف وهادئ", labelEn: "Empathetic" },
  { id: "fast_reel", labelAr: "ريلز سريع الإيقاع", labelEn: "Fast Reel" },
  { id: "documentary", labelAr: "وثائقي عميق", labelEn: "Documentary" },
  { id: "inspiring", labelAr: "ملهم وتحفيزي", labelEn: "Inspiring" },
  { id: "serious", labelAr: "جاد ومهني", labelEn: "Serious" },
  { id: "whisper", labelAr: "همس ناعم", labelEn: "Soft Whisper" },
  { id: "cheerful", labelAr: "مبهج ومشرق", labelEn: "Cheerful" },
  { id: "mystical", labelAr: "غامض وتشويقي", labelEn: "Suspense" },
  { id: "traditional", labelAr: "تراثي أصيل", labelEn: "Authentic Heritage" },
];

export const VOICE213_VOICES: DarijaVoice[] = [
  { id: "sohila", name: "Sohila", nameAr: "سهيلة", gender: "female", traitAr: "صوت أنثوي ناعم", traitEn: "Soft female voice", traitFr: "Voix féminine douce", region: "algiers", sampleText: "مرحبا بيكم! اكتبوا النص تاعكم، ونحوّلوه لصوت طبيعي بالدارجة الجزائرية في ثواني.", pitchHint: 1.15 },
  { id: "mahmoud", name: "Mahmoud", nameAr: "محمود", gender: "male", traitAr: "صوت رجالي صافي", traitEn: "Crystal male voice", traitFr: "Voix masculine claire", region: "algiers", sampleText: "أهلا خاوتي، اليوم جبنالكم عرض ما يتراطاش والتوصيل لـ 58 ولاية.", pitchHint: 0.92 },
  { id: "nariman", name: "Nariman", nameAr: "ناريمان", gender: "female", traitAr: "صوت أنثوي هادئ", traitEn: "Calm female voice", traitFr: "Voix féminine calme", region: "oran", sampleText: "خذي وقتك واختاري واش يناسبك من التشكيلة الجديدة، الجودة مضمونة.", pitchHint: 1.12 },
  { id: "riyad", name: "Riyad", nameAr: "رياض", gender: "male", traitAr: "صوت رجالي مبهج", traitEn: "Cheerful male voice", traitFr: "Voix masculine joyeuse", region: "setif", sampleText: "واش راكم يا جماعة! اليوم راح نكتشفو منتج جديد يبدل حياتكم اليومية.", pitchHint: 0.98 },
  { id: "sofia", name: "Sofia", nameAr: "صوفيا", gender: "female", traitAr: "صوت أنثوي واضح", traitEn: "Clear female voice", traitFr: "Voix féminine nette", region: "algiers", sampleText: "التسويق الرقمي الناجح يبدأ برسالة واضحة توصل للقلب باللهجة تاعنا.", pitchHint: 1.18 },
  { id: "amine", name: "Amine", nameAr: "أمين", gender: "male", traitAr: "صوت رجالي عميق", traitEn: "Deep male voice", traitFr: "Voix masculine grave", region: "algiers", sampleText: "إذا راك تحوس على صوت احترافي للإعلان تاعك، راك في البلاصة الصح.", pitchHint: 0.84 },
  { id: "ines", name: "Ines", nameAr: "إيناس", gender: "female", traitAr: "صوت أنثوي عذب", traitEn: "Melodious female voice", traitFr: "Voix féminine mélodieuse", region: "kabyle", sampleText: "صباح الخير عليكم كامل، نتمنالكم نهار مليح ومليان بالنجاح.", pitchHint: 1.16 },
  { id: "ilyes", name: "Ilyes", nameAr: "إلياس", gender: "male", traitAr: "صوت رجالي قوي", traitEn: "Strong male voice", traitFr: "Voix masculine forte", region: "oran", sampleText: "ما تستناش الغدوة! اطلب درك واستفد من التخفيض الكبير قبل ما يكمل.", pitchHint: 0.88 },
  { id: "chaima", name: "Chaima", nameAr: "شيماء", gender: "female", traitAr: "صوت أنثوي رقيق", traitEn: "Soft female voice", traitFr: "Voix féminine tendre", region: "setif", sampleText: "بشرتك تستاهل عناية خاصة بمكونات طبيعية مئة بالمئة.", pitchHint: 1.2 },
  { id: "yanis", name: "Yanis", nameAr: "يانيس", gender: "male", traitAr: "صوت رجالي متزن", traitEn: "Calm male voice", traitFr: "Voix masculine posée", region: "kabyle", sampleText: "في هذا الدرس راح نشرحو خطوة بخطوة كيفاش تبني مشروعك من الصفر.", pitchHint: 0.94 },
  { id: "meriem", name: "Meriem", nameAr: "مريم", gender: "female", traitAr: "صوت أنثوي دافئ", traitEn: "Warm female voice", traitFr: "Voix féminine chaleureuse", region: "algiers", sampleText: "كل قطعة مخدومة بحب وإتقان باش تليق بداركم وعائلتكم.", pitchHint: 1.1 },
  { id: "radwan", name: "Radwan", nameAr: "رضوان", gender: "male", traitAr: "صوت رجالي رنّان", traitEn: "Resonant male voice", traitFr: "Voix masculine résonnante", region: "sahara", sampleText: "من قلب الصحراء الجزائرية نوصلولكم الأصالة والذوق الرفيع.", pitchHint: 0.85 },
  { id: "yasmine", name: "Yasmine", nameAr: "ياسمين", gender: "female", traitAr: "صوت أنثوي لطيف", traitEn: "Delicate female voice", traitFr: "Voix féminine délicate", region: "algiers", sampleText: "ديرو جيم وبارطاجيو الفيديو مع صحابكم باش تعم الفائدة.", pitchHint: 1.19 },
  { id: "mehdi", name: "Mehdi", nameAr: "مهدي", gender: "male", traitAr: "صوت رجالي كلاسيكي", traitEn: "Classic male voice", traitFr: "Voix masculine classique", region: "algiers", sampleText: "الجودة والثقة هما أساس كل تعامل ناجح مع الزبائن.", pitchHint: 0.9 },
  { id: "amel", name: "Amel", nameAr: "أمل", gender: "female", traitAr: "صوت أنثوي طبيعي", traitEn: "Natural female voice", traitFr: "Voix féminine naturelle", region: "oran", sampleText: "مرحبا بكم في متجرنا الإلكتروني، الدفع عند الاستلام في كل الولايات.", pitchHint: 1.14 },
  { id: "zohir", name: "Zohir", nameAr: "زهير", gender: "male", traitAr: "صوت رجالي وقور", traitEn: "Classic male voice", traitFr: "Voix masculine classique", region: "setif", sampleText: "اليوم نحكيو على أسرار التجارة الإلكترونية وكيفاش تضاعف مبيعاتك.", pitchHint: 0.87 },
  { id: "nour", name: "Nour", nameAr: "نور", gender: "female", traitAr: "صوت أنثوي مشرق", traitEn: "Delicate female voice", traitFr: "Voix féminine lumineuse", region: "algiers", sampleText: "أجمل اللحظات تبدأ بكوب قهوة أصيلة تلم العائلة.", pitchHint: 1.17 },
  { id: "samir", name: "Samir", nameAr: "سمير", gender: "male", traitAr: "صوت رجالي جهوري", traitEn: "Strong male voice", traitFr: "Voix masculine puissante", region: "oran", sampleText: "عرض خاص لمدة محدودة فقط! لا تفوّت الفرصة.", pitchHint: 0.86 },
  { id: "sirine", name: "Sirine", nameAr: "سيرين", gender: "female", traitAr: "صوت أنثوي أنيق", traitEn: "Elegant female voice", traitFr: "Voix féminine élégante", region: "algiers", sampleText: "أناقة، بساطة، وجودة عالية في كل تفاصيل مجموعتنا الجديدة.", pitchHint: 1.13 },
  { id: "bilal", name: "Bilal", nameAr: "بلال", gender: "male", traitAr: "صوت رجالي جريء", traitEn: "Bold male voice", traitFr: "Voix masculine audacieuse", region: "algiers", sampleText: "جاهز تبدأ التحدي؟ هذا التطبيق راح يسهل عليك كلش في ثواني.", pitchHint: 0.91 },
  { id: "malika", name: "Malika", nameAr: "مليكة", gender: "female", traitAr: "صوت أنثوي ناضج", traitEn: "Mature female voice", traitFr: "Voix féminine mûre", region: "kabyle", sampleText: "نصيحتي ليكم ديما: استثمرو في الحاجة اللي تدوم وتنفعكم.", pitchHint: 1.05 },
  { id: "karim", name: "Karim", nameAr: "كريم", gender: "male", traitAr: "صوت رجالي فخم", traitEn: "Grand male voice", traitFr: "Voix masculine majestueuse", region: "algiers", sampleText: "فخامة التصميم تلتقي مع قوة الأداء في إصدارنا الحصري.", pitchHint: 0.82 },
  { id: "kenza", name: "Kenza", nameAr: "كنزة", gender: "female", traitAr: "صوت أنثوي واثق", traitEn: "Confident female voice", traitFr: "Voix féminine confiante", region: "oran", sampleText: "معانا، محتواك الصوتي راح يبان احترافي مئة بالمئة.", pitchHint: 1.11 },
  { id: "mourad", name: "Mourad", nameAr: "مراد", gender: "male", traitAr: "صوت رجالي موزون", traitEn: "Measured male voice", traitFr: "Voix masculine mesurée", region: "setif", sampleText: "صوتك الرقمي بلهجتك الأصلية، واضح ومفهوم عند كل الناس.", pitchHint: 0.89 },
  { id: "thiziri", name: "Thiziri", nameAr: "تيزيري", gender: "female", traitAr: "صوت أنثوي حنون", traitEn: "Tender female voice", traitFr: "Voix féminine douce", region: "kabyle", sampleText: "حكايات زمان عندها سحر خاص كي نسمعوها بصوت دافئ.", pitchHint: 1.16 },
  { id: "walid", name: "Walid", nameAr: "وليد", gender: "male", traitAr: "صوت رجالي ودود", traitEn: "Friendly male voice", traitFr: "Voix masculine amicale", region: "algiers", sampleText: "السلام عليكم خاوتي! واش راكم اليوم؟ عندنا مفاجأة شابة ليكم.", pitchHint: 0.96 },
  { id: "hanane", name: "Hanane", nameAr: "حنان", gender: "female", traitAr: "صوت أنثوي مضياف", traitEn: "Welcoming female voice", traitFr: "Voix féminine accueillante", region: "sahara", sampleText: "مرحبا بيكم عندنا في أي وقت، خدمتكم شرف لينا.", pitchHint: 1.12 },
  { id: "idir", name: "Idir", nameAr: "إدير", gender: "male", traitAr: "صوت رجالي عفوي", traitEn: "Casual male voice", traitFr: "Voix masculine décontractée", region: "kabyle", sampleText: "ساهل ماهل، اكتب برك الفكرة تاعك وشوف النتيجة وحدك.", pitchHint: 0.95 },
  { id: "hamza", name: "Hamza", nameAr: "حمزة", gender: "male", traitAr: "صوت رجالي حيوي", traitEn: "Lively male voice", traitFr: "Voix masculine dynamique", region: "algiers", sampleText: "يلا بينا! الجديد راهو هنا وبأسعار تنافسية بزاف.", pitchHint: 1.0 },
  { id: "rachid", name: "Rachid", nameAr: "رشيد", gender: "male", traitAr: "صوت رجالي أكاديمي", traitEn: "Scholarly male voice", traitFr: "Voix masculine érudite", region: "setif", sampleText: "في هذه السلسلة المعرفية، نغوص في تاريخنا وثقافتنا الغنية.", pitchHint: 0.86 },
];

export const DARIJA_PRESET_SCRIPTS = [
  {
    id: "ad-ecom",
    titleAr: "إعلان متجر إلكتروني (58 ولاية)",
    titleEn: "E-Commerce Ad (58 Wilayas)",
    text: "مرحبا بيكم! اليوم جبنالكم المنتج اللي كامل راكم تحوسو عليه. جودة عالية، تصميم شباب، وسعر ما يتعاودش! اطلب درك والتوصيل متوفر لـ 58 ولاية والدفع عند الاستلام.",
  },
  {
    id: "podcast-intro",
    titleAr: "مقدمة بودكاست جزائري",
    titleEn: "Algerian Podcast Intro",
    text: "أهلا وسهلا بيكم في حلقة جديدة من البودكاست تاعنا. اليوم راح نحكيو على قصص نجاح حقيقية في الجزائر، وكيفاش تبدا مشروعك الرقمي بخطوات بسيطة وواضحة.",
  },
  {
    id: "reel-promo",
    titleAr: "ستوري / ريلز سريع",
    titleEn: "Fast Social Reel",
    text: "ستنى! ما تطلعش الفيديو! إذا تحب تزيد مبيعاتك وتصنع إعلانات بالدارجة الجزائرية في ثواني، هذا الاستوديو راهو مخدوم ليك.",
  },
  {
    id: "storytelling",
    titleAr: "سرد قصصي هادئ",
    titleEn: "Calm Storytelling",
    text: "في ليلة من ليالي القصبة الهادئة، كانت الرياح تحكي حكايات زمان، حكايات عن الأصالة والناس الطيبة اللي عمّرهم ما ينساو أصلهم.",
  },
];

export const ELEVEN_TTS_MODELS = [
  { id: "eleven_multilingual_v2", name: "Multilingual v2 (29 Languages)", badge: "أفضل جودة" },
  { id: "eleven_v3", name: "Eleven v3 (Expressive + Tags)", badge: "عاطفي" },
  { id: "eleven_flash_v2_5", name: "Flash v2.5 (~75ms Ultra-Low Latency)", badge: "فائق السرعة" },
];

export const ELEVEN_STS_MODELS = [
  { id: "eleven_multilingual_sts_v2", name: "Multilingual STS v2 (يدعم العربية واللغات)", badge: "موصى به" },
  { id: "eleven_english_sts_v2", name: "English STS v2", badge: "إنجليزي" },
];

export const DEFAULT_CLONED_VOICES: ClonedVoiceItem[] = [
  {
    voice_id: "demo-cloned-amine-pro",
    name: "نسخة أمين الاحترافية (نموذج تجريبي)",
    description: "نموذج مبدئي جاهز لاختبار الاستنساخ وتحويل الصوت",
    gender: "male",
    accent: "Algerian Darija",
    language: "ar",
    age: "middle_aged",
    source: "local-demo",
    pitchShift: 0.9,
    createdAt: "2026-12-02T10:00:00Z",
  },
  {
    voice_id: "demo-cloned-sohila-warm",
    name: "نسخة سهيلة الدافئة (نموذج تجريبي)",
    description: "صوت نسائي مستنسخ جاهز للتجربة",
    gender: "female",
    accent: "Algerian Darija",
    language: "ar",
    age: "young",
    source: "local-demo",
    pitchShift: 1.15,
    createdAt: "2026-12-02T10:05:00Z",
  },
];

export const DEFAULT_ELEVEN_SETTINGS: ElevenVoiceSettings = {
  stability: 0.5,
  similarity_boost: 0.78,
  style: 0.25,
  speed: 1.0,
  use_speaker_boost: true,
};

/**
 * Simple rule-based Arabic/Darija pronunciation enhancer ("Tashkeel & pause hints").
 * In production, can also be backed by an LLM/NLP endpoint.
 */
export function applyDarijaTashkeelHelper(input: string): string {
  const dictionary: Record<string, string> = {
    "مرحبا": "مَرْحَبَا",
    "بيكم": "بِيكُمْ",
    "اليوم": "الْيَوْمْ",
    "الجزائر": "الْجَزَائِرْ",
    "الجزائرية": "الْجَزَائِرِيَّة",
    "الدارجة": "الدَّارْجَة",
    "السلام": "السَّلَامُ",
    "عليكم": "عَلَيْكُمْ",
    "شكرا": "شُكْرًا",
    "التوصيل": "التَّوْصِيلْ",
    "الاستلام": "الِاسْتِلَامْ",
    "ولاية": "وِلَايَة",
    "احترافي": "احْتِرَافِي",
    "تخفيض": "تَخْفِيضْ",
    "مضمونة": "مَضْمُونَة",
    "طبيعي": "طَبِيعِي",
  };
  let out = input;
  for (const [plain, vocalized] of Object.entries(dictionary)) {
    out = out.replace(new RegExp(`(?<!\\p{Script=Arabic})${plain}(?!\\p{Script=Arabic})`, "gu"), vocalized);
  }
  return out;
}
