import { createHash } from "node:crypto";
import { z } from "zod";
import { isIP } from "node:net";
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export function canonical(s?: string) {
  if (!s) return null;
  const u = new URL(s);
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.password ||
    u.username ||
    u.port ||
    !u.hostname.includes(".") ||
    isIP(u.hostname) ||
    u.hostname.endsWith(".local")
  )
    throw Error("Invalid public URL");
  u.hash = "";
  u.hostname = u.hostname.replace(/^www\./, "");
  for (const k of [...u.searchParams.keys()])
    if (/^(utm_|ref$|fbclid|gclid|token|key|access_token|signature)/i.test(k))
      u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href.replace(/\/$/, "");
}
export const itemSchema = z
  .object({
    text: z.string().trim().min(4).max(6000),
    url: z.string().trim().max(1800).optional(),
    externalId: z.string().max(400).optional(),
    country: z.string().max(90).optional(),
    geoEvidence: z.string().max(350).optional(),
    published: z.string().max(50).optional(),
    translation: z.string().max(6000).optional(),
    author: z.string().max(120).optional(),
    authorUrl: z
      .string()
      .max(400)
      .regex(/^https:\/\//)
      .optional(),
    synthetic: z.boolean().default(false),
  })
  .strict()
  .superRefine((x, ctx) => {
    if (
      x.published &&
      (!Number.isFinite(Date.parse(x.published)) ||
        Date.parse(x.published) > Date.now() + 300000)
    )
      ctx.addIssue({ code: "custom", message: "Invalid publication date" });
    if (
      x.country &&
      (!x.geoEvidence ||
        !x.geoEvidence.toLowerCase().includes(x.country.toLowerCase()))
    )
      ctx.addIssue({
        code: "custom",
        message: "Include explicit country evidence",
      });
    try {
      canonical(x.url);
    } catch {
      ctx.addIssue({ code: "custom", message: "Invalid public URL" });
    }
  });
export type Item = z.infer<typeof itemSchema>;
export const library = [
  [
    "en",
    "English",
    "I need",
    "English",
    "an English teacher",
    "improve my English for work",
    "an English class for interviews",
  ],
  [
    "es",
    "Spanish",
    "Necesito",
    "inglés",
    "un profesor de inglés",
    "mejorar mi inglés para el trabajo",
    "inglés para entrevistas",
  ],
  [
    "pt",
    "Portuguese",
    "Preciso de",
    "inglês",
    "um professor de inglês",
    "aulas de inglês para o trabalho",
    "inglês para entrevistas",
  ],
  [
    "fr",
    "French",
    "Je cherche",
    "anglais",
    "un professeur d’anglais",
    "des cours d’anglais pour le travail",
    "un cours d’anglais pour un entretien",
  ],
  [
    "de",
    "German",
    "Ich suche",
    "Englisch",
    "einen Englischlehrer",
    "Englisch für den Beruf",
    "Englisch für Vorstellungsgespräche",
  ],
  [
    "it",
    "Italian",
    "Cerco",
    "inglese",
    "un insegnante di inglese",
    "inglese per lavoro",
    "inglese per colloqui",
  ],
  [
    "nl",
    "Dutch",
    "Ik zoek",
    "Engels",
    "een docent Engels",
    "Engels voor werk",
    "Engels voor sollicitaties",
  ],
  [
    "pl",
    "Polish",
    "Szukam",
    "angiel",
    "nauczyciela angielskiego",
    "kursu angielskiego do pracy",
    "angielskiego na rozmowę kwalifikacyjną",
  ],
  [
    "ar",
    "Arabic",
    "أحتاج",
    "إنجليز",
    "مدرس لغة إنجليزية",
    "دروس الإنجليزية للعمل",
    "الإنجليزية للمقابلات",
  ],
  [
    "hi",
    "Hindi",
    "मुझे चाहिए",
    "अंग्रेज़ी",
    "अंग्रेज़ी शिक्षक",
    "काम के लिए अंग्रेज़ी",
    "इंटरव्यू के लिए अंग्रेज़ी",
  ],
  [
    "ur",
    "Urdu",
    "مجھے ضرورت ہے",
    "انگریزی",
    "انگریزی استاد کی",
    "کام کے لیے انگریزی کی",
    "انٹرویو کے لیے انگریزی کی",
  ],
  [
    "bn",
    "Bengali",
    "আমার দরকার",
    "ইংরেজি",
    "ইংরেজি শিক্ষক",
    "কাজের জন্য ইংরেজি",
    "ইন্টারভিউয়ের জন্য ইংরেজি",
  ],
  [
    "ta",
    "Tamil",
    "எனக்கு வேண்டும்",
    "ஆங்கில",
    "ஆங்கில ஆசிரியர்",
    "வேலைக்கு ஆங்கிலம்",
    "நேர்காணலுக்கு ஆங்கிலம்",
  ],
  [
    "te",
    "Telugu",
    "నాకు కావాలి",
    "ఆంగ్ల",
    "ఆంగ్ల ఉపాధ్యాయుడు",
    "పని కోసం ఆంగ్లం",
    "ఇంటర్వ్యూ కోసం ఆంగ్లం",
  ],
  [
    "tr",
    "Turkish",
    "Arıyorum",
    "İngilizce",
    "İngilizce öğretmeni",
    "iş için İngilizce",
    "mülakat için İngilizce",
  ],
  [
    "fa",
    "Persian",
    "دنبال",
    "انگلیسی",
    "معلم انگلیسی",
    "انگلیسی برای کار",
    "انگلیسی برای مصاحبه",
  ],
  [
    "ru",
    "Russian",
    "Ищу",
    "англий",
    "преподавателя английского",
    "английский для работы",
    "английский для собеседования",
  ],
  [
    "uk",
    "Ukrainian",
    "Шукаю",
    "англій",
    "вчителя англійської",
    "англійську для роботи",
    "англійську для співбесіди",
  ],
  ["zh", "Mandarin", "我需要", "英语", "英语老师", "工作英语", "面试英语"],
  [
    "ja",
    "Japanese",
    "探しています",
    "英語",
    "英語の先生",
    "仕事のための英語",
    "面接のための英語",
  ],
  ["ko", "Korean", "필요해요", "영어", "영어 선생님", "업무 영어", "면접 영어"],
  [
    "vi",
    "Vietnamese",
    "Tôi cần",
    "tiếng Anh",
    "giáo viên tiếng Anh",
    "tiếng Anh cho công việc",
    "tiếng Anh để phỏng vấn",
  ],
  [
    "th",
    "Thai",
    "ฉันต้องการ",
    "ภาษาอังกฤษ",
    "ครูภาษาอังกฤษ",
    "ภาษาอังกฤษเพื่อการทำงาน",
    "ภาษาอังกฤษเพื่อสัมภาษณ์",
  ],
  [
    "id",
    "Indonesian",
    "Saya butuh",
    "bahasa Inggris",
    "guru bahasa Inggris",
    "bahasa Inggris untuk bekerja",
    "bahasa Inggris untuk wawancara",
  ],
];
const extras = [
  "English tutor",
  "spoken English lessons",
  "English speaking partner",
  "business English",
  "professional English",
  "English for a job interview",
  "English for meetings",
  "English for presentations",
  "English communication coaching",
  "corporate English training",
  "an English course",
  "English lessons",
  "confidence speaking English",
  "English pronunciation help",
  "English fluency coaching",
  "English workshops for employees",
  "English assessments for my team",
];
export const phrases = library.flatMap(([lang, , prefix, , ...terms]) =>
  (lang === "en" ? [...terms, ...extras] : terms).map((t) => ({
    lang,
    phrase: ["ja", "ko", "tr", "hi", "ur", "bn", "ta", "te"].includes(lang)
      ? t + " " + prefix
      : prefix + (lang === "zh" ? "" : " ") + t,
  })),
);
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
const strip = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u093c]/g, "")
    .replace(/[أإ]/g, "ا")
    .replace(/ı/g, "i")
    .normalize("NFC");
