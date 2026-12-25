import { european } from "./europe.ts";

// Short native terms also find posts without the first-person prefix. A contact keyword is never permission.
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

// One phrase per search so a provider never needs Boolean operators.
const preparation: Record<string, string[]> = {
  en: [
    "looking for an IELTS tutor", "need help with IELTS writing", "looking for an IELTS speaking partner",
    "need a TOEFL tutor", "looking for a PTE Academic tutor", "need help with OET speaking",
    "looking for TOEIC lessons", "need a CELPIP speaking partner", "need help with Cambridge B2 First",
    "looking for a Cambridge C1 Advanced tutor", "need help preparing for the Duolingo English Test",
    "looking for a mock interview in English", "need help speaking English in meetings",
  ],
  es: [
    "busco profe para preparar el IELTS", "necesito ayuda con el speaking del IELTS",
    "busco tutor para el TOEFL", "busco clases para preparar el B2 de Cambridge",
    "necesito preparar el C1 de Cambridge", "busco alguien para practicar inglés",
    "quiero practicar una entrevista en inglés", "necesito hablar inglés en reuniones",
    "me recomiendan un profe de inglés", "busco clases de inglés para mi trabajo",
  ],
  pt: [
    "preciso de ajuda para o IELTS", "procuro professor para o TOEFL",
    "quero praticar o speaking do IELTS", "preciso de aulas para o Cambridge B2 First",
    "alguém indica um professor de inglês", "tô procurando aulas de conversação em inglês",
    "quero treinar entrevista em inglês", "preciso destravar meu inglês para o trabalho",
    "quero melhorar meu inglês para reuniões", "procuro alguém pra praticar inglês",
  ],
  it: [
    "cerco un insegnante per preparare lo IELTS", "mi serve aiuto per il TOEFL",
    "cerco lezioni per il B2 First", "cerco un tutor per il C1 Advanced",
    "cerco qualcuno con cui fare conversazione in inglese", "mi consigliate un prof di inglese",
    "devo preparare un colloquio in inglese", "voglio migliorare il mio inglese per lavoro",
    "mi serve aiuto per le riunioni in inglese",
  ],
  ar: [
    "أبحث عن مدرس للتحضير لاختبار IELTS", "أحتاج مساعدة في التحضير لاختبار TOEFL",
    "أبحث عن شريك لممارسة المحادثة بالإنجليزية", "أحتاج تدريب على مقابلة عمل بالإنجليزية",
    "أبغى أستعد للايلتس", "أبي مدرس إنجليزي للمحادثة", "أحتاج مدرب لاختبار ستيب انجليزي",
    "عايز حد يساعدني في الايلتس", "محتاجة أتمرن على انترفيو بالإنجليزي",
    "بدي أتعلم إنجليزي للشغل", "بدي أستاذ يحضرني للتوفل",
    "بغيت نتعلم الإنجليزية", "كنقلب على أستاذ ديال الإنجليزية",
    "أبحث عن مدرس للتحضير لاختبار OET",
  ],
  fr: [
    "je cherche un prof pour préparer l’IELTS", "besoin d’aide pour le TOEFL",
    "je cherche des cours pour le TOEIC", "je voudrais préparer un entretien en anglais",
    "je cherche quelqu’un pour pratiquer mon anglais",
  ],
  de: [
    "suche Hilfe bei der IELTS Vorbereitung", "suche Nachhilfe für den TOEFL",
    "möchte ein Vorstellungsgespräch auf Englisch üben", "suche jemanden zum Englisch sprechen",
  ],
  nl: [
    "ik zoek hulp bij de IELTS voorbereiding", "ik zoek een docent voor de TOEFL",
    "ik wil een sollicitatiegesprek in het Engels oefenen",
  ],
  pl: [
    "szukam korepetytora do IELTS", "potrzebuję pomocy w przygotowaniu do TOEFL",
    "chcę przećwiczyć rozmowę kwalifikacyjną po angielsku",
  ],
  hi: [
    "IELTS की तैयारी के लिए टीचर चाहिए", "TOEFL की तैयारी में मदद चाहिए",
    "इंटरव्यू के लिए इंग्लिश सीखनी है", "IELTS speaking ke liye partner chahiye",
  ],
  ur: [
    "IELTS کی تیاری کے لیے استاد چاہیے", "TOEFL کی تیاری میں مدد چاہیے",
    "انٹرویو کے لیے انگلش سیکھنی ہے", "mujhe IELTS ki tayari karni hai", "PTE ke liye tutor chahiye",
  ],
  bn: ["IELTS এর জন্য শিক্ষক চাই", "TOEFL প্রস্তুতির জন্য সাহায্য চাই", "ইন্টারভিউর জন্য ইংরেজি শিখতে চাই"],
  ta: ["IELTS தேர்வுக்கு ஆசிரியர் தேவை", "TOEFL தேர்வுக்குத் தயாராக உதவி வேண்டும்", "நேர்காணலுக்கு ஆங்கிலம் கற்க வேண்டும்"],
  te: ["IELTS కోసం ట్యూటర్ కావాలి", "TOEFL పరీక్షకు సహాయం కావాలి", "ఇంటర్వ్యూ కోసం ఇంగ్లీష్ నేర్చుకోవాలి"],
  tr: ["IELTS için öğretmen arıyorum", "TOEFL için özel ders arıyorum", "İngilizce iş görüşmesi pratiği yapmak istiyorum"],
  fa: ["برای IELTS دنبال استاد می‌گردم", "برای TOEFL کمک می‌خواهم", "می‌خواهم مصاحبه کاری انگلیسی تمرین کنم"],
  ru: ["ищу преподавателя для подготовки к IELTS", "нужен репетитор по TOEFL", "хочу подготовиться к собеседованию на английском"],
  uk: ["шукаю викладача для підготовки до IELTS", "потрібен репетитор для TOEFL", "хочу підготуватися до співбесіди англійською"],
  zh: ["求推荐IELTS老师", "想找雅思口语陪练", "想找TOEFL老师", "求推荐托福老师", "想练习英语面试"],
  ja: ["IELTSの先生を探しています", "TOEFL対策の個人レッスンを探しています", "TOEICの勉強を手伝ってほしい", "英語面接の練習がしたい"],
  ko: ["IELTS 과외 선생님 구해요", "TOEFL 과외 찾고 있어요", "영어 면접 연습하고 싶어요"],
  vi: ["cần tìm gia sư IELTS", "mình cần tìm giáo viên luyện TOEFL", "mình muốn luyện phỏng vấn tiếng Anh"],
  th: ["หาครูสอน IELTS", "อยากได้ติวเตอร์ TOEFL", "อยากฝึกสัมภาษณ์งานภาษาอังกฤษ"],
  id: ["cari tutor IELTS", "butuh guru untuk persiapan TOEFL", "ingin latihan wawancara kerja dalam bahasa Inggris"],
};

