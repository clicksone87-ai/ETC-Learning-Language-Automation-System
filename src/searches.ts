// Short, native search terms also find replies and posts that omit the
// synthetic first-person prefix. A contact keyword is never permission.
const requests: Record<string, [string, string, string]> = {
  en: ["learn English", "looking for an English tutor", "English lessons"],
  es: ["quiero aprender inglés", "busco profesor de inglés", "clases de inglés"],
  pt: ["quero aprender inglês", "procuro professor de inglês", "aulas de inglês"],
  fr: ["apprendre l’anglais", "cherche prof d’anglais", "cours d’anglais"],
  de: ["Englisch lernen", "suche Englischlehrer", "Englischkurs"],
  it: ["imparare inglese", "cerco insegnante di inglese", "lezioni di inglese"],
  nl: ["Engels leren", "zoek docent Engels", "Engelse les"],
  pl: ["nauczyć się angielskiego", "szukam korepetytora angielskiego", "kurs angielskiego"],
  ar: ["أريد تعلم الإنجليزية", "أبحث عن مدرس إنجليزي", "دروس إنجليزي"],
  hi: ["अंग्रेजी सीखना", "इंग्लिश टीचर चाहिए", "इंग्लिश क्लास"],
  ur: ["انگریزی سیکھنا", "انگلش ٹیچر چاہیے", "انگلش کلاس"],
  bn: ["ইংরেজি শিখতে চাই", "ইংরেজি শিক্ষক দরকার", "ইংরেজি ক্লাস"],
  ta: ["ஆங்கிலம் கற்க", "ஆங்கில ஆசிரியர் தேவை", "ஆங்கில வகுப்பு"],
  te: ["ఇంగ్లీష్ నేర్చుకోవాలి", "ఇంగ్లీష్ టీచర్ కావాలి", "ఇంగ్లీష్ క్లాస్"],
  tr: ["İngilizce öğrenmek", "İngilizce öğretmeni arıyorum", "İngilizce kursu"],
  fa: ["یادگیری انگلیسی", "دنبال معلم انگلیسی", "کلاس انگلیسی"],
  ru: ["хочу выучить английский", "ищу репетитора по английскому", "уроки английского"],
  uk: ["хочу вивчити англійську", "шукаю репетитора з англійської", "уроки англійської"],
  zh: ["想学英语", "求推荐英语老师", "英语课程"],
  ja: ["英語を勉強したい", "英会話を習いたい", "英会話レッスン"],
  ko: ["영어 배우고 싶어요", "영어 선생님 구합니다", "영어 수업"],
  vi: ["muốn học tiếng Anh", "tìm gia sư tiếng Anh", "lớp tiếng Anh"],
  th: ["อยากเรียนภาษาอังกฤษ", "หาครูสอนภาษาอังกฤษ", "เรียนภาษาอังกฤษ"],
  id: ["ingin belajar bahasa Inggris", "cari guru bahasa Inggris", "kursus bahasa Inggris"],
};
export const learnerQueries = Object.entries(requests).flatMap(([lang, [goal, tutor, lessons]]) =>
  [goal, tutor, tutor + " WhatsApp", tutor + " gmail.com", lessons + " online"]
    .map(phrase => ({ lang, phrase }))).concat([
  { lang: "hi", phrase: "mujhe English seekhni hai" },
  { lang: "ur", phrase: "English tutor chahiye" },
  { lang: "ur", phrase: "angrezi seekhni hai" },
  { lang: "en", phrase: "practice English with me" },
  { lang: "en", phrase: "English speaking partner WhatsApp" },
]);

export const learnerTags = [
  ["es", "aprenderingles"], ["pt", "inglesonline"], ["fr", "apprendrelanglais"],
  ["de", "englischlernen"], ["ja", "英語学習"], ["ja", "英会話"],
  ["ko", "영어공부"], ["zh", "学英语"], ["ru", "английский"],
  ["tr", "ingilizce"], ["ar", "تعلم_الانجليزية"], ["id", "belajarbahasainggris"],
].map(([lang, phrase]) => ({lang, phrase}));