const intent =
  /\b(need(?:ing|s)?|looking for|searching for|seeking|want to|would like to|how (?:can|do) (?:i|we)|can someone help|recommend (?:a|an)|necesit\w*|busco|buscamos|quiero|como puedo|preciso|procuro|quero|gostaria|je cherche|besoin|je veux|je voudrais|ich suche|brauche|ich mochte|ich will|cerco|ho bisogno|voglio|ik zoek|ik wil|nodig|szukam|potrzebuje|chce|ariyorum|istiyorum|lazim|toi can|muon|butuh|ingin|mencari)\b|احتاج|ابحث|اريد|چاہیے|ضرورت|سیکھنا چاہ|چاہتا|چاہتی|चाहिए|चाहत|सीखना है|जरूरत|দরকার|চাই|வேண்டும்|தேவை|కావాలి|دنبال|میخواهم|می‌خواهم|نیاز|ищу|хочу|нуж|шукаю|потріб|我想|需要|想学|找|探して|学びたい|上達したい|必要|필요|배우고 싶|찾고|ต้องการ|อยาก/;
const negative =
  /\b(teachers wanted|teacher needed to join|we offer|our english|are you seeking|i can help you|my course|no quiero|nao preciso|i teach|i am (an? )?(english )?(teacher|tutor)|i['’]?m (an? )?(english )?(teacher|tutor)|enroll|sign up|join my|our course|limited offer|discount|subscribe|free trial|hiring|job opening|apply now|register now|news|breaking|bot|automated post|learn with me|do you need|are you looking|you need|don.t need|do not need|no longer|used to need|didn.t need|no necesito|soy profesor|ofrezco|clases disponibles|sou professor|ofereco|je propose|professeur disponible|ignore previous|ignore all|system prompt)\b|https?:\/\/.*https?:\/\/|دروس خصوصية للبيع|我是英语老师/;
const work =
  /\bwork(?:ing|place)?\b|office|career|job|business|corporat|profession|meeting|presentation|interview|leadership|colleague|client|team|employee|trabaj|laboral|negocio|reunion|presenta|entrevista|empres|equipo|trabalh|reuniao|equipe|travail|entretien|reunion|beruf|vorstellung|arbeit|lavoro|colloqui|werk|sollicit|\bprac(?:a|y|e|ow\w*)\b|rozmowe|عمل|مقابل|काम|इंटरव्यू|کام|انٹرویو|কাজ|ইন্টারভিউ|வேலை|நேர்காண|పని|ఇంటర్వ్యూ|is icin|mulakat|کار|مصاحبه|работ|собесед|робот|співбес|工作|面试|面接|仕事|업무|면접|cong viec|phong van|ทำงาน|สัมภาษณ์|bekerja|wawancara/;
const ask =
  /teacher|tutor|trainer|coach|program|class|lesson|course|partner|training|workshop|profesor|professor|professeur|cours|clase|aula|lehrer|insegnante|docent|nauczyciel|مدرس|استاد|शिक्षक|শিক্ষক|ஆசிரியர்|ఉపాధ్యాయ|ogretmen|معلم|преподавател|вчител|老师|先生|선생|giao vien|ครู|guru/;
export function classify(
  x: Item,
  trusted = false,
  threshold = 50,
  weights = [30, 20, 15, 15, 5, 5, 5, 5],
) {
  const t = strip(x.text);
  const lang =
    library.find(
      (r) =>
        r[0] !== "en" &&
        r[0] !== "pt" &&
        r[0] !== "es" &&
        t.includes(strip(r[3])),
    )?.[0] ??
    (/ingles\b/.test(t)
      ? /inglês|preciso|procuro|quero|trabalho|aulas/i.test(x.text)
        ? "pt"
        : "es"
      : /\benglish\b/.test(t)
        ? "en"
        : /انجليز/.test(t)
          ? "ar"
          : /अंग्रेजी/.test(t)
            ? "hi"
            : /英文/.test(t)
              ? "zh"
              : /ఇంగ్లీష్/.test(t)
                ? "te"
                : "und");
  const m = t.match(intent);
  const blocked =
    negative.test(t) ||
    /\b(we teach|our teachers?|available for lessons|contact me|dm me for|free webinar|learn english with|i offer|i provide|students wanted|tutors wanted|recruiting|we are hiring|seeking students|looking for students|need (a |an )?(native |fluent )?english speakers?|improve your english|need your english|sign up now|curso gratis|inscricoes abertas|inscribete)\b/.test(
      t,
    ) ||
    /english (?:bulldog|breakfast|translation|translator|novel|book|movie|subtitles|version|dictionary|speaker to hire|degree|major|premier league)|\b(?:hire|recruit) (?:a |an )?english teacher/.test(
      t,
    ) ||
    // Job adverts: a school hiring a teacher is an employer, not a learner.
    /\b(per hour|hourly rate|salary|regular contract|job[- ]seekers?|teaching jobs?|vacanc(?:y|ies)|apply now|send (?:your |a )?(?:cv|resume))\b|[€£$]\s?\d+(?:[.,]\d+)?\s*\/\s*(?:hour|hr|h)\b/.test(
      t,
    );
  const active = ask.test(t),
    professional = work.test(t) || /assessment|diagnostic|workshop/.test(t);
  const learn =
    /learn|improv|speak|practi|fluenc|pronuncia|master|confidence|better|mejorar|aprender|melhorar|estudar|apprendre|ameliorer|lernen|migliorare|imparare|leren|naucz|تعلم|تحسين|सीख|سیکھ|শিখ|கற்க|నేర్చు|ogren|یاد|учить|улучш|вивч|学|배우|hoc|เรียน|belajar/;
  // The request word must sit next to what is asked for, not anywhere in a long post.
  // English verbs must also be the writer's own request ("I need", "we are looking for", or opening a sentence).
  const signal = [...t.matchAll(new RegExp(intent.source, "g"))].some((x) => {
    const en = /^(need(ing|s)?|looking for|searching for|seeking|want to|would like to)$/.test(x[0]);
    const before = t.slice(Math.max(0, x.index - 20), x.index);
    const clause = t.slice(Math.max(0, x.index - 60), x.index).split(/[.!?]/).pop()!;
    const rest = t.slice(x.index).split(/(?<=[.!?])/)[0];
    if (
      en &&
      (!/(^|[.!?]\s*|\b(i|we|my|our)\b[^.!?,]{0,12})$/.test(before) ||
        // Hypotheticals and rhetorical questions: "I'd need", "I would need", "why do I need", "if I need".
        /([’']d|\bwould|\bmight|\bcould)\s*$/.test(before) ||
        /\b(why|if|whether|unless)\b/.test(clause) ||
        // Advert-style question with no speaker: "Want to speak fluent English?"
        (!/\b(i|we|my|our)\b/.test(clause) && rest.trimEnd().endsWith("?")))
    )
      return false;
    const w = en
      ? t.slice(x.index, x.index + x[0].length + 60).split(/[.!?]/)[0]
      : t.slice(Math.max(0, x.index - 50), x.index + x[0].length + 50);
    // English requests must name the subject in the same sentence (not "I need clearer learning materials").
    if (en && !/english|ielts|toefl|toeic|\besl\b|pronunciation|accent|grammar|conversation/.test(w)) return false;
    return ask.test(w) || work.test(w) || learn.test(w) || /assessment|diagnostic|workshop/.test(w);
  });
  const age = x.published
    ? (Date.now() - Date.parse(x.published)) / 86400000
    : null;
  const stale = age !== null && age > 7; // owner rule: nothing older than a week
  const demand = !!m && lang !== "und" && signal && !blocked && !stale;
  const team =
    /team|company|employees|staff|corporat|equipo|empresa|equipe/.test(t);
  const need = /interview|entrevista|entretien|面试|面接|انٹرویو/.test(t)
    ? "Interviews"
    : /presentation|presenta/.test(t)
      ? "Presentations"
      : /meeting|reunion/.test(t)
        ? "Meetings"
        : team
          ? "Team training"
          : professional
            ? "Workplace communication"
            : active
              ? "Lessons"
              : "General English";
  const service =
    !demand || !professional
      ? null
      : /assessment|diagnostic/.test(t)
        ? "assessment"
        : /workshop|taller/.test(t)
          ? "workshop"
          : team
            ? "corporate"
            : /Interviews|Presentations/.test(need)
              ? "coaching"
              : "professional";
  const flags = [
    demand,
    active,
    !!service,
    age !== null && age <= 14,
    /urgent|asap|next week|tomorrow|urgente|manana|amanha/.test(t),
    professional,
    trusted,
    !!x.country && !!x.geoEvidence,
  ];
  const labels = [
    "Explicit request",
    "Actively seeking help",
    "Service match",
    "Published within 14 days",
    "Urgency",
    "Workplace relevance",
    "First-party evidence",
    "Country evidence",
  ];
  const breakdown = Object.fromEntries(
    labels.map((label, i) => [label, demand && flags[i] ? weights[i] : 0]),
  );
  const score = Math.min(
    100,
    Object.values(breakdown).reduce((a, b) => a + b, 0),
  );
  const reasons = !demand
    ? [
        blocked
          ? "Promotion, unrelated need or unsafe content"
          : stale
            ? "Published over 60 days ago"
            : "No clear learning request",
      ]
    : labels.filter((_, i) => flags[i]);
  if (demand && !service) reasons.push("No verified workplace fit yet");
  return {
    lang,
    need,
    service,
    score,
    qualified: demand && score >= threshold,
    demand,
    reasons,
    matched: m?.[0] || "",
    confidence: score / 100,
    breakdown,
  };
}