// Short wording for post search. Long exact sentences miss learners' own words.
const practice: Record<string, string> = {
  en: "practice English", es: "practicar inglés", pt: "praticar inglês",
  fr: "pratiquer mon anglais", de: "Englisch üben", it: "praticare inglese",
  nl: "Engels oefenen", pl: "ćwiczyć angielski", ar: "أمارس الإنجليزية",
  hi: "अंग्रेजी बोलना सीखना", ur: "انگلش بولنا سیکھنا", bn: "ইংরেজি বলতে শিখতে চাই",
  ta: "ஆங்கிலம் பேச கற்க", te: "ఇంగ్లీష్ మాట్లాడటం నేర్చుకోవాలి",
  tr: "İngilizce pratik yapmak", fa: "تمرین مکالمه انگلیسی",
  ru: "практиковать английский", uk: "практикувати англійську",
  zh: "想练英语口语", ja: "英会話を練習したい", ko: "영어 회화 연습",
  vi: "luyện nói tiếng Anh", th: "ฝึกพูดภาษาอังกฤษ", id: "latihan bahasa Inggris",
  ro: "să exersez engleza", cs: "procvičit angličtinu", el: "εξάσκηση στα αγγλικά",
  hu: "angolul gyakorolni", sv: "öva engelska", da: "øve engelsk", no: "øve på engelsk",
  fi: "harjoitella englantia", bg: "да упражнявам английски", hr: "vježbati engleski",
  sr: "vežbati engleski", sk: "precvičiť angličtinu", sl: "vaditi angleščino",
  ca: "practicar anglès", lt: "praktikuoti anglų kalbą", lv: "praktizēt angļu valodu",
  is: "æfa mig í ensku", sq: "të praktikoj anglishten", mk: "да вежбам англиски", et: "harjutada inglise keelt",
  ka: "ინგლისურში ვარჯიში", hy: "պարապել անգլերեն", az: "ingilis dilində danışıq təcrübəsi",
  kk: "ағылшынша сөйлеу жаттығуы", ky: "англисче сүйлөөнү машыгуу", tg: "машқи гуфтугӯ бо забони англисӣ",
  tk: "iňlis dilinde gürleşmegi türgenleşmek", uz: "ingliz tilida gaplashishni mashq qilish", mn: "англи хэлээр ярих дадлага",
  ps: "د انګلیسي خبرو تمرین", ne: "अंग्रेजीमा कुरा गर्ने अभ्यास", si: "ඉංග්‍රීසි කතා කිරීමේ පුහුණුව",
  my: "အင်္ဂလိပ်လို စကားပြော လေ့ကျင့်", lo: "ຝຶກເວົ້າພາສາອັງກິດ", km: "ហ្វឹកហាត់និយាយភាសាអង់គ្លេស",
  ms: "berlatih bercakap Bahasa Inggeris", tl: "magpraktis mag-Ingles", he: "לתרגל אנגלית מדוברת",
  am: "እንግሊዝኛ የመናገር ልምምድ", so: "layli ku hadalka af-Ingiriisi", sw: "kufanya mazoezi ya kuzungumza Kiingereza",
  rw: "kwitoza kuvuga icyongereza", mg: "fanazaran-tena miteny anglisy", ha: "yin hira da Turanci",
  mr: "इंग्रजी बोलण्याचा सराव", gu: "અંગ્રેજી બોલવાની પ્રેક્ટિસ", pa: "ਅੰਗਰੇਜ਼ੀ ਬੋਲਣ ਦਾ ਅਭਿਆਸ",
  kn: "ಇಂಗ್ಲಿಷ್ ಮಾತನಾಡುವ ಅಭ್ಯಾಸ", ml: "ഇംഗ്ലീഷ് സംസാരിക്കാൻ പരിശീലനം",
  yo: "ìdánrawò sísọ èdè Gẹ̀ẹ́sì",
  zu: "ukuzijwayeza ukukhuluma isiNgisi",
  ku: "pratîka axaftina îngilîzî",
  ckb: "ڕاهێنانی قسەکردن بە ئینگلیزی",
};
export const conversationPhrases = [
  ...Object.values(practice),
  ...Object.values(requests).map(([, tutor]) => tutor),
  ...european.map(({ seed: [, , prefix, , tutor] }) => prefix + " " + tutor),
];

