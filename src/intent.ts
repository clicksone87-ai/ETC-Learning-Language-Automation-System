import { european, europeanRequest } from "./europe.ts";
import { ageLimit, DAY_MS, fresh } from "./freshness.ts";
import { examRequest, mentionsEnglishExam } from "./exams.ts";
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

// A Latin spelling alone cannot reliably distinguish Hindi and Urdu. Prefer
// distinctive vocabulary when present. Shared forms use hi and a Roman reply.
const romanTarget = /\b(?:english|angre[sz]i|angraizi|angreji|inglish)\b/;
export function romanLanguage(text: string): "hi" | "ur" | undefined {
  const t = strip(text);
  if (!(romanTarget.test(t) || mentionsEnglishExam(text)) || !/\b(?:muj+h?[ey]|mujha[ey]|mujhko|hamein|humain|cha+h?i?y?e|chahte?|chaht[ai]|s(?:ee|i)kh\w*|bolna|tayyari|tayari|kar[nt][ai]|karega|karenge|sakta|sakti|madad|ustaa?d|zar[ou]rat)\b/.test(t)) return;
  return /\b(?:mujhy|mujha[ey]|humain|ustaa?d|behtar|rahn[uoa]mai|rehnumai|taleem|darkar|chahye|angraizi|parha\w*|inshallah)\b/.test(t) ? "ur" : "hi";
}

// Anchor the language to the English subject. In a code-switched request the
// subject may be the only English word. Keep original evidence untouched.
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

// Match two independent signals in the same sentence. Limit the distance
// between the learner asking for help and the English practice they name.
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
const unrelated = /(?:बायोडाटा|उम्मीदवार|पूर्णकालिक शिक्षक|我带的|开课.{0,15}名额|ไม่ต้องแนะนำ|পেয়ে গেছি)|\b(?:looking for (?:work|a job) in|english speaking (?:accountant|doctor|lawyer|engineer|assistant|office)|english teacher.s advice|(?:spanish|french|german|maths?) (?:course|teacher|tutor|class)|fill positions|new students to teach|dm for rates|i.m offering|used to want|don.t want to|bolna aata hai|teacher ki job|parhane ke liye|aap .{0,30}chahte hain|(?:classes|seekhna) (?:nahi|nahin)|english medium|empleo como|alunos para|traductor de ingles|cours de maths|job als englischlehrer)\b|(?:टीचर|शिक्षक) की नौकरी|ٹیچر کی نوکری|احجز الان|老师的工作|先生として働|ищу работу преподавател|шукаю учнів|শেখাতে চাই|ஆசிரியர் வேலை|టీచర్ ఉద్యోగం|کار تدریس/;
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
  /teacher|tutor|trainer|coach|program|class|lesson|course|partner|training|workshop|profesor|professor|professeur|cours|clase|aula|lehrer|insegnante|docent|nauczyciel|مدرس|استاد|शिक्षक|শিক্ষক|ஆசிரியர்|ఉపాధ్యాయ|ogretmen|معلم|преподавател|вчител|培训|老师|先生|선생|giao vien|ครู|guru/;
// Keep negation near the request verb so "no experience" stays eligible.
const negated =
  /\b(not looking for|no (?:busco|buscamos|necesitamos)|nao (?:procuro|quero)|pas besoin|(?:suche|brauche) kein\w*|non cerco|nie szukam)\b|لا (?:احتاج|اريد|ابحث)|ضرورت نہیں|نہیں چاہیے|नहीं चाहिए|जरूरत नहीं|не (?:ищу|нуж|хочу)|不(?:需要|想学)/;
// A page can quote a learner's question while advertising a directory, a job or a teacher.
const teacherListings =
  /\b(?:english (?:language )?(?:teacher|tutor|instructor|teaching)[- ](?:jobs?|positions?|vacancies)|(?:jobs?|position|work) (?:as an? (?:english|esl|efl) (?:teacher|tutor|instructor)|teaching english)|(?:english )?(?:teacher|tutor) director(?:y|ies)|browse (?:our |all )?(?:english )?tutors?|compare (?:english )?tutor profiles)\b|(?:講師|教師|教員)(?:を)?募集|求人情報|応募資格/;
