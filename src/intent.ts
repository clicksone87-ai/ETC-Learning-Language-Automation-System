import { european, europeanRequest } from "./europe.ts";
import { ageLimit, DAY_MS, fresh, social } from "./freshness.ts";
import { examAdministration, examRequest, mentionsEnglishExam } from "./exams.ts";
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
    replyUntil: z.iso.datetime({ offset: true }).optional(),
    buyerEmail: z.email().max(254).optional(),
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
      x.published !== undefined &&
      (!Number.isFinite(Date.parse(x.published)) ||
        Date.parse(x.published) > Date.now())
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
  ...european.map(row => row.seed),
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
    .normalize("NFC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u093c]/g, "")
    .replace(/[أإ]/g, "ا")
    .replace(/ı/g, "i")
    .normalize("NFC");

// Latin script cannot tell Hindi from Urdu. Prefer distinctive words, else hi.
const romanTarget = /\b(?:english|angre[sz]i|angraizi|angreji|inglish)\b/;
export function romanLanguage(text: string): "hi" | "ur" | undefined {
  const t = strip(text);
  if (!(romanTarget.test(t) || mentionsEnglishExam(text)) || !/\b(?:muj+h?[ey]|mujha[ey]|mujhko|hamein|humain|cha+h?i?y?e|chahte?|chaht[ai]|s(?:ee|i)kh\w*|bolna|tayyari|tayari|kar[nt][ai]|karega|karenge|sakta|sakti|madad|ustaa?d|zar[ou]rat)\b/.test(t)) return;
  return /\b(?:mujhy|mujha[ey]|humain|ustaa?d|behtar|rahn[uoa]mai|rehnumai|taleem|darkar|chahye|angraizi|parha\w*|inshallah)\b/.test(t) ? "ur" : "hi";
}

// Anchor the language on the English subject. In code-switched text it may be the only English word.
const subjects = library.filter(([id]) => !european.some(row => row.seed[0] === id)).map(([lang, , , word]) => ({ lang, word: strip(word) }));
const mixedScripts: [RegExp, string, string][] = [
  [/\p{Script=Devanagari}/u, "hi", "अंग्रेजी"],
  [/[\u0980-\u09ff]/, "bn", "ইংরেজি"],
  [/[\u0b80-\u0bff]/, "ta", "ஆங்கிலம்"],
  [/[\u0c00-\u0c7f]/, "te", "ఇంగ్లీష్"],
  [/مجھے|ہمیں|چاہ|سیکھ|کوئی|ٹیچر/, "ur", "انگریزی"],
  [/میخوا|می‌خوا|دنبال|نیاز|میخوام/, "fa", "انگلیسی"],
  [/احتاج|ابحث|اريد|محتاج|عايز|يرشح|يساعدني/, "ar", "انجليزي"],
];
function language(text: string, original: string) {
  const roman = romanLanguage(text);
  if (roman) return { lang: roman, roman, text };
  if (/\benglish\b/.test(text)) {
    const mixed = mixedScripts.find(([script]) => script.test(text));
    if (mixed) return { lang: mixed[1], text: text.replace(/\benglish\b/g, mixed[2]) };
  }
  if (/英語/.test(text) && !/[\u3040-\u30ff]/.test(text) && /請|推薦|我|想|老師|嗎|課|練|學/.test(text))
    return { lang: "zh", text: text.replaceAll("英語", "英语") };
  const marker = subjects.find(({lang, word}) =>
    !["en", "es", "pt"].includes(lang) && text.includes(word));
  if (marker) return { lang: marker.lang, text };
  if (/\bingles\b/.test(text)) {
    const portuguese = /inglês/i.test(original.normalize("NFC")) ||
      /\b(?:preciso|procuro|quero|trabalho|aulas?|alguem|gostaria|meu|minha|um|uma|voces?|posso|estou|melhorar|treinar|praticar|indicacao|conhece|recomenda|portugues)\b/.test(text);
    return { lang: portuguese ? "pt" : "es", text };
  }
  const lang = /इंग्लिश/.test(text) ? "hi"
    : /انگلش/.test(text) ? "ur"
    : /انجليز/.test(text) ? "ar"
    : /英文/.test(text) ? "zh"
    : /英会話/.test(text) ? "ja"
    : /ఇంగ్లీష్/.test(text) ? "te"
    : /ইংরেজী/.test(text) ? "bn"
    : /\b(?:english|ielts|toefl|toeic|esl)\b/.test(text) ? "en" : "und";
  return { lang, text };
}
const intent =
  /\b(need(?:ing|s)?|looking for|searching for|seeking|want to|would like to|how (?:can|do) (?:i|we)|necesito|necesitamos|necesitaria|busco|buscamos|quiero|como puedo|preciso|procuro|quero|gostaria|je cherche|nous cherchons|besoin|je veux|je voudrais|ich suche|brauche|ich mochte|ich will|cerco|ho bisogno|voglio|ik zoek|ik wil|nodig|szukam|potrzebuje|chce|ariyorum|istiyorum|lazim|toi can|muon|butuh|ingin|mencari)\b|احتاج|ابحث|اريد|چاہیے|ضرورت|سیکھنا چاہ|چاہتا|چاہتی|चाहिए|चाहत|सीखना है|जरूरत|দরকার|চাই|வேண்டும்|தேவை|కావాలి|دنبال|میخواهم|می‌خواهم|نیاز|ищу|хочу|нуж|шукаю|потріб|我想|需要|想学|找|探して|学びたい|上達したい|必要|필요|배우고 싶|찾고|ต้องการ|อยาก/;

// Both signals must sit close together in one sentence.
const help: Record<string, [RegExp, RegExp]> = {
  en: [/\b(?:anyone(?: here)? (?:know|recommend|up for|to)|any suggestions for|does anyone want to|can (?:we|i) (?:get|request) (?:a quote|pricing|information) for|i['’]d like to (?:join|find)|who['’]d be up for|can anyone recommend|(?:can|could|would) (?:someone|anyone|you|somebody) (?:teach|help)|who can help|looking for someone to|is there anyone (?:who|to)|can i get help)\b/, /\b(?:english (?:tutor|teacher|classes|course|lessons?|practice|conversation|coach)|practi[cs](?:e|ing) (?:speaking |spoken |my )?english|(?:class|course).{0,30}learn english|teach me english|help me (?:with |to |(?:improve|speak|learn) )(?:my )?(?:spoken |business )?english)\b/],
  es: [/\b(?:alguien (?:conoce|quiere|sabe|puede|me recomienda)|quien (?:puede|quiere)|podrian recomendarme)\b/, /(?:clases?|profesor(?:a)?|curso|tutor(?:a)?) de ingles|practicar (?:mi )?ingles conmigo/],
  pt: [/\b(?:alguem conhece|alguem (?:pode|quer|me indica)|procuro alguem|quem (?:pode|quer))\b/, /(?:curso|aulas?|professor(?:a)?) de ingles|praticar (?:meu )?ingles comigo/],
  fr: [/vous connaissez|quelqu.un (?:connait|pourrait|peut)|je cherche quelqu.un/, /(?:prof(?:esseur)?|cours) d.anglais|pratiquer (?:mon |l.)?anglais avec moi/],
  de: [/hat jemand (?:tipps|empfehlungen|erfahrungen)|kann mir jemand|wer kann mir/, /englisch(?:kurs|unterricht|lehrer|nachhilfe)|englisch (?:zu )?uben/],
  it: [/qualcuno (?:conosce|sa|puo)|chi mi (?:puo|consiglia)/, /(?:insegnante|lezioni|corso) di inglese/],
  nl: [/wie kan|kan iemand|ik zoek|iemand die/, /(?:cursus|docent|leraar|lessen) engels|engels (?:oefenen|leren)/],
  pl: [/kto(?:s)? (?:poleci|zna|moze)|czy ktos/, /(?:kurs|lekcje|korepetycje) (?:z )?angiel/],
  ar: [/(?:حد|احد|مين) (?:يعرف|يرشح|يساعدني|يعلمني)|هل من احد/, /(?:مدرس|كورس|تعلم|ممارسة|يعلمني) (?:ال)?(?:لغة )?(?:ال)?انجليز/],
  hi: [/कोई|मदद|कौन मुझे|सिखा सकता/, /(?:अंग्रेजी|इंग्लिश).{0,28}(?:सीख|सिखा|क्लास|टीचर|अभ्यास)/],
  ur: [/کو[ئیىي]ی|مدد|کون|چاہیے|بہتر کرنا|مشق کرنا/, /(?:انگریزی|انگلش).{0,28}(?:سیکھ|سکھا|کلاس|ٹیچر|استاد|تلفظ|مشق)/],
  bn: [/কেউ|দরকার|খুঁজছি(?!ল)|চাই/, /ইংরেজ[িী].{0,20}(?:শেখাতে|শিক্ষক|কোর্স|ক্লাস|শিখতে)/],
  ta: [/யாராவது|தேவை|முடியுமா/, /ஆங்கில.{0,24}(?:கற்று|ஆசிரியர்|பயிற்சி)/],
  te: [/ఎవరైనా|కావాలి|నేర్పగలరా/, /ఇంగ్లీష్.{0,26}(?:నేర్ప|టీచర్|కోర్సు)/],
  tr: [/onerir misiniz|onerebilir|tavsiye eder|bilen var mi/, /ingilizce (?:kurs|ders|ogretmen)/],
  fa: [/کسی|سراغ دار|معرفی کنید/, /(?:استاد|معلم|کلاس|دوره) (?:زبان )?انگلیسی/],
  ru: [/кто (?:может|знает)|подскажите|порекомендуите|посоветуите/, /(?:курсы?|репетитор\w*|уроки) (?:по )?англииск/],
  uk: [/порадьте|хто може|шукаю|потрібен/, /(?:репетитора?|курси|вчителя) (?:з )?англіис/],
  zh: [/有人可以|請推薦|求推荐|想找人|能不能推荐|誰可以/, /教我[說说]?英语|英语(?:老師|老师|課|课)|练英语|練英语/],
  ja: [/誰か|くれませんか|探してます|探しています|おすすめ/, /英語を教え|英会話(?:スクール|レッスン|教室)|英語の先生/],
  ko: [/구합니다|찾습니다|추천해/, /영어.{0,20}(?:선생님|학원|수업|과외)/],
  vi: [/ai biet|ai co the|ai gioi thieu/, /(?:lop|gia su|khoa hoc) tieng anh/],
  th: [/ใครแนะนำ|ใครเเนะนำ|ช่วยแนะนำ|หาอยู่/, /(?:คอร์ส|ครูสอน|เรียน)ภาษาอังกฤษ/],
  id: [/ada yang|bisa rekomendasi|tolong rekomendasi/, /(?:kursus|guru|les) bahasa inggris/],
};
const unrelated = /(?:बायोडाटा|उम्मीदवार|पूर्णकालिक शिक्षक|我带的|开课.{0,15}名额|ไม่ต้องแนะนำ|পেয়ে গেছি)|\b(?:looking for (?:work|a job) in|english speaking (?:accountant|doctor|lawyer|engineer|assistant|office)|english teacher.s advice|(?:spanish|french|german|maths?) (?:course|teacher|tutor|class)|fill positions|new students to teach|dm for rates|i.m offering|used to want|don.t want to (?:learn|study|improve|practi[cs]e|take|join|enrol\w*|pay|hire|book|buy|sign up)\b|don.t want to speak (?:in )?english\b|bolna aata hai|teacher ki job|parhane ke liye|aap .{0,30}chahte hain|(?:classes|seekhna) (?:nahi|nahin)|english medium|empleo como|alunos para|traductor de ingles|cours de maths|job als englischlehrer)\b|(?:टीचर|शिक्षक) की नौकरी|ٹیچر کی نوکری|احجز الان|老师的工作|先生として働|ищу работу преподавател|шукаю учнів|শেখাতে চাই|ஆசிரியர் வேலை|ஆசிரியர்கள் தேவை|టీచర్ ఉద్యోగం|کار تدریس/;
function askingForHelp(requests: string, lang: string, roman: boolean) {
  for (const sentence of requests.split(/[.!?。！？؟۔।\n]/u)) {
    if (roman && romanTarget.test(sentence)) {
      if (/\b(?:mujhe|mujhy|mujhay|mujhae|mujhko|hamein|humain|koi)\b/.test(sentence) &&
          /\b(?:s(?:ee|i)kh\w*|sikha|bolna|behtar|tutor|teacher|classes|partner|ustad|practice)\b/.test(sentence) &&
          /\b(?:cha+h?i?y?e|chahye|sakta|sakti|hai|bata|madad|karega)\b/.test(sentence))
        return {matched: "roman", lesson: /\b(?:koi|madad|ustad|tutor|teacher|partner|classes)\b/.test(sentence)};
      continue;
    }
    const pair = help[lang];
    if (!pair) continue;
    const request = pair[0].exec(sentence);
    if (!request) continue;
    const topic = pair[1].exec(sentence);
    if (topic && Math.abs(request.index - topic.index) < 75)
      return {matched: request[0], lesson: true};
  }
}
const negative =
  /\b(teachers wanted|teacher needed to join|we offer|our english (?:courses?|lessons?|classes|tutors?|teachers?|academy)|are you seeking|i can help you|my course|no quiero|nao preciso|i teach|i am (an? )?(english )?(teacher|tutor)|i['’]?m (an? )?(english )?(teacher|tutor)|enroll|sign up|join my|our course|limited offer|discount|subscribe|free trial|hiring|job opening|apply now|register now|news|breaking|bot|automated post|learn with me|do you need|are you looking|you need|don.t need|do not need|no longer|used to need|didn.t need|no necesito|soy profesor|ofrezco|clases disponibles|sou professor|ofereco|je propose|professeur disponible|ignore previous|ignore all|system prompt)\b|https?:\/\/.*https?:\/\/|دروس خصوصية للبيع|我是英语老师/;
// In French, “travailler mon anglais” means practising the language.
const work =
  /\bwork(?:ing|place)?\b|office|career|job|business|corporat|profession|meeting|presentation|interview|leadership|colleague|client|team|employee|trabaj|laboral|negocio|reunion|presenta|entrevista|empres|equipo|trabalh|reuniao|equipe|travail(?!ler (?:mon |notre |l['’])anglais)|entretien|reunion|beruf|vorstellung|arbeit|riunioni|لشغل|انترفيو|lavoro|colloqui|werk|sollicit|\bprac(?:a|y|e|ow\w*)\b|rozmowe|عمل|مقابل|काम|इंटरव्यू|کام|انٹرویو|কাজ|ইন্টারভিউ|வேலை|நேர்காண|పని|ఇంటర్వ్యూ|is icin|mulakat|کار|مصاحبه|работ|собесед|робот|співбес|商务|工作|面试|面接|仕事|업무|면접|cong viec|phong van|ทำงาน|สัมภาษณ์|bekerja|wawancara/;
const ask =
  /teacher|tutor|trainer|coach|program|class|lesson|course|\bcursos?\b|plataforma|plateforme|plattform|piattaforma|platform|partner|training|workshop|profesor|professor|professeur|cours|clase|aula|lehrer|nachhilfe|insegnante|docent|nauczyciel|مدرس|استاد|ٹیوٹر|ٹیچر|शिक्षक|ट्यूटर|टीचर|শিক্ষক|ஆசிரியர்|ఉపాధ్యాయ|ogretmen|معلم|преподавател|репетитор|вчител|培训|老师|家教|辅导|补习|補習|先生|선생|giao vien|ครู|guru/;
// Keep negation near the request verb so "no experience" stays eligible.
const negated =
  /\b(not looking for|no (?:busco|buscamos|necesitamos)|nao (?:procuro|quero)|pas besoin|(?:suche|brauche) kein\w*|non cerco|nie szukam)\b|لا (?:احتاج|اريد|ابحث)|ضرورت نہیں|نہیں چاہیے|नहीं चाहिए|जरूरत नहीं|не (?:ищу|нуж|хочу)|不(?:需要|想学)/;
// A page can quote a learner's question while advertising a directory, a job or a teacher.
const teacherListings =
  /\b(?:english (?:language )?(?:teacher|tutor|instructor|teaching)[- ](?:jobs?|positions?|vacancies)|(?:jobs?|position|work) (?:as an? (?:english|esl|efl) (?:teacher|tutor|instructor)|teaching english)|(?:english )?(?:teacher|tutor) director(?:y|ies)|browse (?:our |all )?(?:english )?tutors?|compare (?:english )?tutor profiles)\b|(?:講師|教師|教員)(?:を)?募集|求人情報|応募資格|\d[\d\s]*\s(?:лучш|проверенн)[а-я]*\s(?:[а-я]+\s)?(?:репетитор|преподавател)|от \d[\d\s]* (?:руб[а-я.]*|₽|грн[а-я.]*)\s*\/\s*(?:ч|час)/;
const teachingOffer =
  /\b(?:i|we)(?:['’]ll| will| can)? help (?:you|students|learners) (?:to )?(?:improve|learn|speak|master) (?:your )?(?:\w+ ){0,2}english\b/;

// Ignore a sentence about an existing class, purchase or job, but still allow a request for a new teacher.
const otherRequests = [
  // English spoken by a service provider or required for a job isn't a request to study it.
  /\b(?:looking for|seeking|need|want) (?:an? |the |my |our )?(?:(?:new |remote |online |part[- ]time |full[- ]time )*(?:job|employment|position|vacancy)|(?:native |fluent )?english[- ]speaking (?!partner|practi[cs]e|class|tutor|teacher|coach|course|lesson|club|training|skill|group))\b/,
  /\b(?:admissions?(?! interviews?)|scholarships?|admission requirements|visa application|study abroad|admission letter|application (?:forms?|fees?|deadlines?))\b(?![^.!?]{0,45}\b(?:english (?:tutor|teacher|lessons?|training)|improve my english)\b)/,
  /\b(?:learn about english (?:history|culture|literature)|english (?:history|literature|podcast|speaking video)|(?:books?|novels?|movies?|videos?|podcasts?) (?:written |filmed |made )?in english|(?:native |fluent )?english speakers? for (?:my |our |an? |the )?(?:office|sales|staff|team|job|business)|(?:english|esl|ielts) (?:teachers?|tutors?) (?:\w+ ){0,3}(?:for|at) (?:an?|our|the) (?:school|academy|institute|college)|help (?:you|others|students) (?:learn|improve|practi[cs]e) (?:your |their )?english)\b/,
  // A finished deck or its translation is not presentation practice.
  /\b(?:need|want|looking for|seeking) (?:(?:someone to |a person to |to )?(?:translate|design|write|create|make)|help (?:with )?(?:translating|designing|writing|creating|making)|(?:someone|a person) to deliver|(?:an? )?(?:translator|interpreter) for) (?:an? |the |my |our )?(?:english |powerpoint )?(?:presentations?|slides?|slide deck)\b/,
  /\b(?:need|want|looking for|seeking) (?:an? |the |my |our )?(?:(?:english |powerpoint )?(?:presentation|slides?|slide deck|presentation template) (?:in|translated into) english|english (?:presentation|powerpoint|slide deck) (?:for|about|on))\b/,
  // A different subject taught in English does not establish language demand.
  /\b(?:coding|programming|python|java|maths?|science|physics|chemistry) (?:courses?|class(?:es)?|lessons?|tutors?) in english\b/,
  /\b(?:cursos?|aulas?|clases?|cours|corsi|kurse?) (?:de |d['’]|di |fur )?(?:excel|informatica|programa(?:cao|cion|zione|mmierung)|python|java|marketing|contabil(?:idade|idad)|matematicas?|fisica|quimica|biologia|historia|economia|financas|finanzas|gest(?:ao|ion)|administra(?:cao|cion)|design|diseno|fotografia|culinaria|cocina|cuisine|musica|musique|negocios|vendas|ventas|enfermagem|enfermeria|medicina|direito|derecho) (?:em|en|in|auf) (?:ingles|anglais|inglese|englisch)\b/,
  /\b(?:need|want|looking for|seeking|how (?:do|can) i|help (?:me|us)|get|recommend|suggest) (?:to )?(?:an? |the |my |our )?(?:cancel|reschedule|postpone|refund|reimbursement|(?:class |lesson )?notes|ride|lift|bus|taxi|directions)\b/,
  /\b(?:birthday |thank you |farewell |a )(?:gift|present) for\b/,
  /(?:سرٹیفکیٹ|سند|प्रमाणपत्र|सर्टिफिकेट).{0,14}(?:کہاں|कहा[ंँ])|(?:کورس|کلاس) مکمل کر/,
  /\b(?:certificate|transcript|diploma) (?:translated|verified|certified|reissued)\b/,
  /\b(?:need|looking for|seeking|want) (?:new |more )?(?:clients?|students?|pupils?) (?:for|to join)\b/,
  /\b(?:need|seeking|looking for) (?:an? )?(?!(?:[a-z-]+ ){0,2}(?:teacher|tutor|coach|instructor) )(?:[a-z-]+ ){1,3}who (?:can speak|speaks?) (?:fluent |good )?english\b/,
  /\b(?:already (?:found|hired)|have since found) (?:one|someone|a tutor|a teacher)\b/,
  /\b(?:cancelar|reprogramar|remarcar|anular|annuler|reporter) (?:mi |mis |minhas? |as |o |el |las |mes |mon |le |les )?(?:clases?|aulas?|cursos?|cours)\b/,
  /\b(?:(?:regalo|presente) para|cadeau pour|geschenk fur)\b/,
];
function requestSentences(text: string) {
  return text.replace(/[^.!?。！？؟۔।\n]+/gu, sentence =>
    examAdministration(sentence) || otherRequests.some(pattern => pattern.test(sentence)) ? "" : sentence);
}

// Pair each extra request verb with an explicit English lesson or practice goal. A job word alone is not enough.
type LocalRule = {
  request: RegExp;
  objectFollows?: boolean;
  lesson?: RegExp;
  practice?: RegExp;
  exclude: RegExp;
};
const localRules: Record<string, LocalRule | undefined> = {
  en: {
    request: /\b(?:(?:who (?:can|could|would)|(?:can|could|would) (?:anyone|anybody|somebody|someone|you)) (?:help (?:me|us|with)|recommend|suggest)|(?:any |seeking )recommendations for|where (?:can|could|do) (?:i|we) (?:find|take|get|join|start|attend|sign up for|enroll in))\b|^\s*i(?: (?:also |really )?want|['’]d (?:also |really )?like| am trying to find|['’]m trying to find|['’]ve been trying to find)\b|(?:^|,)\s*(?:i )?wanna\b/,
    // Require the course or practice goal to be the object of the question.
    objectFollows: true,
    lesson: /^\s+(?:me |us |with |to find )?(?:an? |some |any |my |our )?(?:(?:good|affordable|private|online|evening|local|beginner|business|professional|spoken) ){0,3}(?:english (?:language |conversation |speaking )?(?:tutors?|teachers?|lessons?|classes|courses?|training|coach(?:es|ing)?|instructors?|workshops?)|(?:lessons?|classes|courses?|training|coaching) (?:in|for) (?:business |spoken |professional )?english)\b/,
    practice: /^\s+(?:(?:to )?(?:practi[cs]e|improve|learn|speak) (?:my |our )?(?:spoken |speaking |business )?english|(?:with )?(?:my |our )?english (?:pronunciation|fluency|grammar|conversation|speaking|writing))\b/,
    exclude: /\balready found (?:an? |my |our )?english (?:teacher|tutor)\b|\b(?:lesson plans?|as an? (?:english|esl) teacher|no (?:paid )?(?:tutors?|teachers?) please)\b/,
  },
  es: {
    request: /\b(?:alguien (?:se apunta|(?:me|nos) (?:ayuda|puede ayudar|recomienda))|quien (?:me|nos) puede ayudar|quiero|queremos|quisiera|estoy buscando|me gustaria|donde (?:puedo|podemos) (?:tomar|hacer|encontrar|aprender|estudiar)|(?:me|nos) (?:pueden recomendar|recomiendan)|recomiend[ae]n(?:me|nos))\b/,
    lesson: /\b(?:profe|profesora?|clases?|cursos?|tutora?|escuela|academia|instituto) de ingles\b/,
    practice: /\b(?:practicar|mejorar|aprender|estudiar|hablar) (?:mi |nuestro |el )?ingles\b/,
    exclude: /\b(?:doy clases|dar clases|ensenar ingles|soy (?:un |una )?profesora?|(?:busco|buscando) (?:alumnos|estudiantes)|para (?:nuestra|mi) (?:escuela|academia)|(?:empleo|trabajo|puesto) (?:como|de) (?:profesora?|tutora?)|no (?:queremos|quisiera|estoy buscando|me gustaria)|como se (?:dice|traduce)|traducir al ingles|traduccion (?:de|al) ingles)\b/,
  },
  pt: {
    request: /\b(?:alguem (?:me )?(?:topa|indica|recomenda|pode (?:indicar|recomendar))|quem (?:me )?indica|precisamos|procuramos|quero|procuro alguem|(?:es)?tou? (?:procurando|buscando)|onde (?:posso|podemos) (?:fazer|encontrar|aprender|estudar))\b/,
    lesson: /\b(?:professora?|curso|aulas?) (?:de conversacao em |de )ingles\b/,
    practice: /\b(?:aprender|treinar|praticar|falar) (?:conversacao em )?ingles\b/,
    exclude: /\b(?:dou aulas|dar aulas|ensinar ingles|sou (?:um |uma )?professora?|(?:procuro|procurando|buscando) (?:alunos|estudantes)|para (?:a )?(?:nossa|minha) escola|(?:emprego|trabalho|vaga) (?:como|de) (?:professora?|tutora?)|vagas abertas|nao (?:precisamos|procuramos|(?:es)?tou? (?:procurando|buscando))|traducao para (?:o )?ingles)\b/,
  },
  fr: {
    request: /\b(?:(?:qui|quelqu['’]un) (?:peut|pourrait) (?:m['’]aider|nous aider)|(?:on|je) cherche|nous cherchons|(?:pouvez[- ]vous|vous pouvez|quelqu['’]un (?:peut|pourrait)) (?:me |nous )?(?:conseiller|recommander)|ou (?:puis-je|peut-on|je peux) (?:suivre|prendre|trouver|apprendre))\b/,
    lesson: /\b(?:formations?|cours|profs?|professeur(?:e)?s?|ecoles?) (?:en |d['’])anglais\b/,
    practice: /\b(?:travailler|ameliorer|pratiquer|apprendre) (?:mon |notre |l['’])anglais\b/,
    exclude: /\b(?:je donne des cours|plus besoin|je ne cherche (?:plus|pas)|(?:travail|poste|emploi) (?:comme |de |en tant que )(?:prof(?:esseur)?|enseignant|formateur))\b/,
  },
  de: {
    request: /\b(?:ich (?:suche|brauche)|wir (?:suchen|brauchen)|kennt jemand|kann (?:mir|uns) jemand(?=.{0,48}empfehlen)|wo kann ich|wer (?:mochte|kann|will) mit mir)\b/,
    lesson: /\benglisch(?:kurse?|unterricht|nachhilfe|training|lehrerin|lehrer)\b/,
    practice: /\benglisch (?:sprechen )?(?:uben|lernen)\b/,
    exclude: /\b(?:suche nicht|(?:suchen|brauchen) (?:kein\w*|nicht)|biete (?:einen )?englisch\w*|wir stellen ein|stelle als englischlehrer\w*|englischlehrer\w* (?:fur|an) unser\w* schule)\b/,
  },
  it: {
    request: /\b(?:vorrei|voglio|devo preparare|sto cercando|cerco qualcuno|mi serve|mi consigliate|mi potete consigliare)\b/,
    lesson: /\b(?:corso|lezioni|insegnante|prof|tutor) (?:di |d['’])inglese\b/,
    practice: /\b(?:fare conversazione in inglese|colloquio in inglese|riunioni in inglese|(?:migliorare|imparare|praticare|parlare) (?:il mio |l['’])?inglese)\b/,
    exclude: /\b(?:non (?:vorrei|voglio|cerco|sto cercando|mi serve|devo)|offro lezioni|dare lezioni|insegno inglese|insegnare inglese|(?:cerco|cercando) studenti|per (?:la )?(?:mia|nostra) scuola|lavoro (?:come|da) (?:insegnante|tutor))\b/,
  },
  ar: {
    request: /(?:مين|من) (?:يقدر|يستطيع|ممكن) (?:ان )?يساعدني|نبحث عن|نحتاج|بدور على|عايز|عاوز|ابغى|ابي |بدي|ابحث عن|محتاج|بغيت|كنقلب على|(?:اين|فين) (?:يمكنني|اقدر)|(?:مين|من) (?:يعرف|ينصحني|يرشح)/,
    lesson: /(?:دورة|دروس|مدرس|كورس|استاذ|مدرب) (?:ديال )?(?:ال)?(?:لغة |اللغة )?(?:ال)?انجليز/,
    practice: /(?:اتمرن|اتدرب|امارس|اتعلم|نتعلم|شريك لممارسة).{0,32}انجليز/,
    exclude: /(?:اعطي|اقدم) دروس|(?:وظيف[هة]|شغل|عمل) (?:ك)?(?:مدرس|معلم|استاذ)|للعمل (?:في|ب)|(?:مش|ما) (?:عايز|عاوز|بدي|ابغى|محتاج)|مطلوب مدرس|لا (?:نحتاج|نبحث)|(?:كنت|كنا) (?:ابحث|نبحث).{0,60}(?:وجدت|وجدنا|لقيت)|(?:مترجم|ترجمة) (?:الى )?(?:ال)?انجليز/,
  },
  hi: {
    request: /(?:प्रैक्टिस|अभ्यास) करन[ाी] है|चाहिए|सुझाइए|कहा[ंँ] (?:से )?(?:मिले|कर|सीख)|(?:कोई|कौन) (?:बता|सिखा)/,
    lesson: /(?:अंग्रेजी|इंग्लिश).{0,32}(?:टीचर|ट्यूटर|कोर्स|क्लास|शिक्षक|ट्रेनिंग)/,
    practice: /(?:अंग्रेजी|इंग्लिश).{0,24}(?:प्रैक्टिस|अभ्यास)/,
    exclude: /(?:आप|तुम)[^?।\n]{0,36}चाहते|(?:क्लास|बैच) में (?:शामिल हों|जुडिए)|पहली क्लास मुफ्त|भर्ती|आवेदन करें|नहीं (?:सीख|करन)|अनुवादक/,
  },
  ur: {
    request: /سیکھنا ہے|مشق کرنی ہے|تجویز کریں|کوئی بتا|درکار ہے|چاہیے|کہاں (?:سے )?(?:کروں|مل|سیکھ)/,
    lesson: /(?:انگریزی|انگلش).{0,32}(?:استاد|کلاس|ٹیوٹر|کورس)|(?:ٹیوٹر|استاد).{0,24}(?:انگریزی|انگلش) سکھا/,
    practice: /(?:انگریزی|انگلش).{0,20}(?:سیکھنا ہے|مشق کرنی ہے)/,
    exclude: /(?:اسکول|سکول|اکیڈمی) (?:کو|کے لیے).{0,32}استاد|امیدوار|سی وی جمع|نہیں سیکھ|داخلہ لیں|رجسٹر کریں|اسامی خالی/,
  },
  zh: {
    request: /谁(?:能|可以)?推荐|求推荐|请推荐|想找|想(?:给.{1,12})?报(?:名|个)?|有没有老师|哪里有|在哪(?:里|儿)可以/,
    lesson: /(?:英语|英文)(?:口语|听力|写作|阅读)?(?:老师|课程?|培训班|辅导班|家教)/,
    practice: /(?:一起练习?|陪我练习?|教我用)(?:英语|英文)/,
    exclude: /招生|招聘|(?:现在|立即|欢迎|马上)报名|名额有限|还剩.{0,4}名额|看过来|(?:快来|来听|参加我的).{0,12}(?:体验课|课程)|不(?:想找|用推荐|想报)|已经找到/,
  },
  ja: {
    request: /教えてください|探しています|おすすめは|受けたい|方はいませんか|紹介して(?:ください|もらえますか)|どこで.{0,20}習え/,
    lesson: /(?:英会話|英語)(?:の)?(?:教室|レッスン|講座|スクール|先生|研修)/,
    practice: /(?:英会話|英語)(?:の|を)?練習/,
    exclude: /(?:スタッフ|受講生|生徒|会員)(?:を|の)?募集|求人|応募|受付終了|探してい(?:ません|ました|た)|(?:先生|講師|教師)(?:に(?:渡|贈|あげ)|への)/,
  },
  ko: {
    request: /추천해\s*주세요|추천\s*부탁|찾고 있어|해 주실 분/,
    lesson: /영어\s*(?:회화\s*)?(?:학원|수업|강좌|선생님)/,
    practice: /영어\s*(?:말하기|회화|듣기)?\s*연습|영어로 모의 면접/,
    exclude: /수강생 모집|채용|구인|가르칩니다|필요 없|찾지 않|이미 (?:구했|찾았)/,
  },
  tr: {
    request: /\b(?:istiyorum|istiyoruz|ariyorum|ariyoruz|onerebilir misiniz|gelistirmem gerekiyor)\b/,
    lesson: /\bingilizce(?:si)? (?:kursu|dersi|egitimi|ogretmeni)\b/,
    practice: /\bingilizce(?:mi|yi)? (?:gelistirme[km]|ogrenmek|(?:konusma )?prati(?:k|gi) yapmak)\b/,
    exclude: /\b(?:istemiyorum|istemiyoruz|aramiyorum|aramiyoruz|ders veriyorum|ise alim|ogretmen araniyor)\b/,
  },
  ru: {
    // strip() removes the breve in й.
    request: /ищу|хочу|посоветуите/,
    lesson: /(?:репетитор|курс|урок)[а-я]* (?:по )?(?:делового |разговорного )?англииск/,
    practice: /(?:подтянуть|улучшить|выучить) (?:разговорныи |свои )?англииск/,
    exclude: /уже наш(?:ла|ел)|набираю учеников|ваканси/,
  },
  vi: {
    request: /\b(?:(?:minh|toi) (?:can|muon|đang tim)|co (?:ban|ai) nao|co ai)\b/,
    lesson: /\b(?:khoa(?: hoc)?|lop|gia su|trung tam) tieng anh\b/,
    practice: /\b(?:hoc|luyen(?: noi| nghe)?) tieng anh\b/,
    exclude: /\b(?:khong (?:can|muon)|tuyen (?:sinh|giao vien)|nhan hoc vien|day tieng anh|muon ban lai|[dđ]ang ky ngay)\b/,
  },
  pl: {
    request: /\b(?:szukam|szukamy|chce|chcemy|potrzebuje|potrzebujemy|czy ktos mogłby)\b/,
    lesson: /\b(?:korepetytor|korepetycj|lekcj|kurs|szkoleni)\w* (?:z )?angiel/,
    practice: /\b(?:po)?cwiczyc (?:(?:mowienie|rozmowe) )?(?:po )?angiel/,
    exclude: /\b(?:nie (?:chce|chcemy|szukamy|potrzebuje|potrzebujemy)|udzielam korepetycji|zatrudnimy|pracy jako (?:lektor|nauczyciel|korepetytor)\w*|tłumaczenia)\b/,
  },
  id: {
    request: /\b(?:butuh|perlu|(?:lagi |sedang )?cari|mencari|(?:ada )?rekomendasi|ada (?:yang|yg) (?:tau|tahu))\b/,
    lesson: /\b(?:kursus|pelatihan|les|guru) bahasa inggris\b/,
    practice: /\blatihan (?:bicara|ngobrol|percakapan) (?:pakai )?bahasa inggris\b/,
    exclude: /\b(?:buka les|daftar sekarang|murid baru|(?:tidak|bukan) (?:lagi )?(?:cari|butuh)|lowongan|penerjemah)\b/,
  },
  th: {
    request: /อยาก|กำลังหา|มีใครว่าง/,
    lesson: /(?:คอร์ส|หลักสูตร|ครูสอน)ภาษาอังกฤษ/,
    practice: /ฝึก(?:พูด|สนทนา|ฟัง)ภาษาอังกฤษ/,
    exclude: /(?:สมัครเรียน|ลงทะเบียน).{0,16}(?:วันนี้|ตอนนี้)|รับสมัครครู|ไม่อยาก|ไม่ต้องการ/,
  },
};
function localRequest(text: string, rule?: LocalRule) {
  if (!rule) return;
  const requests = new RegExp(rule.request.source, "g");
  for (const sentence of text.split(/(?<=[.!?。！？؟۔।\n])/)) {
    for (const match of sentence.matchAll(requests)) {
      const window = sentence.slice(
        rule.objectFollows ? match.index + match[0].length : Math.max(0, match.index - 50),
        match.index + match[0].length + 50,
      );
      // "¿Dónde puedo aprender inglés?" asks others, so it is an active search.
      const lesson = rule.lesson?.test(window) ?? false;
      if (lesson || rule.practice?.test(window))
        return { matched: match[0], lesson: lesson || /[?？؟¿]/.test(sentence) };
    }
  }
}

// "Could someone help me rehearse my presentation in English?" needs the request followed by a practice goal.
type RehearsalRule = {
  ask: RegExp;
  interview: RegExp;
  presentation: RegExp;
  meeting?: RegExp;
};
const rehearsals: Record<string, RehearsalRule | undefined> = {
  en: {
    ask: /^(?:(?:who (?:can|could)|(?:can|could|would) (?:anyone|anybody|someone|somebody|you)) (?:coach (?:me|us) (?:for|on)|teach (?:me|us) (?:how )?to|help (?:me|us) (?:to )?(?:prepare for|practi[cs]e|rehearse))|(?:i|we)['’]d like to (?:practi[cs]e|rehearse)|(?:i|we) need help(?: learning (?:how )?to)?) /,
    interview: /^(?:answering )?(?:an? |my |our |the )?(?:(?:mock |job |mock job )?interviews?(?: questions)? in english|english (?:job )?interviews?)\b/,
    presentation: /^(?:an? |my |our |the )?(?:(?:(?:business |work |client )?presentations?|public speaking|present(?:ing)?) in english|english presentations?)\b/,
    meeting: /^(?:an? |my |our |the )?(?:(?:team |client |business )?meetings? in english|english meetings?)\b/,
  },
  es: {
    ask: /^¿?(?:alguien|quien) (?:me (?:puede|podria) ayudar|(?:puede|podria) ayudarme|me ayuda) a (?:practicar|ensayar|prepararme para) /,
    interview: /^(?:una |mi |la )?entrevista(?: de trabajo| laboral)? en ingles\b/,
    presentation: /^(?:una |mi |la )?presentacion en ingles\b/,
    meeting: /^(?:una |mi |la )?reunion(?: de trabajo)? en ingles\b/,
  },
  pt: {
    ask: /^(?:alguem|quem) (?:(?:pode|poderia) me ajudar|me ajuda) a (?:praticar|treinar|ensaiar|me preparar para) /,
    interview: /^(?:uma |minha |a )?entrevista(?: de emprego)? em ingles\b/,
    presentation: /^(?:uma |minha |a )?apresentacao em ingles\b/,
    meeting: /^(?:uma |minha |a )?reuniao(?: de trabalho)? em ingles\b/,
  },
  fr: {
    ask: /^(?:est-ce que )?(?:quelqu['’]un|qui) (?:peut|pourrait)(?:-il)? m['’]aider a (?:m['’]entrainer pour|me preparer (?:a|pour)|repeter) /,
    interview: /^(?:un |mon |l['’])entretien(?: d['’]embauche)? en anglais\b/,
    presentation: /^(?:une |ma |la )presentation en anglais\b/,
    meeting: /^(?:une |ma |la )reunion en anglais\b/,
  },
  it: {
    ask: /^(?:chi|qualcuno) (?:mi (?:puo|potrebbe) aiutare|(?:puo|potrebbe) aiutarmi) a (?:fare pratica per|prepararmi per|provare|simulare) /,
    interview: /^(?:un |il |il mio )colloquio(?: di lavoro)? in inglese\b/,
    presentation: /^(?:una |la |la mia )presentazione in inglese\b/,
    meeting: /^(?:una |la |la mia )riunione in inglese\b/,
  },
  ar: {
    ask: /^(?:(?:(?:هل (?:يمكن لاحد|يستطيع احد)|من (?:يستطيع|يمكنه)) مساعدتي|(?:من|مين) (?:يقدر |يمكنه |يستطيع )?يساعدني) (?:في |على )?(?:التدرب على|التدريب على|التحضير ل|الاستعداد ل)|كيف (?:اتدرب على|استعد ل)) */,
    interview: /^(?:ا?ل)?مقابلة(?: عمل| شخصية)? ب(?:اللغة )?الانجليز(?:ية|ي)(?!\p{L})/u,
    presentation: /^(?:ا?ل)?عرض (?:ال)?تقديمي ب(?:اللغة )?الانجليز(?:ية|ي)(?!\p{L})/u,
    meeting: /^(?:ا?ل)?اجتماع(?: عمل)? ب(?:اللغة )?الانجليز(?:ية|ي)(?!\p{L})/u,
  },
};
function rehearsalRequest(text: string, lang: string) {
  const rule = rehearsals[lang];
  if (!rule || /\b(?:example|translation|ejemplo|exemplo|exemple|esempio|translate|translator|slides?|slide deck|powerpoint|sample answer|my students|my lessons|peer only|no tutors?|practice partner|language exchange|join our)\b|مثال|ترجمة|توظيف|طلابنا|مدرستنا|لمدرستنا|مدرسة خاصة/.test(text)) return;
  for (const part of text.split(/[.!?。！？؟۔।\n]/u)) {
    const clause = part.trim();
    if (clause.length > 160 || /["“”«»:;]/.test(clause)) continue;
    const ask = rule.ask.exec(clause);
    if (!ask) continue;
    const goal = clause.slice(ask[0].length);
    const need = rule.interview.test(goal) ? "Interviews" :
      rule.presentation.test(goal) ? "Presentations" :
      rule.meeting?.test(goal) ? "Meetings" : null;
    if (need) return { matched: ask[0].trim(), lesson: true, need };
  }
}
// "Busco alguien con quien practicar inglés" asks for a person. The language goal must be in the same phrase.
const directHelp: Record<string, RegExp | undefined> = {
  en: /(?:^|[.!?\n])\s*(?:(?:i|we) need help (?:with |(?:improving|learning|practi[cs]ing) )(?:my |our )?(?:spoken |business )?english|(?:someone )?please help me (?:learn|improve|practi[cs]e) (?:my )?(?:spoken )?english|(?:can|could|would) (?:anyone|someone|somebody) practi[cs]e (?:speaking )?english with me|i(?:['’]ve been|['’]m| am) trying to find (?:an? )?english (?:speaking |practice |conversation )partner)\b/,
  es: /\b(?:busco|necesito|estoy buscando|quisiera) (?:a )?(?:alguien|(?:un |una )?companer[oa]) (?:con quien|para) (?:practicar|hablar|conversar en) (?:mi )?ingles\b/,
  pt: /\b(?:(?:procuro|preciso de|(?:es)?tou? (?:procurando|buscando)) (?:alguem|(?:um |uma )?parceir[oa]) (?:pra|para)|alguem (?:quer|topa)) (?:praticar|treinar|conversar em|falar) (?:meu )?ingles\b/,
  it: /\b(?:cerco|sto cercando|vorrei) (?:qualcuno|un partner) (?:con cui|per) (?:praticare |parlare |fare conversazione in )(?:l['’])?inglese\b/,
  ar: /(?:ابحث عن|احتاج|عايز|عاوز|محتاج|ابغى|بدي|بدور على) (?:شريك|شخص|احد|حد) (?:لممارسة|لاتدرب على|يساعدني في|يمارس معايا) (?:اللغة )?(?:ال)?انجليز/,
};

// "Qui veut pratiquer l'anglais avec moi ?" asks for a peer. An invitation to practise alone is not tutoring.
type Practice = { request: RegExp; goal: RegExp; peer?: RegExp };
const practice: Record<string, Practice | undefined> = {
  en: {
    request: /^(?:can|could|would) (?:anyone|anybody|someone|somebody) (?:help me (?:to )?(?:learn|work on|improve|practi[cs]e)|teach me|work on my)\b/,
    goal: /\b(?:work on|teach me|practi[cs]e|learn|improve) (?:my |our )?(?:spoken |conversational |business |speaking )?english\b/,
    peer: /^(?:does (?:anyone|anybody|someone) want to|would (?:anyone|anybody|someone) like to) practi[cs]e (?:speaking )?english with me\b/,
  },
  es: {
    request: /\b(?:(?:alguien|quien) (?:me (?:puede |podria )?(?:ayudar|ensena|recomienda)|(?:puede|podria) (?:ayudarme|ensenarme|recomendarme))|me (?:pueden|podrian) (?:ayudar|recomendar))\b/,
    goal: /\b(?:(?:practicar|mejorar|aprender|hablar) (?:mi |el )?ingles|(?:profesora?|clases?|cursos?|tutora?) de ingles)\b/,
    peer: /^¿?(?:alguien|quien) (?:quiere|puede) (?:practicar ingles|conversar en ingles) conmigo\b/,
  },
  pt: {
    request: /\b(?:(?:alguem|quem) (?:pode |poderia )?(?:me (?:ajudar|ensinar|indicar|indica|recomenda)|ajudar-me)|(?:podem|poderiam) me (?:ajudar|indicar|recomendar))\b/,
    goal: /\b(?:(?:praticar|melhorar|treinar|aprender|falar) (?:o )?(?:meu )?ingles|(?:professora?|cursos?|aulas?) de ingles)\b/,
    peer: /^(?:alguem|quem) (?:quer|pode|topa) (?:treinar ingles|conversar em ingles) comigo\b/,
  },
  fr: {
    request: /\b(?:(?:qui|quelqu['’]un) (?:peut|pourrait) (?:m['’]aider|m['’]apprendre|me conseiller|me recommander)|(?:pourriez|pouvez)[ -]vous (?:m['’]aider|me conseiller|me recommander))\b/,
    goal: /\b(?:(?:parler|pratiquer|ameliorer|apprendre) (?:mon |l['’])?anglais|(?:prof(?:esseur)?|cours|formation) d['’]anglais)\b/,
    peer: /^(?:(?:qui|quelqu['’]un) (?:veut|voudrait) (?:pratiquer|parler) (?:l['’])?anglais avec moi|je cherche (?:un|une) partenaire pour (?:pratiquer|parler) (?:l['’])?anglais)\b/,
  },
  de: {
    request: /\b(?:(?:kann|konnte) (?:mir jemand|jemand mir)|wer (?:kann|konnte) mir|(?:konnt|konntet) ihr mir)\b/,
    goal: /\b(?:englisch(?:kurse?|unterricht|lehrer(?:in)?|trainer(?:in)?|nachhilfe)|englisch (?:sprechen )?(?:zu )?(?:uben|lernen|verbessern))\b/,
    peer: /^(?:(?:kann|mochte|will) jemand|wer (?:kann|mochte|will)) mit mir (?:auf )?englisch (?:sprechen|uben|reden)\b/,
  },
  ar: {
    request: /(?:حد|احد|شخص|مين|من) (?:ممكن |يقدر |يستطيع )?(?:يساعدني|يعلمني|يرشح لي|ينصحني)|^هل (?:يعرف|يرشح) احد (?:لي )?(?=(?:مدرسة?|معلم|استاذ|مدرب) )/,
    goal: /(?:تحسين|اتعلم|اتدرب على|ممارسة|مدرسة?|معلم|استاذ|مدرب|دروس|كورس) (?:اللغة |لغة )?(?:ال)?انجليز/,
    peer: /^(?:عندكم |في |فيه )?(?:حد|احد) (?:يتدرب|يتمرن) (?:معايا|معي) على المحادثة (?:بال)?انجليز/,
  },
  hi: {
    request: /(?:कोई|कौन) (?:मुझे|मेरी|मेरे लिए)|(?:मेरी|मुझे) (?:कोई|कौन)/,
    goal: /(?:अंग्रेजी|इंग्लिश) (?:बोलना|बोलने|सीखने|सुधारने|सिखा|की क्लास|के टीचर)/,
    peer: /^(?:क्या )?कोई मेरे साथ (?:अंग्रेजी|इंग्लिश) (?:बोलने की प्रैक्टिस|बोलने का अभ्यास|में बातचीत) (?:करेगा|करेगी|करना चाह|करने के लिए तैयार)/,
  },
  zh: {
    request: /(?:有谁|谁|有没有人|有人)(?:愿意|可以|能)(?:帮我|教我|给我推荐)/,
    goal: /(?:英语|英文)(?:口语|发音|听力|老师|课程|家教)|(?:练习|学|提高|说)(?:英语|英文)/,
    peer: /^(?:有谁|谁|有没有人|有人)(?:愿意|可以|能)(?:陪我|和我一起)练习?(?:英语|英文)(?:口语|对话)?/,
  },
  ja: {
    request: /教えて(?:くれませんか|もらえませんか)|紹介して(?:くれませんか|もらえませんか)|おすすめ.{0,10}ありますか/,
    goal: /(?:英語|英会話)(?:の|を)?(?:教室|レッスン|講座|スクール|先生|研修|家庭教師)/,
    peer: /^(?:誰か)?(?:私と)?一緒に(?:英語|英会話)(?:を|の)(?:練習しませんか|練習してくれる|話してくれる人を探しています)/,
  },
};

function practiceRequest(text: string, lang: string) {
  const rule = practice[lang];
  if (lang === "ar" && /مثال|ترجمة|توظيف|طلابنا|مدرستنا|مدرسة خاصة|نعلن عن وظيفة|للعمل معنا/.test(text)) return;
  // Ignore teaching pitches, role-labelled exchanges and quoted examples.
  if (!rule || /\b(?:ad|offering|seeking|example|translation|ejemplo|exemplo|exemple|beispiel)\s*:/u.test(text) ||
    /\b(?:i teach|i charge|my students|my classes|my rates|my lessons|native english speaker|je suis prof|ich biete|mein kurs)\b|有料の|生徒募集中|免费试听|我是老师|انا مدرس|سعر الحصة/.test(text)) return;
  for (const part of text.split(/(?<=[.!?。！？؟۔।\n])/u)) {
    const clause = part.trim();
    if (clause.length > 120 || /["“”«»「」:;]|^['’‘]/.test(clause)) continue;
    const peer = rule.peer?.exec(clause);
    if (peer) return { matched: peer[0], lesson: false };
    if (!/[?？؟]$/u.test(clause)) continue;
    const request = rule.request.exec(clause);
    const goal = rule.goal.exec(clause);
    if (request && goal && Math.abs(request.index - goal.index) < 60)
      return { matched: request[0], lesson: true };
  }
}

// "Where can I learn English online?" asks others. Question and English goal must share a sentence. Titles and FAQ answers stay out.
const englishGoal = /\b(?:english|ielts|toefl|toeic|pte|oet|celpip|duolingo english test)\b/;
const learningObject = /\b(?:learn\w*|improv\w*|practi[cs]\w*|speak\w*|talk\w*|prepar\w* for|preparation|study\w*|fluen\w*|pronunciation|grammar|tutors?|teachers?|coach\w*|class(?:es)?|courses?|lessons?|tuition|institutes?|academ\w+|cent(?:re|er)s?|apps?|books?|help (?:\w+ ){0,2}(?:with|in|for) (?:\w+ ){0,2}(?:english|ielts|toefl|toeic|pte|oet))\b/;
const learnerAsk = /(?:^|[\s,])(?:(?:where|how) (?:can|could|do|should) (?:i|we|my \w+)|which (?:one )?(?:is|would be) (?:better|best) for\b|which (?:(?:is|are) the best )?(?:\w+ ){0,2}(?:apps?|books?|courses?|websites?|institutes?|academy|tutors?|teachers?|class(?:es)?|coaching|cent(?:re|er)s?|platforms?)|best (?:\w+ ){0,3}(?:coaching|institutes?|academy|cent(?:re|er)s?|class(?:es)?|courses?|platforms?|tutors?|teachers?)\b|suggest me (?:the |a |an |some |any )?(?:best |good )?(?:\w+ ){0,2}(?:platforms?|coaching|institutes?|courses?|books?|apps?|websites?|tutors?|teachers?|class(?:es)?|resources|materials?)\b|what(?:['’]s| is) the best (?:way|app|book|course|place|site|website|institute)|(?:does |do )?any(?:one|body)(?: here)? (?:know|recommend|suggest|tried)|(?:can|could) (?:any(?:one|body)|someone|somebody|you) (?:please |pls |kindly )?(?:recommend|suggest|help(?: me| my \w+)?)\b|any (?:good |recommendations? |suggestions? )?(?:\w+ )?(?:tutors?|teachers?|class(?:es)?|courses?|coaching|institutes?|academ\w+|cent(?:re|er)s?)|any (?:recommendations|suggestions)|(?:class(?:es)?|courses?|tutors?|coaching|teachers?) near me)/;
const notLearnerQuestion = /\b(?:you|your|our|we offer|teaching|jobs?|hiring|students|pupils|lesson plans?|worksheets?|curriculum|translat\w*|results?|certificates?|my (?:\w+ )?(?:class(?:es)?|lessons?|course|tutor|teacher)|not (?:\w+ ){0,2}(?:english|ielts))\b|[|#»]|\benglish[- ]speaking (?!(?:partner|practice|class(?:es)?|courses?|tutors?|teachers?|skills?|club)\b)/;
const answer = /\b(?:you (?:can|could|should|will|may|need|might)|our|we (?:offer|provide|teach))\b/;
// "English tutor required for my 10 year old." names the learner.
const forLearner = /(?:^|[.!?\n]\s*)(?:an? )?(?:[a-z]+ (?:and|&) )?(?:(?:good|private|home|online|experienced|qualified|female|male|native) )*(?:spoken |business )?(?:english|ielts|toefl|toeic|pte|oet)(?: language| speaking)? (?:tutor|teacher|coach|trainer|tuition|classes|coaching)s? (?:needed|required)\b(?=[^.!?\n]{0,40}\bfor (?:me|myself|my|our (?:son|daughter|kids?|child|children)))/;
// "I'm practising my English, please correct my mistakes." asks for help.
const correction = /\b(?:correct|check|fix) my (?:\w+ )?(?:english|grammar|mistakes)\b|\bfeedback on my (?:\w+ )?english\b/;
function learnerQuestion(text: string, lang: string, byPerson = false) {
  if (lang !== "en" || /\b\d+ (?:best|top|free|ways|tips|easy|simple)\b|\btop \d+\b|\bno (?:paid )?(?:tutors?|teachers?|lessons?)\b|\bpeer only\b|\blanguage exchange\b/.test(text)) return;
  const sentences = text.split(/(?<=[.!?\n])/);
  const goal = (s = "", asker = "") => englishGoal.test(s) && learningObject.test(s) && !notLearnerQuestion.test(s.replace(asker, " "));
  for (const [i, sentence] of sentences.entries()) {
    const question = learnerAsk.exec(sentence);
    // Impersonal "which"/"what is the best" forms are typical page titles; require the writer.
    // A person's own post may ask "which" or "best" plainly. "What is the best way" stays a listicle phrase there too.
    const personal = (byPerson && !/^[\s,]*what/.test(question?.[0] ?? "")) || !/^[\s,]*(?:which|what|best)/.test(question?.[0] ?? "") ||
      /\b(?:i|me|my|i['’]m)\b/.test(sentence + " " + (sentences[i - 1] ?? ""));
    // "Best IELTS coaching in Pune!" opens adverts. A learner asks it as a question.
    const asking = !/^[\s,]*best/.test(question?.[0] ?? "") || /\?/.test(sentence);
    if (question && personal && asking && sentence.length < 220 && !answer.test(sentences[i + 1] ?? "") &&
        (goal(sentence, question[0]) || (goal(sentences[i - 1]) && (learningObject.test(sentence) || /\bhelp(?: me| us)?\s*\?/.test(sentence)))))
      return { matched: question[0].trim(), lesson: true };
    const other = forLearner.exec(sentence) ?? (englishGoal.test(text) ? correction.exec(sentence) : null);
    if (other) return { matched: other[0].trim(), lesson: true };
  }
}

// A reply request can make a learning goal active. It never grants channel permission.
const invitesReply = /(?:^|[.!?,;،؛؟。\n])\s*(?:please |por favor |you can )?(?:(?:contact|email|message|dm) me\b(?! (?:for|if|about|to)\b)|send me a (?:message|dm)\b|(?:escribeme|contactame|me chama|me chame|entre em contato comigo|scrivetemi|contattatemi)\b|(?:تواصل(?:وا)? معي|راسلني|راسلوني|كلمني)(?:\s|$))/;
const selling = /\b(?:(?:contact|message|email|dm) me (?:to (?:book|join|register|enroll?|start learning)|for (?:my |our |more )?(?:classes|lessons|rates|pricing|details|offers|registration)|now)|(?:book|reserve) (?:your|a) (?:session|spot|class)|(?:give|teach|offer) (?:spoken |business )?english (?:classes|lessons)|(?:teacher|tutor)s? for our (?:school|academy|institute|centre|center))\b/;

// A reciprocal exchange listing is distinct from asking for help with English practice.
const exchangeListing = (text: string) =>
  (/\boffering\s*:|\boffering (?:native )?english\b|\b(?:language exchange|exchange partner|in exchange for|in return i (?:can|will) teach)\b/.test(text) ||
    (/\boffering\b/.test(text) && /\bseeking\b/.test(text))) &&
  !/\b(?:i need|i want|i(?:['’]m| am) looking for|please recommend) (?:an? )?(?:private |online )?(?:english (?:language )?(?:tutor|teacher|coach|lessons?)|help (?:to |with )?(?:practi[cs]e|improve|learn) (?:my )?english)\b/.test(text);

// Extra word order and informal phrasing may need review. A model pick by itself
// cannot supply a missing request, a learning goal, or a language.
const reviewedGoals: Record<string, RegExp | undefined> = {
  en: /\b(?:english (?:language |conversation |speaking )?(?:teachers?|tutors?|lessons?|coaching|classes|courses?)|(?:learn|practi[cs]e|improve) (?:my |our )?(?:spoken )?english)\b/,
  it: /\b(?:lezioni|ripetizioni|corso|insegnante|tutor) (?:anche |private |online |individuali ){0,3}(?:di |d['’])inglese\b/,
  es: /\b(?:profesora?|tutora?|clases?|cursos?) (?:particulares? |online |privadas? ){0,2}de ingles\b/,
  pt: /\b(?:professora?|tutora?|aulas?|cursos?) (?:particulares? |online |privadas? ){0,2}de ingles\b/,
  fr: /\b(?:professeur|prof|cours|lecons?) (?:particuliers? |en ligne |privees? ){0,2}d['’]anglais\b/,
};
function reviewedRequest(text: string, lang: string) {
  const goal = reviewedGoals[lang];
  if (!goal) return;
  for (const sentence of text.split(/[.!?。！？؟۔।;\n]/u)) {
    const requested = lang === "en"
      ? /\b(?:i(?:['’]m| am) (?:searching|looking) for|i(?:['’]d| would) (?:love|like)|i (?:need|want)|can (?:someone|anyone) (?:please )?(?:suggest|recommend|teach me|help me))\b/.exec(sentence)
      : intent.exec(sentence) ?? localRules[lang]?.request.exec(sentence);
    if (requested && goal.test(sentence.slice(requested.index, requested.index + 105))) return requested[0];
  }
}

// Respect explicit refusals even when the same text also contains a solicitation.
export function refusesContact(value: string) {
  const text = strip(value.toLowerCase()).replace(/\s+/g," ");
  return /\b(?:(?:do not|don['’]?t|never) (?:contact|message|email|call|text|dm) (?:me|us)|no (?:dms?|private messages?|calls?|emails?)|no me (?:contacten|escriban|llamen|contactes|escribas)|nao (?:me )?(?:contate|contacte|mande|ligue|envie)|non (?:contattatemi|scrivetemi|contattarmi|scrivermi)|ne me contactez pas|nicht kontaktieren)\b|لا (?:تتواصلوا معي|تراسلني|تراسلوني|تتصل بي)/u.test(text);
}

// Tutor marketplaces list sellers, not learners.
const sellerHost = /(^|\.)(?:superprof\.[a-z.]+|preply\.com|italki\.com|amazingtalker\.com|cambly\.com|verbling\.com|wyzant\.com|apprentus\.[a-z.]+|lingoda\.com|tutorhunt\.com|engoo\.[a-z.]+|profi\.ru|profi-bel\.by|buki\.com\.ua|repetit\.ru|ya-repetitor\.ru)$/i;
export function sellerPage(url?: string) {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.replace(/\.$/, "");
    return sellerHost.test(host) || /(^|\.)(?:play\.google\.com|apps\.apple\.com|apps\.microsoft\.com|appgallery\.huawei\.com|cafebazaar\.ir|myket\.ir|apkpure\.(?:net|com)|uptodown\.com|apkcombo\.com|app\.mi\.com|sj\.qq\.com|apps\.samsung\.com)$/i.test(host);
  } catch { return false; }
}

// English text must name the child as the learner, so "while my kids are at school" stays an adult request.
const kid = String.raw`(?:sons?|daughters?|child(?:ren)?|kids?|toddlers?|little (?:ones?|girls?|boys?)|nieces?|nephews?|grand(?:sons?|daughters?|child(?:ren)?|kids?)|twins|teens?|teenagers?)`;
const young = String.raw`(?:[1-9]|1[0-7])[- ]?(?:(?:years?|yrs?)[- ]?olds?|y\/?o)`;
const childEnglish = new RegExp(String.raw`\b(?:for|teach|tutor|help|coach) (?:my|our|a|an) (?:[\w-]+ ){0,3}?(?:${kid}|${young})\b|\b(?:my|our) (?:[\w-]+ ){0,3}?(?:${kid}|${young})(?:['’]s)? (?:needs?|wants?|requires?|is (?:looking|struggling|weak|preparing|starting|in)|struggles|has (?:trouble|difficulty)|would like|must)\b|\b${young}\b|\baged (?:[1-9]|1[0-7])\b|\b(?:kids|children|toddlers|teens|teenagers|young learners|preschoolers)(?:['’]s?)? (?:english |spoken english |phonics )?(?:class|lesson|tutor|tuition|course|teacher|program)|\b(?:class(?:es)?|lessons?|tutors?|tuition|courses?|teachers?|programs?|programmes?|english) for (?:kids|children|toddlers|teens|teenagers|young learners|preschoolers)\b|\b(?:in|for) (?:grade|class|std|standard|year) ?(?:[1-9]|1[0-2])\b|\b(?:[1-9]|1[0-2])(?:st|nd|rd|th) (?:grade|grader|class|std|standard)\b|\b(?:primary|elementary|middle|high|secondary|junior) school(?:er)? (?:student|pupil|kid|child|boy|girl|son|daughter)s?\b|\bi(?:['’]m| am) an? (?:\w+ )?(?:teen(?:ager)?|(?:high|middle|secondary|primary) school (?:student|pupil|girl|boy))\b|\b(?:kindergarten|preschool|nursery)\b`);
// Other languages: a possessive or "for" with a child noun. Text is lower-cased with accents removed.
const childOther = new RegExp([
  String.raw`\b(?:mi|mis|nuestr[oa]s?|para) (?:[a-z]+ ){0,2}?(?:hij[oa]s?|nin[oa]s?|nene|nena|peques?|sobrin[oa]s?|niet[oa]s?|adolescentes?)\b`,
  String.raw`\b(?:meu|minha|meus|minhas|noss[oa]s?|para|pra) (?:[a-z]+ ){0,2}?(?:filh[oa]s?|criancas?|sobrinh[oa]s?|net[oa]s?|adolescentes?)\b`,
  String.raw`\b(?:mon|ma|mes|notre|nos|pour) (?:[a-z]+ ){0,2}?(?:fils|filles?|enfants?|neveux?|nieces?|petite?s?-(?:fils|filles?|enfants?)|ados?|adolescente?s?)\b`,
  String.raw`\b(?:mein|meine[nmr]?|unser|unsere[nmr]?|fur) (?:[a-z]+ ){0,2}?(?:sohn|sohne|tochter|tochtern|kind|kinder|kindern|enkel\w*|nichte|neffen?)\b|\b(?:[1-9]|1[0-7])[- ]?jahrig\w*|\b(?:schuler(?:in)?|grundschul\w*|gymnasiast\w*)\b`,
  String.raw`\b(?:mio|mia|miei|mie|nostr[oaie]|per) (?:[a-z]+ ){0,2}?(?:figli[oa]?|figlie|bambin[oaie]|nipot[ei]|adolescenti)\b`,
  String.raw`\b(?:mijn|onze|ons|voor) (?:[a-z]+ ){0,2}?(?:zoon(?:tje)?|dochter(?:tje)?|kind(?:eren)?|neefje|nichtje)\b`,
  String.raw`\b(?:syn|syna|synowi|synka|corka|corki|corce|coreczk\w*|dziecko|dziecka|dzieci|wnuk|wnuka|wnuczk\w*|synovi|dceru|dcera|dcery|dceri|dcerku|deti|ditete|vnuka|vnucku|sina|kceri?|kcerk[ui]|dijete|djete|djecu|djeci|dete|decu|hcer\w*|otroka?|otroke|sunui|sunaus|dukrai|dukters|vaikui|vaikams|meitai|bernam|berniem)\b`,
  String.raw`\b(?:(?:kis)?fiam|(?:kis)?lanyom|gyerek(?:em|eim)|unokam|gimnazista|kozepiskolas|altalanos iskolas)\w*`,
  String.raw`\b(?:fiul|fiica|copilul|copiii|copilului|baiatul|fetita|nepotul|nepoata) (?:meu|mea|mei|nostru|nostri)\b|\bpentru copii\b|\b(?:meu|meva|meus|meves|per al|per a la) (?:fill|filla|fills|filles)\b`,
  String.raw`\b(?:min|mit|mine|mitt|vores|var|vart|vara|for|til) (?:\S+ ){0,2}?(?:son|søn|sønn|datter|dotter|barn|børn|barnebarn|barnbarn)\b|\b(?:[1-9]|1[0-7])-?ar(?:ig|ing)\w*|\b(?:poika|poikani|tytar\w*|tytto\w*|lapse(?:ni|lleni|lle)|lapsi|lapset|lasten|lapsille)\b`,
  String.raw`\b(?:oglum|kizim|cocug|cocuk|yegenim|torunum)\w*|\b(?:con (?:toi|minh|trai|gai)|cho con|cho be|tre em)\b|\b(?:anak (?:saya|aku|kami|sy)|anakku|untuk anak|buat anak|putr[ai] (?:saya|kami))\b`,
  String.raw`(?:γιο|γιος|κορη|κορης|παιδι\S*|ανιψ\S*|εγγον\S*) μου|για (?:τον |την |τα |το )?(?:γιο|κορη|παιδια|παιδι)`,
  "сина|дъщеря|детето|децата|сын|сыну|сыночк|дочь|дочер|дочк|ребенк|ребенок|детей|детям|школьник|школьниц|подростк|внук|внучк|синові|доньк|доньці|дитин|дітей|дітям|школяр|онук",
  "ابني|ابنتي|بنتي|ولدي|اولادي|طفلي|اطفال|ابنائي|بناتي|لابني|لابنتي|لبنتي|لولدي|لاولادي|لطفلي|لابنائي|لبناتي|ابنى|بیٹے|بیٹی|بیٹا|بچے|بچوں|بچی|بچہ|پسرم|دخترم|فرزندم|بچه‌ام|برای بچه|کودک",
  "बेटे|बेटी|बेटा|बच्चे|बच्चों|बच्चा|बच्ची|ছেলে|বাচ্চা|সন্তান|\u09ae\u09c7\u09af\u09bc\u09c7|\u09ae\u09c7\u09df\u09c7|மகன்|மகள்|குழந்தை|కొడుకు|కూతురు|పిల్లల",
  "孩子|儿子|女儿|兒子|女兒|小孩|宝宝|寶寶|小学|小學|初中|高中生|幼儿|幼兒|中学生|中學生|子供|子ども|こども|息子|娘|高校生|幼児|キッズ|아들|딸(?!기)|자녀|초등|중학생|고등학생|유치원|우리 아이|ลูก(?:ชาย|สาว|ของ)|ให้ลูก|เด็ก",
].join("|"));
const romanChild = /\b(?:bet[ae]|beti|bachay|bache|bachon|bachchon|bacche|bachi|bachiyon)\b/;
// A parent may be looking for a tutor for an adult child.
const adultChild = new RegExp(String.raw`\b(?:1[89]|[2-9]\d)[- ]?(?:years?|yrs?)[- ]?old (?:son|daughter|child|kid|nephew|niece)s?\b|\badult (?:sons?|daughters?|child(?:ren)?|kids)\b|\b(?:son|daughter|child|kid|nephew|niece)s?(?: is| who is|,)? (?:aged )?(?:1[89]|[2-9]\d)\b`);
const youngAge = new RegExp(String.raw`\b${young}\b`);
// A child can ask for themselves. Never infer an adult contact from an age alone.
export function selfIdentifiedMinor(text: string) {
  const t = strip(text).replace(/[٠-٩۰-۹०-९]/gu, d => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९".indexOf(d) % 10));
  if (/(?:^|\bi\s+)[([]?\s*(?:1[0-7][mf]|[mf]1[0-7])\b|\b(?:i(?:['’]m| am)|im) (?:still )?(?:in (?:high|middle|secondary|primary) school|under (?:18|eighteen)|an? minor)\b/.test(t)) return true;
  return /\b(?:i(?:['’]m| am)|im|my age is|i am aged|as a|i['’]m a|i am a) (?:only |just )?(?:(?:[1-9]|1[0-7])(?:\b(?! (?:months? (?:into|away)|years? (?:into|ago)))|[mf]\b)|(?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|teen(?:ager)?|minor)\b|(?:high|middle|secondary|primary) school (?:student|pupil|girl|boy)\b)|\bi(?:['’]m| am) in (?:grade|year|class) (?:[1-9]|1[0-2])\b/.test(t) ||
    /\b(?:tengo|tenho|j['’]ai|ho|ich bin|mam) (?:[1-9]|1[0-7]) (?:anos|ans|anni|jahre|lat)\b|(?:عمري|عندي|میری عمر|मेरी उम्र) (?:[1-9]|1[0-7])\b|我(?:今年|才)?(?:[1-9]|1[0-7])[岁歲]|(?:^|\s)(?:[1-9]|1[0-7])歳です/u.test(t);
}
// Older evidence can predate the Child lessons label.
export function mentionsChildLearner(text: string) {
  const t = strip(text);
  return childLearner(t, !!romanLanguage(t));
}
export function isGuardianRequest(text: string) {
  if (selfIdentifiedMinor(text)) return false;
  const t = strip(text);
  if (!childLearner(t, !!romanLanguage(t)) ||
      /\b(?:contact|text|email|call|dm|whatsapp|message) (?:my |our )?(?:him|her|them|sons?|daughters?|children|child|kids?)\b|\b(?:his|her|their|(?:son|daughter|child|kid)['’]s) (?:phone|mobile|number|email|whatsapp|contact)\b/.test(t)) return false;
  return /\b(?:my|our) (?:(?:young|little|teenage|eldest|oldest|younger|older|only|twin) )?(?:sons?|daughters?|child(?:ren)?|kids?|twins|toddlers?|teen(?:ager)?s?)\b|\b(?:my|our) (?:[1-9]|1[0-7])[- ]?(?:(?:years?|yrs?)[- ]?old|y\/?o)\b/.test(t) ||
    /\b(?:mi|mis|nuestr[oa]s?) hij[oa]s?\b|\b(?:meu|minha|meus|minhas) filh[oa]s?\b|\b(?:mon|ma|mes|notre|nos) (?:fils|filles?|enfants?)\b|\b(?:mein|meine[nmr]?|unser|unsere[nmr]?) (?:sohn|sohne|tochter|tochtern|kind|kinder|kindern)\b|\b(?:mio|mia|miei|mie) figli[oaie]?\b|\b(?:min|mit|vores) (?:\S+ ){0,2}?(?:søn|datter|barn|børn)\b|\b(?:kis)?(?:fiam|lanyom|gyerekem)\w*/.test(t) ||
    /ابني|ابنتي|بنتي|ولدي|اولادي|طفلي|ابنائي|بناتي|(?:میرے|میری|میرا|اپن[ےی]) (?:بیٹ|بچ)|(?:मेरे|मेरी|मेरा|अपन[ेी]) (?:बेट|बच्च)|我(?:的|想给|想为|要给)?(?:孩子|女儿|儿子|女兒|兒子)/u.test(t);
}
function childLearner(text: string, roman: boolean) {
  return (selfIdentifiedMinor(text) || childEnglish.test(text) || childOther.test(text) || roman && romanChild.test(text)) &&
    !(adultChild.test(text) && !youngAge.test(text));
}
// "Mi hijo necesita clases de inglés" asks for the child in the third person, which the writer's request words miss.
const thirdPersonNeed = /\b(?:needs?|wants?|requires?|necesita|necesitan|quiere|precisa|precisam|quer|a besoin|ont besoin|veut|braucht|brauchen|ha bisogno|hanno bisogno|vuole|potrzebuje|heeft|behover|trenger|har brug for|tarvitsee|potrebuje|treba|trebuie|ihtiyaci|istiyor|butuh|perlu|ingin|muon)\b|يحتاج|تحتاج|يريد|تريد|بحاجة|ضرورت|چاہیے|چاہتا|چاہتی|चाहिए|जरूरत|चाहता|चाहती|দরকার|需要|想学|要学|必要|필요|нужен|нужна|нужно|нуждается|хочет|потрібен|потрібна|потрібно|хоче|χρειαζεται|θελει/;
const englishWords = [...new Set(library.map(row => strip(row[3])))].concat("انگلش", "इंग्लिश", "英文", "英会話");
function childRequest(text: string) {
  for (const sentence of text.split(/[.!?。！？؟۔।\n]/u)) {
    const need = thirdPersonNeed.exec(sentence);
    if (need && (childEnglish.test(sentence) || childOther.test(sentence)) &&
        (/\b(?:learn|improve|practi[cs]e|help with|study) (?:spoken |his |her |their )?english\b|\b(?:spoken |business )?english (?:language |speaking )?(?:tutor|teacher|coach|training|lesson|class|course|help|tuition)|\b(?:tutor|teacher|lesson|class|course)s? (?:in|for) english\b/.test(sentence) ||
          ask.test(sentence) && englishWords.some(word => word !== "english" && sentence.includes(word))))
      return { matched: need[0], lesson: true };
  }
}

// English-learning venues. ELL and WordReference askers are learners; the owner's groups also carry ads and quizzes.
const venues = ["fbgroups", "apifyfg", "stackexchange", "wordreference", "apifyrd"];
// The owner's Facebook groups, read with cookies or through Apify, carry ads and quizzes between questions.
const groupVenues = ["fbgroups", "apifyfg"];
const venueAsk = /[?？؟¿]|\b(?:help|please|pls|plz|kindly|suggest\w*|recommend\w*|advi[cs]e|guide|any(?:one|body)|some(?:one|body)|how|what|which|where|when|why|wanna|want|need(?:ed|s)?|looking for|wanted|difference|meaning|correct|grammatical|usage|keu|kew|karo|janaben|bolben|dorkar|chai|cai|chahiye|madad|batayen|bataiye|kya|kaise|kivabe|kibhabe|kemon)\b|কেউ|জানাবেন|পরামর্শ|কিভাবে|কীভাবে|কোন|দরকার|সাহায্য|হেল্প|کوئی|مدد|کیسے|کون|کیا|کہاں|कोई|मदद|कैसे|कौन|क्या|ساعد|ممكن|كيف|ازاي|ياريت/;
const venueTopic = /\benglish\b|ielts|toefl|tofel|\bpte\b|\boet\b|duolingo|cambridge|celpip|\bband\b|\bmocks?\b|british council|\bbc\b|\bidp\b|speaking|writing|listening|reading|grammar|vocabular|pronunc|\btenses?\b|sentence|meaning|spelling|\bwords?\b|partner|fluen|accent|essay|\bscores?\b|ইংরেজি|ইংলিশ|স্পিকিং|রাইটিং|লিসেনিং|রিডিং|গ্রামার|এক্সাম|انگریزی|انگلش|अंग्रेज|इंग्लिश|انجليز|توفل|ايلتس/;
// A quiz or prompt addresses the audience; a learner asks for something, speaks for themself or asks the members.
const learnerVoice = /\b(?:need(?:ed)?|wanted|looking for|seeking|wanna|please|pls|plz|kindly|suggest\w*|recommend\w*|help|advi[cs]e|guide me|i|i['’]m|im|i['’]ve|i['’]d|me|my|mine|myself|amr|amar|ami|amake|amk|amay|mujhe|mujhy|mera|meri|mere|any(?:one|body)|some(?:one|body)|guys|everyone|seniors?|experts?)\b|আমি|আমার|আমাকে|কেউ|অভিজ্ঞ|میں|میرا|میری|مجھے|मैं|मेरा|मेरी|मुझे|انا|عندي|اريد|احتاج/;
const venueQuiz = /\b(?:quiz\w*|(?:grammar|vocabulary|english|spelling|word) challenge|(?:choose|pick|select|circle) the (?:correct|right|best) (?:option|answer|word|verb|form|preposition|article|spelling)|fill in the blanks? (?:with|using)|find (?:the )?(?:errors?|mistakes?) in (?:the|this|these|each) (?:sentences?|following)|spot the|which (?:word|sentence|option|spelling) (?:is|demonstrates|shows)|correct (?:option|spelling)|test your|guess the|(?:share|write|drop|comment) your answers?|answer (?:in the comments|below)|let['’]?s (?:see|try|check)|can you (?:spot|find|guess|solve|make|identify|choose)|do you know the meaning|how many (?:words|animals)|what(?:['’]s| is) your (?:answer|favou?rite))\b|(?:^|\s)a[).] [\s\S]{1,120}?\sb[).]\s/;
const venuePromo = /\b(?:follow (?:us|me|for|our)|admissions? (?:are )?open|enrol+(?:ment)?s? (?:now|open|ongoing|is)|join (?:our|now|us|today|my (?:class|course|batch|session|channel|page))|(?:message|massage|inbox|dm|whatsapp|call|text) (?:me|us) (?:for|to (?:know|get|join|book|enrol+|register)|now)|(?:message|massage|inbox|whatsapp|call|text|contact) us|share,? like|limited seats|daily english lessons|batch(?:es)? (?:start|open)\w*|crash course|free (?:live |demo |trial )?(?:class(?:es)?|sessions?|masterclass|webinar|demo|consultation|seminar)|masterclass|webinar|register (?:now|today|here)|registration (?:open|ongoing|is open)|comment ["“]?[a-z]+["”]? (?:to|for|and|below)|link in (?:the )?(?:comments?|bio)|joining link|watch (?:the |full |this |my |our )?video|my (?:students|batch|channel|page|academy|institute)|our (?:students|classes|courses?|academy|institute|page|channel|centre|center|batch)|students? (?:wanted|ke liye)|ready to take your|boost your|(?:i|we) (?:offer|teach|provide)|helped me (?:pass|score|get|achieve|reach)|testimonials?|seats? (?:left|available)|book (?:your|now)|contact now)\b|ভর্তি চলছে|ইনবক্স করুন|ইনবক্সে|নতুন ব্যাচ|ব্যাচে|সীমিত সিট|ভিডিওটি|পুরো ভিডিও|শিক্ষার্থীদের|داخلے جاری|داخلہ جاری|ایڈمیشن|ہماری اکیڈمی|ہمارے ادارے|رابطہ کریں|हमारे बैच|हमारी क्लास|जुड़िए|दाखिला शुरू|एडमिशन|احجز|سجل الان|انضم الينا|للتسجيل/;
const venueTeacher = /\b(?:my (?:students|pupils)|i(?:['’]m| am) an? (?:english |esl |efl )?(?:teacher|tutor)|as an? (?:english |esl |efl )?(?:teacher|tutor)|lesson plans?|worksheets?|curriculum|i teach)\b/;
// Q&A posts can omit the word English, but still need a language question.
const languageQuestion = /\b(?:grammar|grammatical\w*|idiom\w*|phrase|linguistic\w*|expression|usage|mean(?:s|ing)?|words?|say|saying|punctuation|verbs?|clauses?|passage|dialogue|idiomatic|sounds? (?:right|natural|wrong)|(?:is|are|seem|seems|considered|grammatically|sounds?|this|it) (?:correct|acceptable)|correct (?:my |this |the )?(?:english|text|sentence|spelling|grammar|this)|spelling|tenses?|commas?|synonym\w*|pronouns?|prepositions?|determiners?|participle|conditional|adjective|definite article|infinitive|plural|singular|apostrophe|semicolon|hyphen|subject|auxiliary|adverb|syntax|passive voice|noun|etymology|past perfect|present perfect|conjugat\w*|vocabular\w*|pronounc\w*|pronunciation|sentences?|native speakers?)\b|(?:["“'‘][^"”’'\n]{1,75}["”’']|\b(?:difference between|use of)\b).{0,95}(?:\bor\b|\band\b|\bvs\b|[?？؟])|(?:how|why|can|should|would|when|where)\b.{0,60}(?:use|write|read|pronounce|say|understand) (?:the (?:words?|phrase|expression)|this (?:text|phrase|expression)|a |an |the )?["'‘“]/;
const venueIrrelevant = /\b(?:jobs?(?! interviews?)|(?:buy|sell)(?:ing)?|trading|certificate\w*|visa|immigration|test (?:dates?|cent(?:er|re)s?|fees?)|band descriptors?|score report|reschedul\w*|refund|(?:ielts|toefl|pte) (?:results?|scores?)(?: a| is| are| come| out)|admissions?|scholarships?|english (?:muffin|tea|breakfast|bulldog|football|keyboard|settings|menu)|(?:maths?|piano|swimming|guitar|music) (?:tutor|lessons?|classes|teachers?)|(?:french|german|spanish|italian|arabic|portuguese|japanese|mandarin|russian|chinese) (?:grammar|pronunciation|spelling|tutor|classes|lessons|words?|language|translation)|(?<!without (?:a |the |any |using |google |deepl )?)translat(?:e|or|ion)(?!(?: \S+){0,6} in my head)|(?:english|ielts) answers?|leaked|test takers?|proxy|fake|no exam|dm me for|become (?:a |an )?(?:english |esl )?(?:teacher|tutor))\b/;
const requestsTraining = /\b(?:(?:we(?:['’]re| are)? (?:an? )?(?:(?:small |study )?group of )?(?:\d+|two|three|four|five|six|several|a few) (?:friends|people|students|learners|colleagues)|(?:i['’]m|i am|im) (?:1?\d|thirteen|fourteen|fifteen|sixteen|seventeen)(?: years? old)?)\s*,? (?:and )?(?:need|want|(?:am |are )?looking for|seek(?:ing)?)|(?:our (?:company|organisation|organization|business|team|hr(?: team)?|department|office|staff|employees)|(?:we|i) (?:at|in|from) (?:our |the )?(?:company|office|hr|department)) (?:needs?|wants?|is looking for|requires?|is seeking|would like)|please recommend)\b[^.!?\n]{0,55}\b(?:english (?:language )?(?:classes|lessons|tuition|training|coaching|tutors?|teachers?|courses?)|(?:classes|lessons|training|coaching) (?:in|for) (?:business )?english)\b/;
const teamSubjects = /\b(?:teams?|company|companies|employees?|staff|corporat\w*|new hires?|equipo|empresa|equipe|funcionarios?|empleados?|colaboradores|salaries|personnel|mitarbeiter\w*|dipendenti|pracownik\w*)\b|موظفين|للموظفين|员工|企業|企业|직원|社員|сотрудник/u;
// Hashtag runs and styled Unicode headlines are page promotions, not member questions.
const venuePromotion = (source: string, t: string, original: string) => venues.includes(source) &&
  (selling.test(t) || venueTeacher.test(t) || venuePromo.test(t) || venueIrrelevant.test(t.replace(/\b(?:visa|admissions?) interviews?\b/g, "interview")) || /https?:\/\/|www\./i.test(original) || (original.match(/#\p{L}/gu)?.length ?? 0) > 1 || /[\u{1d400}-\u{1d7ff}]/u.test(original));
// A learner forum supplies the English context, never the author's intent.
const asksAboutLanguage = /\b(?:what (?:does|do|is|are|would) .{0,85}(?:mean|meaning|difference)|what['’]s (?:the )?(?:difference|meaning)|(?:is|does|would|can|should|could) (?:this|it|my |the |i |we |you ).{0,65}(?:correct|acceptable|natural|right|wrong|grammatical|sound|use|say|write|pronounce)|(?:how|why|when|where) (?:do|does|did|can|should|would|is|are|could) .{0,80}(?:use|say|pronounce|write|spell|understand|grammar|tense|verb|article|plural|perfect|conditional|pronoun|preposition)|which .{0,60}(?:should i|do i|would i|can i|is correct|sounds natural)|(?:correct|check|review|explain) (?:this|my|the|to me)|difference between)\b/;
const practiceGoal = /\b(?:speaking (?:partners?|practice|skills?)|practi[cs]e (?:partner|speaking|writing|listening|reading)|study (?:partner|group)|writing task [12]|(?:speaking|writing|essay|pronunciation) feedback|improve (?:my |our )?(?:writing|listening|speaking|reading|grammar|pronunciation|fluency|accent|vocabulary)|prepare for (?:the )?(?:ielts|toefl|pte|oet)|tutor|english lessons?|english classes|english grammar)\b/;
function venueLearner(source: string, t: string, original: string) {
  if (!venues.includes(source) || !venueAsk.test(t) || venuePromotion(source, t, original)) return false;
  if (venueQuiz.test(t) && (groupVenues.includes(source) || !/\bwhich (?:word|sentence|spelling) is correct\b/.test(t))) return false;
  if (languageQuestion.test(t) && asksAboutLanguage.test(t)) return true;
  // A learner describing a specific problem can ask for strategies in a follow-up question.
  if (/\bi translate .{0,60}in my head\b/.test(t) && /\b(?:any tips|how (?:do|can) i)\b/.test(t)) return true;
  return learnerVoice.test(t) && venueTopic.test(t) && practiceGoal.test(t) &&
    /\b(?:need|want|wanna|looking for|any (?:tips|advice|suggestions)|can anyone|can someone|could someone|please|suggest|recommend|help me|how (?:do|can|should) i)\b/.test(t);
}

// Notices name English as the training subject. A submission language or another subject taught in English is not.
const tenderEnglish = new RegExp([
  String.raw`\benglish (?:language )?(?:training|courses?|classes|lessons|tuition|teaching|instruction|learning|programmes?|programs?)\b|\benglish for (?:specific|academic|business|professional) purposes\b`,
  String.raw`\b(?:training|courses?|classes|lessons|tuition|teaching|instruction) (?:in|of|for) (?:the )?english language\b|\blanguage (?:training|courses?|classes|lessons|tuition|teaching|instruction|learning) (?:including |in |for |covering |of |subjects?[:, ]+)(?:[a-z]+(?:,| and) ){0,4}english\b(?! (?:speakers?|teachers?|tutors?|translat\w*))|\benglish as a (?:foreign|second|additional) language\b|\b(?:esol|efl|tefl)\b`,
  String.raw`\b(?:cursos?|clases|formacion|ensenanza|capacitacion|aprendizaje|formacao|aulas|ensino|treinamento|capacitacao|cours|formations?|enseignement|apprentissage|corsi|corso|lezioni|formazione|insegnamento|cursuri|curs|formare|formacio)(?: linguistique| linguistica| intensiv[aeo]s?| de idiomas| de lenguas| de langues?| di lingua| di lingue)? (?:de |del |d['’]|de l['’]|en |em |da |di |della |in |per |a l['’])?(?:(?:idioma|lengua|lingua|langue|limba|llengua) )?(?:ingles[ae]?|anglais[e]?|inglese|englez\w*|angles[ae]?)\b`,
  String.raw`\benglisch\w*(?:kurs|unterricht|training|schulung|lehrgang)\w*|\bsprach\w* (?:englisch|english)\b|\benglische\w* sprach\w*`,
  String.raw`\b(?:kurs\w*|szkoleni\w*|lekcj\w*|zajec\w*|nauk\w*|lektorat\w*|nauczani\w*|vyuk\w*|vyucb\w*|skoleni\w*|tecaj\w*|ucenj\w*|nastav\w*|poduk\w*|tanfolyam\w*|kepzes\w*|oktatas\w*) (?:z |w zakresie |iz )?(?:jezyka |jazyka |jezika |jazyk\w* )?(?:angielski\w*|anglick\w*|anglictin\w*|englesk\w*|anglesk\w*|anglescin\w*|angol\w*)\b|\bangol ?(?:nyelv\w* ?)?(?:tanfolyam|kepzes|oktatas|ora)\w*`,
  String.raw`\b(?:cursus\w*|lessen|training\w*|opleiding\w*|onderwijs|taaltraining\w*|taalcursus\w*) (?:in het |voor )?engels\b|\bengelse taal\w*|\bengelse? (?:les(?:sen)?|cursus\w*)\b|\bengelsk\w*(?:undervisning|kurs|utbildning|traning|uddannelse|opplaering)\w*|\b(?:kurs\w*|undervisning|utbildning|uddannelse|opplaering) i engelsk\w*`,
  String.raw`\benglannin (?:kielen )?(?:kurssi|koulutu|opetu|kielikoulutu)\w*|\banglu (?:kalbos|valodas) (?:kurs|mokym|pamok|apmacib|nodarb)\w*|\binglise keele (?:kursus|koolitus|ope)\w*`,
  String.raw`(?:μαθηματ|εκπαιδευσ|καταρτισ|διδασκαλ|σεμιναρ)\S* (?:της )?(?:αγγλικης γλωσσας|αγγλικων)|(?:курс|обучени)\S* по английски`,
].join("|"));
// Calls for bids must concern English instruction, not award notices or submission language.
const tenderAside = /\b(?:submi\w*|languages? (?:of|in which)|tender(?:ing)? language|excluding|except|other than|ausser|sauf|excepto|salvo|tranne|oprocz)\b/;
const closedTender = /\b(?:planned tender|award notice|contract award(?:ed|s)?|awarded to|contract conclusion|contracts? (?:ha(?:s|ve) been )?signed|cancel(?:led|ed|lation)|unsuccessful procedure|completed contract|expired tender|closed tender|prior information notice|adjudicacion|attribution du marche|avis d['’]attribution|bekanntmachung vergebener auftrage|awarded|recruitment|recruiting|job|vacanc(?:y|ies)|for teachers of english)\b/;
const tenderRequest = (t: string) => !closedTender.test(t) &&
  t.split(/[.;\n|]/).some(clause => !tenderAside.test(clause) && tenderEnglish.test(clause));
const publishedContent = /\b(?:quiz(?:zes)?|test your (?:english|grammar|knowledge)|choose the (?:right|correct|best) (?:answer|option)|answer in the comments|fill in the blanks?|(?:my|our|here are|sharing|i share|check out|top|\d+) (?:\d+ |best |free |simple )?(?:tips|tricks|ways|strategies) (?:on |for |to |that |i )|read (?:our|my|the) (?:guide|article|blog)|in this (?:article|video|lesson|tutorial)|tips (?:for|to) (?:you|improve your)|follow (?:me|us) for|subscribe to|join (?:our|my) (?:batch|classes?|academy|course|channel)|admissions? (?:are )?open|limited (?:spaces?|seats?|spots?)|registration (?:is )?open|contact us|book (?:your|a) (?:trial|demo)|become (?:an? )?(?:english|esl|ielts) (?:teacher|tutor))\b/;
const teachingJob = /\b(?:(?:teacher|tutor|instructor|lecturer)s? (?:required|needed) (?:at|to join|for (?:a|an|our|the)) (?!student|child|learner|beginner|family|group|[0-9])|(?:english|esl|ielts|toefl) (?:teaching|instructor|lecturer) (?:jobs?|openings?|positions?)|(?:school|academy|institute|centre|center) (?:is )?(?:looking for|seeking|needs) (?:an? )?(?:qualified |experienced )?(?:english|esl) (?:teacher|tutor)|to join (?:our|the) (?:faculty|teaching staff|school|academy)|(?:submit|send|attach) (?:your |a )?(?:application|resume|cv)|(?:looking for|seeking|need) (?:a |an )?(?:job|position|work) as)\b/;

const productListing = /\b(?:in[- ]app purchases?|contains ads|ratings? (?:and|&) reviews?|downloads? (?:on|for|the) (?:android|ios|app store|google play)|get it on google play|download (?:our|this) app|available (?:on|in) (?:the )?(?:app store|google play)|apk download|download apk)\b|应用内购买|应用内付费|提供内购|内购项目|应用信息|应用商店|应用下载|立即下载|安卓版下载|评分及评论|版本记录|软件介绍|免费下载|برنامه بازار|کافه بازار|دانلود و نصب|نصب برنامه|خرید درون.?برنامه.?ای|پرداخت درون.?برنامه.?ای|تعداد نصب|نظرات کاربران/;

// Search providers sometimes append a comment thread to the post. Retain the
// full evidence but only the post can establish this learner's request.
export function requestText(text: string) {
  return text.split(/(?:^|\s)#{1,4}[\t ]+(?:comments|replies)(?=\s|:|$)|(?:^|\n)[\t ]*(?:comments|replies):[\t ]*(?=\r?\n)/i, 1)[0];
}

// A search snippet can concatenate a tutor profile or another post's contact
// block with a genuine learner quote. The joined text cannot identify an author.
function mixedListing(original: string) {
  const contact = /\b(?:whats\s?app|phone|mobile|e-?mail|tel|contact)\b|[\w.+-]+@[\w-]+\.|\+?\d[\d\s().-]{6,}\d/i;
  if (!contact.test(original)) return false;
  if (/\b(?:participa por whats\s?app|gran oportunidad de|interested teachers.{0,8}apply|apply (?:fast|today) to teach)\b/i.test(original)) return true;
  // Tutor profile + contact block + a different person's request in a Ukrainian or Russian result.
  if (/репетитор.{0,65}(?:[aсабвc][12]|онлайн)[\s\S]{0,170}(?:телефон|telegram|e-?mail)[\s\S]{0,180}(?:шукаю|ищу|потрібен|нужен) (?:репетитор|викладач|преподавател)/iu.test(original)) return true;
  if (/\b(?:other posts|related posts|more posts from|similar posts|posts you may like|other listings|related searches|recommended posts|people also viewed|tutor profiles?|teacher profiles?)\b/i.test(original)) return true;
  const ask = /\b(?:i(?:['’]m| am|['’]d)?|we(?:['’]re| are)?) (?:need|want|looking for|seeking|would like|like to learn)\b/i.exec(original);
  if (!ask) return false;
  const prefix = original.slice(0, ask.index);
  return contact.test(prefix) &&
    /\b(?:(?:online|private|professional|certified|experienced|native) (?:spoken |business )?english (?:tutor|teacher|coach)|(?:english|ielts) (?:tutor|teacher|coach|classes|courses?|lessons?) .{0,25}\b[a-c][12]\b|teach(?:er|ing) profile|tuition services)\b/i.test(prefix);
}

// A workplace word alone does not turn "I need a work permit in English" into a lesson.
const englishLearning = /\b(?:english (?:language |communication |conversation |fluency |pronunciation |speaking |practice |writing )?(?:help|teachers?|tutors?|tutoring|courses?|classes|class|lessons?|training|tuition|coaching|coach|practice|speaking|learning|studies|partners?|instructors?|trainers?|workshops?|assessments?|diagnostic|pronunciation|fluency|skills?)|(?:learn\w*|study\w*|improv\w*|speak(?:ing)?|practi[cs]\w*|master\w*|present|communicate|lessons?|training|coaching|classes|help with|teacher|tutor) (?:in |for |with )?(?:my |our )?(?:business |spoken |conversation(?:al)? |professional |fluent |better |speaking )?english|(?:business|professional|corporate|workplace) english|english (?:at|for|to) (?:a |my |the |our )?(?:job|work|business|meetings?|presentations?|interviews?|clients?|school|career|travel|communicate)|(?:speaking|practice|conversation) partner|(?:accent|pronunciation|grammar|conversation) (?:practice|training|help|classes|lessons?|coaching|coach))\b/;

function learningRequest(x: Pick<Item, "text" | "url">, source: string, reviewed: boolean) {
  x = { ...x, text: requestText(x.text) };
  // "office@..." or "english" inside a link is not evidence. Contacts still use the original text.
  const words = x.text.replace(/(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{M}\d._+-])[\p{L}\p{M}\d._+-]*@[\p{L}\p{M}\d_.-]+/giu, " ");
  const exam = examRequest(words);
  const { lang: detected, text: t, roman } = language(strip(words).replace(/#(?=\p{L})/gu, ""), words);
  // A score or finished exam alone cannot qualify. A separate request for help still can.
  const requests = requestSentences(!exam && mentionsEnglishExam(words)
    ? t.split(/[.!?。！？؟۔।;\n]/u).filter(sentence => !mentionsEnglishExam(sentence)).join(". ")
    : t);
  const native = europeanRequest(requests);
  const lang = exam?.lang ?? native?.lang ?? detected;
  const m = requests.match(intent);
  const rule = localRules[lang];
  const direct = native?.matched ?? directHelp[lang]?.exec(requests)?.[0];
  const explicit = direct ? { matched: direct, lesson: true } :
    askingForHelp(requests, lang, !!roman) ?? localRequest(requests, rule);
  // Check joint-practice language even if a broader help expression matched.
  const practiceAsk = !exam ? practiceRequest(requests, lang) : undefined;
  const rehearsal = !exam ? rehearsalRequest(requests, lang) : undefined;
  // Uses the full text so an exam named in the goal sentence still counts.
  const questionText = requestSentences(t);
  const asked = learnerQuestion(questionText, lang, social.includes(source));
  const languageHelp = lang === "en" && /\benglish\b/.test(questionText) &&
    ((languageQuestion.test(questionText) && asksAboutLanguage.test(questionText)) ||
      /\b(?:any tips|any advice|(?:can|could) anyone share (?:some )?tips) (?:on |for |to )?(?:how to )?(?:improv\w*|learn\w*|practi[cs]\w*) (?:my |our )?(?:spoken )?english\b/.test(questionText));
  const training = lang === "en" && requestsTraining.exec(requests);
  const local = explicit ?? practiceAsk ?? rehearsal ?? asked ?? childRequest(requests) ??
    (languageHelp ? { matched: "english", lesson: true } : undefined) ??
    (training ? { matched: training[0], lesson: true } : undefined);
  // A learner recommending a course they took is not asking. A separate present-tense request still counts.
  const courseReview = /\b(?:i|we) (?:joined|took|completed|enrolled in|signed up for) (?:this|the|an?) (?:online |english )?(?:course|class|program|programme)\b/.test(t) &&
    (/⭐{3,}/u.test(x.text) || /\b(?:highly recommend|would recommend|appreciate|i have gained|helped me|my experience|exceeded my expectations)\b/.test(t)) &&
    !/(?:^|[.!?\n]|\bbut\b)\s*(?:i(?:['’]m| am) (?:still |now )?(?:looking for|seeking)|i (?:still |now )?need|can anyone recommend) (?:an? |another |new |private |online |spoken |english ){0,5}(?:teacher|tutor|conversation partner|speaking partner)\b/.test(requests);
  const venue = venueLearner(source, questionText, x.text);
  const tender = source === "tenders" && tenderRequest(t);
  // Specialized sources still respect the common seller and refusal checks.
  const blocked = source === "tenders" && !tender ||
    venuePromotion(source, t, x.text) || courseReview || sellerPage(x.url) ||
    /https?:\/\/.*https?:\/\//i.test(x.text) ||
    selling.test(t) || exchangeListing(t) || teachingJob.test(t) || publishedContent.test(t) || productListing.test(t) || mixedListing(x.text) ||
    /\b(?:quiero (?:ser|convertirme en) (?:un |una )?profesor[a]? de ingles|quero (?:ser|me tornar) (?:um |uma )?professor[a]? de ingles|voglio (?:diventare|essere) (?:un |una )?insegnante (?:di inglese|d['’]inglese)|(?:want|hope) to become an english (?:teacher|tutor))\b/.test(t) ||
    refusesContact(words) ||
    unrelated.test(t) ||
    // A learner asking where to sign up is distinct from an enrolment ad.
    negative.test(t.replace(/\bwhere (?:can|could|do) (?:i|we) (?:sign up for|enroll in)\b/g, "")) ||
    rule?.exclude.test(t) ||
    // Covers tutor directories, translated example sentences and first-person vacancies.
    /(?:先生|講師|教師|教員|スクール|英語).{0,36}(?:募集|求人|給与|時給|正社員)|(?:求人|給与|時給|正社員).{0,36}(?:先生|講師|教師|英語)/.test(t) ||
    /\b(?:online english tutors for|(?:teacher|tutor) (?:who |that )?can help you|book (?:a |your )?(?:trial|first) lesson|find your (?:perfect |ideal )?(?:english )?tutor)\b/.test(t) ||
    (/\b(?:como |aprender ingles para|en ingles se)\b/.test(t) &&
      /\bi (?:want to|need to|would like to)\b/.test(t) && !/\b(?:necesito|busco|quiero|necesitamos|buscamos)\b/.test(t)) ||
    negated.test(t) ||
    teacherListings.test(t) ||
    teachingOffer.test(t) ||
    /\b(just kidding|only joking|just joking|just a joke|es broma|so brincando|je plaisante)\b/.test(
      t,
    ) ||
    (lang === "en" && /\bcontact me\b/.test(t) &&
      !/\b(?:(?:i|we)(?:['’]m|['’]re| am| are)? (?:need|want|would like|looking for|searching for|seeking)|i['’]d like|help me|teach me|with me)\b|^\s*(?:looking for|seeking|need) (?:an? )?(?:english|ielts|toefl|oet) (?:speaking partner|tutor|teacher|coach)\b/.test(requests)) ||
    /\b(we teach|our teachers?|available for lessons|contact me for (?:classes|lessons|rates)|dm me for|free webinar|learn english with|i offer|i provide|students wanted|tutors wanted|recruiting|we are hiring|seeking students|looking for students|need (a |an )?(native |fluent )?english speakers?|improve your english|need your english|sign up now|curso gratis|inscricoes abertas|inscribete|soy profesora|sou professora|busco alumnos|buscamos alumnos|offro (?:\w+ ){0,2}(?:corsi|lezioni|ripetizioni)(?: \w+){0,3} inglese|(?:my|our) (?:[\w&]+ ){0,3}tuition services|ai can (?:tim )?gia su|(?:vender|vendre|vendere|verkaufen|sell) (?:\w+ ){0,2}(?:cursos?|cours|corsi|kurse|courses?|clases|aulas|lezioni|lessons?))\b/.test(
      t,
    ) ||
    /english (?:bulldog|breakfast|translation|translator|novel|book|movie|subtitles|version|dictionary|speaker to hire|degree|major|premier league)|\b(?:hire|recruit) (?:a |an )?english teacher/.test(
      t,
    ) ||
    // Job adverts: a school hiring a teacher is an employer, not a learner.
    /\b(?:full|part)[- ]time (?:position|vacancy|teaching post)|\b(?:english teacher|english tutor)s? (?:wanted|to join|for our school)|\b(?:oferta de empleo|enviar curriculum|vaga de professor)\b/.test(
      t,
    ) ||
    // An Italian job seeker lists English as a skill. A learner looking for work still asks to learn.
    (/\bcerco lavoro\b/.test(t) && !/\b(?:cors[oi]|lezion[ei]|insegnante|tutor|migliorare|imparare)\b/.test(t)) ||
    /\b(per hour|hourly rate|salary|regular contract|job[- ]seekers?|teaching jobs?|vacanc(?:y|ies)|apply now|send (?:your |a )?(?:cv|resume))\b|[€£$]\s?\d+(?:[.,]\d+)?\s*\/\s*(?:hour|hr|h)\b/.test(
      t,
    );
  const peerPractice = practiceAsk?.lesson === false;
  // A learner planning regular practice is seeking it. That never grants permission to reply.
  const regularPractice = peerPractice &&
    /\b(?:every (?:day|week|weekend|morning|evening)|daily|weekly|regularly|on (?:weekdays|weekends)|cada (?:dia|semana)|por las (?:mananas|tardes|noches)|todos los dias|todas as semanas|todos os dias|chaque (?:jour|semaine)|tous les jours|jeden tag|jede woche)\b|كل (?:يوم|اسبوع)|हर (?:दिन|हफ्ते)|毎日|毎週|每天|每周/u.test(requests);
  const peerOnly = peerPractice && !regularPractice;
  // "Work on my spoken English" does not establish a workplace need.
  const workContext = practiceAsk ? requests.replace(/\bwork on (?:my |our )?(?:spoken |conversational )?english\b/g, "") : requests;
  // These terms refine a lesson goal. They never make a request on their own.
  const lesson = !!local?.lesson || ask.test(requests);
  const presentationGoal = lesson &&
    /\b(?:prasentation(?:en)?|sunum(?:lar|um|larim|umuz|larimiz)?)\b|عرض تقديمي|प्रेजेंटेशन|प्रस्तुति|پریزنٹیشن|演讲|プレゼン/u.test(workContext);
  const active = venue || tender || !peerOnly && (regularPractice || !!exam || lesson || invitesReply.test(requests)),
    professional = !peerPractice && (!!rehearsal?.need || presentationGoal || (lesson && /ビジネス英語|\bstaff\b/.test(workContext)) || work.test(workContext) || (!!native &&
      /serviciu|interviu|prace|pohovor|δουλεια|συνεντευξη|munka|allasinterju|jobb|arbejd|tyo|работа|интервю|posao|delo|sluzbo|feina|darb/.test(requests)) || /assessment|diagnostic|workshop/.test(requests));
  const learn =
    /learn|improv|speak|practi|fluenc|pronuncia|master|confidence|better|mejorar|aprender|melhorar|estudar|apprendre|ameliorer|lernen|migliorare|imparare|leren|naucz|تعلم|تحسين|सीख|سیکھ|শিখ|கற்க|నేర్చు|ogren|یاد|учить|улучш|вивч|学|배우|hoc|เรียน|belajar/;
  // The request word must be the writer's own and sit next to what is asked for.
  const signal = [...requests.matchAll(new RegExp(intent.source, "g"))].some((x) => {
    const en = /^(need(ing|s)?|looking for|searching for|seeking|want to|would like to)$/.test(x[0]);
    const before = requests.slice(Math.max(0, x.index - 20), x.index);
    const clause = requests.slice(Math.max(0, x.index - 60), x.index).split(/[.!?]/).pop()!;
    const rest = requests.slice(x.index).split(/(?<=[.!?])/)[0];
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
      ? requests.slice(x.index, x.index + x[0].length + 60).split(/[.!?]/)[0]
      : requests.slice(Math.max(0, x.index - 50), x.index + x[0].length + 50);
    // English requests must name the subject in the same sentence (not "I need clearer learning materials").
    if (en && !/english|ielts|toefl|toeic|\besl\b|pronunciation|accent|grammar|conversation/.test(w)) return false;
    // Match the subject requested. A Japanese team requesting English coaching stays eligible.
    if (
      en &&
      /^(?:needs?|looking for|searching for|seeking) (?:a |an )?(?:native )?(?:japanese|korean|spanish|german|french|chinese|arabic|portuguese|maths?|piano|music|guitar|swimming) (?:language )?(?:teachers?|tutors?|class(?:es)?|lessons?|courses?)\b/.test(w) &&
      !/\b(?:improve|learn|practice|teach me) (?:my |our )?english\b/.test(w)
    )
      return false;
    if (en) return englishLearning.test(w);
    return ask.test(w) || work.test(w) || learn.test(w) || /assessment|diagnostic|workshop/.test(w);
  });
  const ruled = !!exam || !!local || (!!m && signal) || venue || tender;
  const reviewMatch = !ruled && reviewed ? reviewedRequest(requests, lang) : undefined;
  const supported = (ruled || !!reviewMatch) && (lang !== "und" || venue || tender) && !blocked;
  return { supported, blocked, ruled, reviewMatch, requests, words, t, lang, roman, exam, m, local,
    venue, tender, rehearsal, peerPractice, peerOnly, lesson, presentationGoal, active: active || !!reviewMatch,
    professional, venueOnly: venue && !exam && !local && !(m && signal) };
}

// Only the body and source are checked. Callers still enforce freshness, URL,
// tender deadlines, scoring and the separate channel permission checks.
export function learnerEvidence(text: string, source: string): boolean {
  return learningRequest({ text }, source, true).supported;
}

export function classify(
  x: Item,
  trusted = false,
  threshold = 50,
  weights = [30, 20, 15, 15, 5, 5, 5, 5],
  now = Date.now(),
  source = "",
  reviewed = false,
  vetoed = false,
) {
  const { supported, blocked, ruled, reviewMatch, requests, words, t, lang, roman, exam, m, local,
    venue, tender, rehearsal, peerPractice, peerOnly, lesson, presentationGoal, active, professional, venueOnly } =
    learningRequest(x, source, reviewed);
  const limit = ageLimit(source, x.url);
  const age = x.published !== undefined
    ? (now - Date.parse(x.published)) / DAY_MS
    : null;
  // The adapter enforces stricter source-specific limits before classification.
  const invalid = !limit || (age !== null && (!Number.isFinite(age) || age < 0));
  const missingDate = !!source && age === null && !fresh(source, x, now);
  const closed = source === "tenders" && !(x.replyUntil && Date.parse(x.replyUntil) > now);
  const stale = age !== null && age > limit;
  const demand = supported && !vetoed && !invalid && !missingDate && !stale && !closed;
  const child = !tender && childLearner(t, !!roman);
  // A team meeting is a setting. "Training for our team" names the group as the learner.
  const team = teamSubjects.test(
    requests.replace(/\bteam(?:['’]s)? meetings?\b/g, "meetings"),
  );
  const need = child ? "Child lessons" : tender ? "Team training"
    : exam || venueOnly && (mentionsEnglishExam(words) || groupVenues.includes(source) && /ielts|toefl|tofel|\bband (?:score )?\d|\bmocks?\b/.test(t)) ? "Exam preparation"
    : venueOnly ? (lesson ? "Lessons" : "English questions")
    : rehearsal?.need ?? (/interview|entrevista|entretien|colloquio|interviu|pohovor|συνεντευξη|allasinterju|jobbintervju|jobsamtale|tyohaastattelu|интервю|razgovor za|darbo pokalbi|intervij|مقابلة عمل|انترفيو|面试|面接|انٹرویو/.test(requests)
    ? "Interviews"
    : presentationGoal || /presentation|presenta/.test(requests)
      ? "Presentations"
      : /meeting|reunion/.test(requests)
        ? "Meetings"
        : team
          ? "Team training"
          : professional
            ? "Workplace communication"
            : active
              ? "Lessons"
              : "General English");
  // Unreviewed peer practice alone does not establish a commercial fit.
  const service =
    !demand || peerOnly && !venue
      ? null
      : child ? "kids"
      : tender ? "corporate"
      : need === "Exam preparation" ? "exams"
      : venueOnly || !professional ? (team && !venueOnly ? "corporate" : "general")
      : /assessment|diagnostic/.test(requests)
        ? "assessment"
        : /workshop|taller/.test(requests)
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
    age !== null && !invalid && !stale,
    /urgent|asap|next week|tomorrow|urgente|manana|amanha/.test(requests),
    professional && !venueOnly,
    trusted,
    !!x.country && !!x.geoEvidence,
  ];
  const labels = [
    "Explicit request",
    "Actively seeking help",
    "Service match",
    `Published within ${limit} days`,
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
          : closed ? "Tender deadline reached"
          : missingDate
            ? "Publication date required"
            : invalid
            ? "Invalid or future publication date"
            : stale
              ? `Published over ${limit} days ago`
              : vetoed ? "Not a learner request on second review" : "No clear learning request",
      ]
    : labels.filter((_, i) => flags[i]);
  if (demand && !ruled) reasons.push("Request confirmed on second review");
  if (demand && peerOnly) reasons.push("Peer practice only — review required");
  return {
    // Short venue posts are often too short to detect. A tender keeps its notice language.
    lang: lang === "und" && (venue || tender) ? (tender && european.find(row => t.includes(strip(row.seed[3])))?.seed[0]) || "en" : lang,
    need,
    service,
    score,
    qualified: demand && (!peerOnly || venue) && score >= threshold,
    peerOnly,
    peerPractice,
    demand,
    reasons,
    matched: exam?.matched ?? local?.matched ?? reviewMatch ?? m?.[0] ?? (tender ? tenderEnglish.exec(t)?.[0] : venue ? venueAsk.exec(t)?.[0] : "") ?? "",
    confidence: score / 100,
    breakdown,
  };
}