// Use direct requests for work and presentation support in web searches.
const workplace: Record<string, string[]> = {
  en: ["I need an English tutor for presentations", "looking for a business English tutor",
    "I want to practice speaking English at work", "need English coaching for client calls"],
  es: ["necesito practicar presentaciones en inglés", "busco profesor de inglés para el trabajo"],
  pt: ["preciso treinar apresentações em inglês", "procuro aulas de inglês para o trabalho"],
  it: ["cerco un insegnante di inglese per le presentazioni", "cerco un insegnante di inglese per lavoro"],
  ar: ["أبحث عن مدرس إنجليزي للتدرب على عرض تقديمي", "أبحث عن مدرس إنجليزي للعمل"],
  fr: ["je cherche un prof d’anglais pour mes présentations", "je cherche un prof d’anglais pour le travail"],
  de: ["ich suche einen Englischlehrer für Präsentationen", "ich suche Englischunterricht für den Beruf"],
  tr: ["sunumlar için İngilizce öğretmeni arıyorum", "iş için İngilizce öğrenmek istiyorum"],
  hi: ["प्रेजेंटेशन के लिए इंग्लिश टीचर चाहिए", "काम के लिए इंग्लिश टीचर चाहिए"],
  ur: ["پریزنٹیشن کے لیے انگلش ٹیچر چاہیے", "کام کے لیے انگلش ٹیچر چاہیے"],
  zh: ["想找英语老师帮我练习演讲", "想找商务英语老师"],
  ja: ["プレゼンの練習ができる英語の先生を探しています", "ビジネス英語の先生を探しています"],
};
export const workplacePhrases = Object.values(workplace).flat();