const teachingOffer =
  /\b(?:i|we)(?:['’]ll| will| can)? help (?:you|students|learners) (?:to )?(?:improve|learn|speak|master) (?:your )?(?:\w+ ){0,2}english\b/;

// A request can concern an existing class, a purchase or a job. Ignore only
// that sentence when looking for demand. Keep the full text for exclusions
// and allow a separate request for a replacement teacher.
const otherRequests = [
  // Asking for a finished deck or its translation differs from practising
  // a presentation. Keep any separate request for language coaching.
  /\b(?:need|want|looking for|seeking) (?:(?:someone to |a person to |to )?(?:translate|design|write|create|make)|help (?:with )?(?:translating|designing|writing|creating|making)|(?:someone|a person) to deliver|(?:an? )?(?:translator|interpreter) for) (?:an? |the |my |our )?(?:english |powerpoint )?(?:presentations?|slides?|slide deck)\b/,
  /\b(?:need|want|looking for|seeking) (?:an? |the |my |our )?(?:(?:english |powerpoint )?(?:presentation|slides?|slide deck|presentation template) (?:in|translated into) english|english (?:presentation|powerpoint|slide deck) (?:for|about|on))\b/,
  // A different subject taught in English does not establish language demand.
  /\b(?:coding|programming|python|java|maths?|science|physics|chemistry) (?:courses?|class(?:es)?|lessons?|tutors?) in english\b/,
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
    otherRequests.some(pattern => pattern.test(sentence)) ? "" : sentence);
}

// Supplemental requests use the same normalized text as the shared rules.
// Pair each request with an explicit English lesson or practice goal. A job
// or workplace word by itself is insufficient for these additional verbs.
type LocalRule = {
  request: RegExp;
  objectFollows?: boolean;
  lesson?: RegExp;
  practice?: RegExp;
  exclude: RegExp;
};
const localRules: Record<string, LocalRule | undefined> = {
  en: {
    request: /\b(?:(?:who (?:can|could|would)|(?:can|could|would) (?:anyone|anybody|somebody|someone|you)) (?:help (?:me|us|with)|recommend|suggest)|(?:any |seeking )recommendations for|where (?:can|could|do) (?:i|we) (?:find|take|get|join|start|attend|sign up for|enroll in))\b|^\s*i(?: want|['’]d like| am trying to find|['’]m trying to find|['’]ve been trying to find)\b/,
    // Require the course or practice goal to be the object of the question.
    objectFollows: true,
    lesson: /^\s+(?:me |us |with |to find )?(?:an? |some |any |my |our )?(?:(?:good|affordable|private|online|evening|local|beginner|business|professional|spoken) ){0,3}(?:english (?:language |conversation |speaking )?(?:tutors?|teachers?|lessons?|classes|courses?|training|coach(?:es|ing)?|instructors?|workshops?)|(?:lessons?|classes|courses?|training|coaching) (?:in|for) (?:business |spoken |professional )?english)\b/,
    practice: /^\s+(?:(?:to )?(?:practi[cs]e|improve|learn|speak) (?:my |our )?(?:spoken |speaking |business )?english|(?:with )?(?:my |our )?english (?:pronunciation|fluency|grammar|conversation|speaking|writing))\b/,
    exclude: /\balready found (?:an? |my |our )?english (?:teacher|tutor)\b|\b(?:lesson plans?|as an? (?:english|esl) teacher|no (?:paid )?(?:tutors?|teachers?) please)\b/,
  },
  es: {
    request: /\b(?:alguien (?:se apunta|(?:me|nos) (?:ayuda|puede ayudar|recomienda))|quien (?:me|nos) puede ayudar|quiero|queremos|quisiera|estoy buscando|me gustaria|donde (?:puedo|podemos) (?:tomar|hacer|encontrar|aprender|estudiar)|(?:me|nos) (?:pueden recomendar|recomiendan))\b/,
    lesson: /\b(?:profe|profesora?|clases?|cursos?|tutora?|escuela|academia|instituto) de ingles\b/,
    practice: /\b(?:practicar|mejorar|aprender|estudiar|hablar) (?:mi |nuestro |el )?ingles\b/,
    exclude: /\b(?:doy clases|dar clases|ensenar ingles|soy (?:un |una )?profesora?|(?:busco|buscando) (?:alumnos|estudiantes)|para (?:nuestra|mi) (?:escuela|academia)|(?:empleo|trabajo|puesto) (?:como|de) (?:profesora?|tutora?)|no (?:queremos|quisiera|estoy buscando|me gustaria)|como se (?:dice|traduce)|traducir al ingles|traduccion (?:de|al) ingles)\b/,
  },
  pt: {
    request: /\b(?:alguem (?:me )?(?:topa|indica|recomenda|pode (?:indicar|recomendar))|quem (?:me )?indica|precisamos|procuramos|quero|procuro alguem|(?:es)?tou? (?:procurando|buscando)|onde (?:posso|podemos) (?:fazer|encontrar|aprender|estudar))\b/,
    lesson: /\b(?:professora?|curso|aulas?) (?:de conversacao em |de )ingles\b/,
    practice: /\b(?:treinar|praticar|falar) (?:conversacao em )?ingles\b/,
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
      // SYNTHETIC "¿Dónde puedo aprender inglés?" asks others, so it is an active search.
      const lesson = rule.lesson?.test(window) ?? false;
      if (lesson || rule.practice?.test(window))
        return { matched: match[0], lesson: lesson || /[?？؟¿]/.test(sentence) };
    }
  }
}

// SYNTHETIC "Could someone help me rehearse my presentation in English?"
// Require the learner's own request immediately followed by a specific
// practice goal. A translated slide deck or a job listing is not coaching.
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
// SYNTHETIC "Busco alguien con quien practicar inglés" asks for a person
// even without the words teacher, tutor or class. Require the language goal
// in that same construction. A personal update by itself stays in review.
const directHelp: Record<string, RegExp | undefined> = {
  en: /(?:^|[.!?\n])\s*(?:(?:i|we) need help (?:with |(?:improving|learning|practi[cs]ing) )(?:my |our )?(?:spoken |business )?english|(?:someone )?please help me (?:learn|improve|practi[cs]e) (?:my )?(?:spoken )?english|(?:can|could|would) (?:anyone|someone|somebody) practi[cs]e (?:speaking )?english with me|i(?:['’]ve been|['’]m| am) trying to find (?:an? )?english (?:speaking |practice |conversation )partner)\b/,
  es: /\b(?:busco|necesito|estoy buscando|quisiera) (?:a )?(?:alguien|(?:un |una )?companer[oa]) (?:con quien|para) (?:practicar|hablar|conversar en) (?:mi )?ingles\b/,
  pt: /\b(?:(?:procuro|preciso de|(?:es)?tou? (?:procurando|buscando)) (?:alguem|(?:um |uma )?parceir[oa]) (?:pra|para)|alguem (?:quer|topa)) (?:praticar|treinar|conversar em|falar) (?:meu )?ingles\b/,
  it: /\b(?:cerco|sto cercando|vorrei) (?:qualcuno|un partner) (?:con cui|per) (?:praticare |parlare |fare conversazione in )(?:l['’])?inglese\b/,
  ar: /(?:ابحث عن|احتاج|عايز|عاوز|محتاج|ابغى|بدي|بدور على) (?:شريك|شخص|احد|حد) (?:لممارسة|لاتدرب على|يساعدني في|يمارس معايا) (?:اللغة )?(?:ال)?انجليز/,
};

// SYNTHETIC "Qui veut pratiquer l'anglais avec moi ?" asks for a peer.
// Keep the personal request and the English-learning goal in one question.
// Invitations to practise together alone do not imply a tutoring request.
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

// SYNTHETIC "Where can I learn English online?", "Any good IELTS coaching in
// Lahore?" and "Preparing for PTE. Can anyone help me?" ask others where to
// learn. The question and a goal naming English or an English exam must share
// a sentence, or the goal must open the previous one. Titles, listicles, FAQ
// answers and teachers asking about their students stay excluded.
const englishGoal = /\b(?:english|ielts|toefl|toeic|pte|oet|celpip|duolingo english test)\b/;
const learningObject = /\b(?:learn\w*|improv\w*|practi[cs]\w*|speak\w*|talk\w*|prepar\w* for|preparation|study\w*|fluen\w*|pronunciation|grammar|tutors?|teachers?|coach\w*|class(?:es)?|courses?|lessons?|tuition|institutes?|academ\w+|cent(?:re|er)s?|apps?|books?|help (?:\w+ ){0,2}(?:with|in|for) (?:\w+ ){0,2}(?:english|ielts|toefl|toeic|pte|oet))\b/;
const learnerAsk = /(?:^|[\s,])(?:(?:where|how) (?:can|could|do|should) (?:i|we|my \w+)|which (?:\w+ ){0,2}(?:apps?|books?|courses?|websites?|institutes?|academy|tutors?|teachers?|class(?:es)?|coaching|cent(?:re|er)s?)|what(?:['’]s| is) the best (?:way|app|book|course|place|site|website|institute)|(?:does |do )?any(?:one|body)(?: here)? (?:know|recommend|suggest|tried)|(?:can|could) (?:any(?:one|body)|someone|somebody|you) (?:recommend|suggest|help(?: me| my \w+)?)\b|any (?:good |recommendations? |suggestions? )?(?:\w+ )?(?:tutors?|teachers?|class(?:es)?|courses?|coaching|institutes?|academ\w+|cent(?:re|er)s?)|any (?:recommendations|suggestions)|(?:class(?:es)?|courses?|tutors?|coaching|teachers?) near me)/;
const notLearnerQuestion = /\b(?:you|your|our|we offer|teaching|jobs?|hiring|students|pupils|lesson plans?|worksheets?|curriculum|translat\w*|results?|certificates?|my (?:\w+ )?(?:class(?:es)?|lessons?|course|tutor|teacher)|not (?:\w+ ){0,2}(?:english|ielts))\b|[|#»]|\benglish[- ]speaking (?!(?:partner|practice|class(?:es)?|courses?|tutors?|teachers?|skills?|club)\b)/;
const answer = /\b(?:you (?:can|could|should|will|may|need|might)|our|we (?:offer|provide|teach))\b/;
// SYNTHETIC "English tutor required for my 10 year old." names the learner.
const forLearner = /(?:^|[.!?\n]\s*)(?:an? )?(?:(?:good|private|home|online|experienced|qualified|female|male|native) )*(?:spoken |business )?(?:english|ielts|toefl|toeic|pte|oet)(?: language| speaking)? (?:tutor|teacher|coach|trainer|tuition|classes|coaching)s? (?:needed|required)\b(?=[^.!?\n]{0,40}\bfor (?:me|myself|my|our (?:son|daughter|kids?|child|children)))/;
// SYNTHETIC "I'm practising my English, please correct my mistakes." asks for help.
const correction = /\b(?:correct|check|fix) my (?:\w+ )?(?:english|grammar|mistakes)\b|\bfeedback on my (?:\w+ )?english\b/;
function learnerQuestion(text: string, lang: string) {
  if (lang !== "en" || /\b\d+ (?:best|top|free|ways|tips|easy|simple)\b|\btop \d+\b|\bno (?:paid )?(?:tutors?|teachers?|lessons?)\b|\bpeer only\b|\blanguage exchange\b/.test(text)) return;
  const sentences = text.split(/(?<=[.!?\n])/);
  const goal = (s = "", asker = "") => englishGoal.test(s) && learningObject.test(s) && !notLearnerQuestion.test(s.replace(asker, " "));
  for (const [i, sentence] of sentences.entries()) {
    const question = learnerAsk.exec(sentence);
    // Impersonal "which"/"what is the best" forms are typical page titles; require the writer.
    const personal = !/^[\s,]*(?:which|what)/.test(question?.[0] ?? "") || /\b(?:i|me|my|i['’]m)\b/.test(sentence + " " + (sentences[i - 1] ?? ""));
    if (question && personal && sentence.length < 220 && !answer.test(sentences[i + 1] ?? "") &&
        (goal(sentence, question[0]) || (goal(sentences[i - 1]) && (learningObject.test(sentence) || /\bhelp(?: me| us)?\s*\?/.test(sentence)))))
      return { matched: question[0].trim(), lesson: true };
    const other = forLearner.exec(sentence) ?? (englishGoal.test(text) ? correction.exec(sentence) : null);
    if (other) return { matched: other[0].trim(), lesson: true };
  }
}

// A clear request to reply can make a stated learning goal active. This
// recognizes words in a request, never grants permission for any channel.
const invitesReply = /(?:^|[.!?,;،؛؟。\n])\s*(?:please |por favor |you can )?(?:(?:contact|email|message|dm) me\b(?! (?:for|if|about|to)\b)|send me a (?:message|dm)\b|(?:escribeme|contactame|me chama|me chame|entre em contato comigo|scrivetemi|contattatemi)\b|(?:تواصل(?:وا)? معي|راسلني|راسلوني|كلمني)(?:\s|$))/;
const selling = /\b(?:(?:contact|message|email|dm) me (?:to (?:book|join|register|enroll?|start learning)|for (?:my |our |more )?(?:classes|lessons|rates|pricing|details|offers|registration)|now)|(?:book|reserve) (?:your|a) (?:session|spot|class)|(?:give|teach|offer) (?:spoken |business )?english (?:classes|lessons)|(?:teacher|tutor)s? for our (?:school|academy|institute|centre|center))\b/;

// Language-exchange titles specify each side. Requiring both roles avoids
// interpreting an offer to teach English as a request to practise it.
const exchangeLanguages = new Set(library.map(row => row[1].toLowerCase()).concat("chinese"));
function seeksEnglishExchange(text: string) {
  const offered = /\boffering\s*:\s*(?:native )?([a-z]+)\b/.exec(text)?.[1];
  return !!offered && offered !== "english" && exchangeLanguages.has(offered) &&
    /\bseeking\s*:\s*english(?=\s*(?:$|[|,;.(\[\n]))/.test(text);
}

// Respect explicit refusals even when the same text also contains a solicitation.
export function refusesContact(value: string) {
  const text = strip(value.toLowerCase()).replace(/\s+/g," ");
  return /\b(?:(?:do not|don['’]?t|never) (?:contact|message|email|call|text|dm) (?:me|us)|no (?:dms?|private messages?|calls?|emails?)|no me (?:contacten|escriban|llamen|contactes|escribas)|nao (?:me )?(?:contate|contacte|mande|ligue|envie)|non (?:contattatemi|scrivetemi|contattarmi|scrivermi)|ne me contactez pas|nicht kontaktieren)\b|لا (?:تتواصلوا معي|تراسلني|تراسلوني|تتصل بي)/u.test(text);
}

// Tutor marketplaces list teachers selling lessons, not learners asking (owner: direct customers only).
const sellerHost = /(^|\.)(?:superprof\.[a-z.]+|preply\.com|italki\.com|amazingtalker\.com|cambly\.com|verbling\.com|wyzant\.com|apprentus\.[a-z.]+|lingoda\.com|tutorhunt\.com|engoo\.[a-z.]+)$/i;
export function sellerPage(url?: string) {
  try { return !!url && sellerHost.test(new URL(url).hostname); } catch { return false; }
}
export function classify(
  x: Item,
  trusted = false,
  threshold = 50,
  weights = [30, 20, 15, 15, 5, 5, 5, 5],
  now = Date.now(),
  source = "",
) {
  // "office@..." and "english" in a link are neither workplace needs
  // nor language evidence. Keep the original text for contact extraction.
  const words = x.text.replace(/(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{M}\d._+-])[\p{L}\p{M}\d._+-]*@[\p{L}\p{M}\d_.-]+/giu, " ");
  const exam = examRequest(words);
  const { lang: detected, text: t, roman } = language(strip(words).replace(/#(?=\p{L})/gu, ""), words);
  // A score or completed exam cannot qualify the post on its own. Preserve
  // an independent request for English help in another sentence.
  const requests = requestSentences(!exam && mentionsEnglishExam(words)
    ? t.split(/[.!?。！？؟۔।;\n]/u).filter(sentence => !mentionsEnglishExam(sentence)).join(". ")
    : t);
  const native = europeanRequest(requests);
  const lang = exam?.lang ?? native?.lang ?? detected;
  const m = requests.match(intent);
  const rule = localRules[lang];
  const exchange = lang === "en" && seeksEnglishExchange(requests);
  const direct = exchange ? "seeking: english" : native?.matched ?? directHelp[lang]?.exec(requests)?.[0];
  const explicit = direct ? { matched: direct, lesson: true } :
    askingForHelp(requests, lang, !!roman) ?? localRequest(requests, rule);
  // Check joint-practice language even if a broader help expression matched.
  const practiceAsk = !exam ? practiceRequest(requests, lang) : undefined;
  const rehearsal = !exam && !exchange ? rehearsalRequest(requests, lang) : undefined;
  // Uses the full text so an exam named in the goal sentence still counts.
  const asked = !exchange ? learnerQuestion(requestSentences(t), lang) : undefined;
  const local = explicit ?? practiceAsk ?? rehearsal ?? asked;
  // A learner describing why they enrolled and recommending the course
  // is not requesting a tutor. Preserve a separate, present-tense request.
  const courseReview = /\b(?:i|we) (?:joined|took|completed|enrolled in|signed up for) (?:this|the|an?) (?:online |english )?(?:course|class|program|programme)\b/.test(t) &&
    (/⭐{3,}/u.test(x.text) || /\b(?:highly recommend|would recommend|appreciate|i have gained|helped me|my experience|exceeded my expectations)\b/.test(t)) &&
    !/(?:^|[.!?\n]|\bbut\b)\s*(?:i(?:['’]m| am) (?:still |now )?(?:looking for|seeking)|i (?:still |now )?need|can anyone recommend) (?:an? |another |new |private |online |spoken |english ){0,5}(?:teacher|tutor|conversation partner|speaking partner)\b/.test(requests);
  const blocked =
    courseReview || sellerPage(x.url) ||
    /https?:\/\/.*https?:\/\//i.test(x.text) ||
    selling.test(t) ||
    /\b(?:quiero (?:ser|convertirme en) (?:un |una )?profesor[a]? de ingles|quero (?:ser|me tornar) (?:um |uma )?professor[a]? de ingles|voglio (?:diventare|essere) (?:un |una )?insegnante (?:di inglese|d['’]inglese)|(?:want|hope) to become an english (?:teacher|tutor))\b/.test(t) ||
    refusesContact(words) ||
    unrelated.test(t) ||
    // A learner asking where to sign up is distinct from an enrolment ad.
    negative.test(t.replace(/\bwhere (?:can|could|do) (?:i|we) (?:sign up for|enroll in)\b/g, "")) ||
    rule?.exclude.test(t) ||
    // SYNTHETIC examples include tutor directories, translated example
    // sentences and vacancies phrased in the first person.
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
    /\b(we teach|our teachers?|available for lessons|contact me for (?:classes|lessons|rates)|dm me for|free webinar|learn english with|i offer|i provide|students wanted|tutors wanted|recruiting|we are hiring|seeking students|looking for students|need (a |an )?(native |fluent )?english speakers?|improve your english|need your english|sign up now|curso gratis|inscricoes abertas|inscribete|soy profesora|sou professora|busco alumnos|buscamos alumnos)\b/.test(
      t,
    ) ||
    /english (?:bulldog|breakfast|translation|translator|novel|book|movie|subtitles|version|dictionary|speaker to hire|degree|major|premier league)|\b(?:hire|recruit) (?:a |an )?english teacher/.test(
      t,
    ) ||
    // Job adverts: a school hiring a teacher is an employer, not a learner.
    /\b(?:full|part)[- ]time (?:position|vacancy|teaching post)|\b(?:english teacher|english tutor)s? (?:wanted|to join|for our school)|\b(?:oferta de empleo|enviar curriculum|vaga de professor)\b/.test(
      t,
    ) ||
    /\b(per hour|hourly rate|salary|regular contract|job[- ]seekers?|teaching jobs?|vacanc(?:y|ies)|apply now|send (?:your |a )?(?:cv|resume))\b|[€£$]\s?\d+(?:[.,]\d+)?\s*\/\s*(?:hour|hr|h)\b/.test(
      t,
    );
  const peerPractice = practiceAsk?.lesson === false;
  // A learner organising a recurring practice routine is actively seeking
  // practice. Neither a schedule nor urgency gives ETC permission to reply.
  const regularPractice = peerPractice &&
    /\b(?:every (?:day|week|weekend|morning|evening)|daily|weekly|regularly|on (?:weekdays|weekends)|cada (?:dia|semana)|por las (?:mananas|tardes|noches)|todos los dias|todas as semanas|todos os dias|chaque (?:jour|semaine)|tous les jours|jeden tag|jede woche)\b|كل (?:يوم|اسبوع)|हर (?:दिन|हफ्ते)|毎日|毎週|每天|每周/u.test(requests);
  const peerOnly = peerPractice && !regularPractice;
  // Owner decision 20 Dec 2026: in the English and IELTS groups the owner joined, a member asking
  // for a speaking partner, feedback or exam help is a prospective customer. Academy ads are not.
  const groupLearner = source === "fbgroups" && !selling.test(t) &&
    /\b(?:speaking|practice|practise|conversation|study) partner|\bband (?:score )?\d|\bielts\b|\bpte\b|\btoefl\b|\boet\b|\bwriting task|\bspoken english\b|\bmy english\b|\benglish speaking\b/.test(t) &&
    /\?|\b(?:need|looking for|wanna|want|suggest|recommend|help|anyone|how (?:can|do|to)|please)\b/.test(t) &&
    !/\b(?:follow (?:us|me|for)|admissions? (?:are )?open|enrol+ now|join (?:our|now)|(?:message|massage|inbox) (?:me|us)|share,? like|limited seats|daily english lessons)\b|https?:\/\//.test(t + " " + x.text.toLowerCase());
  // "Work on my spoken English" does not establish a workplace need.
  const workContext = practiceAsk ? requests.replace(/\bwork on (?:my |our )?(?:spoken |conversational )?english\b/g, "") : requests;
  // These terms refine the goal of a language lesson. They never supply
  // the learning request itself, e.g. a translator preparing slides.
  const lesson = !!local?.lesson || ask.test(requests);
  const presentationGoal = lesson &&
    /\b(?:prasentation(?:en)?|sunum(?:lar|um|larim|umuz|larimiz)?)\b|عرض تقديمي|प्रेजेंटेशन|प्रस्तुति|پریزنٹیشن|演讲|プレゼン/u.test(workContext);
  const active = groupLearner || !peerOnly && (regularPractice || !!exam || lesson || invitesReply.test(requests)),
    professional = !peerPractice && (!!rehearsal?.need || presentationGoal || (lesson && /ビジネス英語|\bstaff\b/.test(workContext)) || work.test(workContext) || (!!native &&
      /serviciu|interviu|prace|pohovor|δουλεια|συνεντευξη|munka|allasinterju|jobb|arbejd|tyo|работа|интервю|posao|delo|sluzbo|feina|darb/.test(requests)) || /assessment|diagnostic|workshop/.test(requests));
  const learn =
    /learn|improv|speak|practi|fluenc|pronuncia|master|confidence|better|mejorar|aprender|melhorar|estudar|apprendre|ameliorer|lernen|migliorare|imparare|leren|naucz|تعلم|تحسين|सीख|سیکھ|শিখ|கற்க|నేర్చు|ogren|یاد|учить|улучш|вивч|学|배우|hoc|เรียน|belajar/;
  // The request word must sit next to what is asked for, not anywhere in a long post.
  // English verbs must also be the writer's own request ("I need", "we are looking for", or opening a sentence).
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
      /^(?:need|looking for|searching for|seeking) (?:a |an )?(?:native )?(?:japanese|korean|spanish|german|french|chinese) (?:language )?(?:teacher|tutor)s?\b/.test(w) &&
      !/\b(?:improve|learn|practice|teach me) (?:my |our )?english\b/.test(w)
    )
      return false;
    return ask.test(w) || work.test(w) || learn.test(w) || /assessment|diagnostic|workshop/.test(w);
  });
  const limit = ageLimit(source, x.url);
  const age = x.published !== undefined
    ? (now - Date.parse(x.published)) / DAY_MS
    : null;
  // The adapter enforces stricter source-specific limits before classification.
  const invalid = !limit || (age !== null && (!Number.isFinite(age) || age < 0));
  const missingDate = !!source && age === null && !fresh(source, x, now);
  const stale = age !== null && age > limit;
  const request = !!exam || !!local || (!!m && signal) || groupLearner;
  const demand = request && (lang !== "und" || groupLearner) && !blocked && !invalid && !missingDate && !stale;
  // A team meeting describes the setting. The learner may still be one
  // person, whereas "training for our team" identifies the group itself.
  const team = /team|company|employees|staff|corporat|equipo|empresa|equipe/.test(
    requests.replace(/\bteam(?:['’]s)? meetings?\b/g, "meetings"),
  );
  const need = exam ? "Exam preparation" : rehearsal?.need ?? (/interview|entrevista|entretien|colloquio|interviu|pohovor|συνεντευξη|allasinterju|jobbintervju|jobsamtale|tyohaastattelu|интервю|razgovor za|darbo pokalbi|intervij|مقابلة عمل|انترفيو|面试|面接|انٹرویو/.test(requests)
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
  const service =
    !demand || !professional || exchange
      ? null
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
    professional,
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
          : missingDate
            ? "Publication date required"
            : invalid
            ? "Invalid or future publication date"
            : stale
              ? `Published over ${limit} days ago`
              : "No clear learning request",
      ]
    : labels.filter((_, i) => flags[i]);
  if (demand && peerOnly) reasons.push("Peer practice only — review required");
  else if (demand && !service) reasons.push("No verified workplace fit yet");
  return {
    // Short group posts are often too short to detect; the owner's groups are English-learning groups.
    lang: lang === "und" && groupLearner ? "en" : lang,
    need,
    service,
    score,
    qualified: demand && (!peerOnly || groupLearner) && score >= threshold,
    peerOnly,
    peerPractice,
    demand,
    reasons,
    matched: exam?.matched ?? local?.matched ?? m?.[0] ?? "",
    confidence: score / 100,
    breakdown,
  };
}