// Parents, small groups and employers ask on someone else's behalf. General learners ask for practice or exam help.
const audiences: Record<string, string[]> = {
  en: ["English tutor for my son", "English tutor for my daughter", "English classes for my child",
    "English classes for a small group", "English training for our employees", "business English trainer for our team",
    "need someone to practice English with", "how can I improve my spoken English", "need help with PTE speaking",
    "OET writing help", "TOEFL speaking help", "Duolingo English Test help"],
  es: ["busco profesor de inglés para mi hijo", "clases de inglés para mi hija", "clases de inglés para un grupo pequeño",
    "capacitación de inglés para empleados"],
  pt: ["procuro aula de inglês para criança", "professor de inglês para meu filho", "aulas de inglês para grupo pequeno",
    "formação em inglês para colaboradores"],
  fr: ["cours d’anglais pour mon fils", "prof d’anglais pour ma fille", "formation en anglais pour nos salariés"],
  de: ["Englischnachhilfe für meine Tochter", "Englischnachhilfe für meinen Sohn", "Englischkurs für Mitarbeiter"],
  it: ["insegnante di inglese per mio figlio", "corso di inglese per dipendenti"],
  pl: ["korepetytor angielskiego dla dziecka", "angielski dla pracowników"],
  ar: ["dars inglizi", "مدرس انجليزي لابني", "دورة انجليزي للموظفين"],
  hi: ["बच्चे के लिए इंग्लिश ट्यूटर चाहिए", "बेटी के लिए इंग्लिश ट्यूशन"],
  ur: ["انگریزی ٹیوٹر چاہیے بچے کے لیے", "بچوں کے لیے انگلش ٹیوشن"],
  tr: ["çocuğum için İngilizce öğretmeni arıyorum", "çalışanlar için İngilizce eğitimi"],
  ru: ["репетитор по английскому для ребенка", "английский для сотрудников"],
  ko: ["아이 영어 과외 구해요", "직원 영어 교육"],
  zh: ["英语家教 孩子", "企业英语培训"],
  ja: ["子供 英会話 探しています", "社員 英語研修"],
  vi: ["gia sư tiếng Anh cho con", "tiếng Anh cho nhân viên"],
  id: ["les bahasa inggris anak", "kursus bahasa Inggris untuk karyawan"],
};

export const learnerQueries = Object.entries(requests).flatMap(([lang, [goal, tutor, lessons]]) =>
  [goal, tutor, tutor + " WhatsApp", tutor + " gmail.com", lessons + " online", ...preparation[lang]]
    .map(phrase => ({ lang, phrase }))).concat([
  { lang: "hi", phrase: "mujhe English seekhni hai" },
  { lang: "ur", phrase: "English tutor chahiye" },
  { lang: "ur", phrase: "angrezi seekhni hai" },
  { lang: "en", phrase: "practice English with me" },
  { lang: "en", phrase: "need to improve my English" },
  { lang: "en", phrase: "seeking English speaking partner" },
  { lang: "en", phrase: "anyone help me with English" },
  { lang: "en", phrase: "recommend an English tutor" },
  { lang: "en", phrase: "need an English tutor" },
  { lang: "es", phrase: "alguien me ayuda con el inglés" },
  { lang: "pt", phrase: "alguém para praticar inglês comigo" },
  { lang: "it", phrase: "cerco qualcuno per parlare in inglese" },
  { lang: "ar", phrase: "أبحث عن شريك لممارسة الإنجليزية" },
  { lang: "en", phrase: "English speaking partner WhatsApp" },
]);
for (const [lang, phrase] of Object.entries(practice))
  learnerQueries.push({ lang, phrase });
for (const [lang, terms] of Object.entries(workplace))
  for (const phrase of terms) learnerQueries.push({ lang, phrase });
for (const [lang, terms] of Object.entries(audiences))
  for (const phrase of terms) learnerQueries.push({ lang, phrase });

// Learners also ask for a course or an app, not only a teacher. The added languages carry theirs in europe.ts.
const wants: Record<string, string[]> = {
  en: ["English course online", "app to learn English"], es: ["curso de inglés online", "plataforma para aprender inglés"],
  pt: ["curso de inglês online", "plataforma para aprender inglês"],
  fr: ["formation en anglais en ligne", "application pour apprendre l’anglais"], de: ["App zum Englischlernen"],
  it: ["corso di inglese online", "app per imparare l'inglese"], nl: ["cursus Engels online", "app om Engels te leren"],
  pl: ["aplikacja do nauki angielskiego"], ar: ["كورس انجليزي اونلاين", "تطبيق لتعلم الانجليزية"],
  hi: ["इंग्लिश कोर्स ऑनलाइन", "अंग्रेजी सीखने के लिए ऐप"], ur: ["انگلش کورس آن لائن", "انگریزی سیکھنے کی ایپ"],
  bn: ["ইংরেজি কোর্স অনলাইন", "ইংরেজি শেখার অ্যাপ"], ta: ["ஸ்போக்கன் இங்கிலீஷ் கோர்ஸ்", "ஆங்கிலம் கற்க ஆப்"],
  te: ["స్పోకెన్ ఇంగ్లీష్ కోర్సు", "ఇంగ్లీష్ నేర్చుకోవడానికి యాప్"], tr: ["İngilizce öğrenme uygulaması"],
  fa: ["دوره آنلاین زبان انگلیسی", "اپلیکیشن یادگیری زبان انگلیسی"],
  ru: ["курсы английского онлайн", "приложение для изучения английского"],
  uk: ["курси англійської онлайн", "застосунок для вивчення англійської"], zh: ["学英语APP推荐"],
  ja: ["英会話教室を探しています", "英語学習アプリ おすすめ"], ko: ["영어 강의 추천", "영어 공부 앱 추천"],
  vi: ["khóa học tiếng Anh online", "app học tiếng Anh"], th: ["คอร์สเรียนภาษาอังกฤษออนไลน์", "แอปเรียนภาษาอังกฤษ"],
  id: ["aplikasi belajar bahasa Inggris"],
};
for (const [lang, terms] of Object.entries(wants))
  for (const phrase of terms) learnerQueries.push({ lang, phrase });

for (const { seed: [lang, , prefix, , tutor], exam, wants } of european) {
  for (const phrase of [exam, exam.replace("IELTS", "TOEFL"),
    prefix + " " + tutor + " WhatsApp", prefix + " " + tutor + " gmail.com", ...wants]) {
    learnerQueries.push({ lang, phrase });
  }
}

export const learnerTags = [
  ["es", "aprenderingles"], ["pt", "inglesonline"], ["fr", "apprendrelanglais"],
  ["de", "englischlernen"], ["ja", "英語学習"], ["ja", "英会話"],
  ["ko", "영어공부"], ["zh", "学英语"], ["ru", "английский"],
  ["tr", "ingilizce"], ["ar", "تعلم_الانجليزية"], ["id", "belajarbahasainggris"],
  ["en", "ieltsspeaking"], ["en", "ieltswriting"], ["en", "toeflprep"],
  ["en", "oetpreparation"], ["en", "ptepreparation"], ["en", "celpipprep"],
  ["es", "preparacionielts"], ["es", "inglesparaeltrabajo"],
  ["pt", "preparacaotoefl"], ["pt", "inglesparanegocios"],
  ["it", "preparazioneielts"], ["it", "imparareinglese"],
  ["ar", "التحضير_للايلتس"], ["ar", "تعلم_الانجليزي"],
  ["fr", "preparationtoeic"], ["de", "englischsprechen"],
  ["zh", "雅思口语"], ["ja", "TOEIC勉強中"], ["ko", "토플공부"],
].map(([lang, phrase]) => ({lang, phrase}));
