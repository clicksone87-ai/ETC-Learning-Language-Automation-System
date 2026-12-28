import { europeanRequest } from "./europe.ts";

// Exam names alone appear in job ads and results. Require a request for preparation near the exam.
const exam = /(?<![a-z0-9])(?:ielts|toefl|toeic|oet|pte(?!\s+ltd)|celpip|aptis|linguaskill|languagecert|duolingo english test|cambridge (?:english|first|advanced|proficiency|b2|c1|c2|fce|cae|cpe)|(?:b2|c1|c2) (?:de |di |da |do )?cambridge|b2 first|c1 advanced|c2 proficiency|(?:professional )?english (?:language |proficiency )?(?:exam|test)s?|(?:examen|exame|certificado|certificazione|esame) (?:de |di |d')?inglese?)(?![a-z0-9])|ايلتس|ایلتس|ستيب (?:ال)?انجليزي|اختبار (?:ال)?(?:لغة )?(?:ال)?انجليزي|توفل|雅思|托福|アイエルツ|トイック|아이엘츠|토플|토익|আইইএলটিএস/i;

function normalize(text: string) {
  return text.normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f\u064b-\u065f\u093cـ]/g, "")
    .replace(/ı/g, "i").replace(/[’‘]/g, "'").normalize("NFC")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/#(?:preparacion|preparacao|preparazione|preparation)?(ielts|toefl|oet|pte|celpip)(?:speaking|writing|prep|preparation)?\b/g, "$1");
}

export function mentionsEnglishExam(text: string) {
  return exam.test(normalize(text));
}

// A score report, appointment or admission question does not request preparation.
// Check one sentence at a time so a separate request for a tutor can still count.
export function examAdministration(sentence: string) {
  if (!exam.test(sentence)) return false;
  return /\b(?:registr(?:ation|ar)|register(?:ing)?|reschedul\w*|book(?:ed|ing)? (?:a |the |my )?(?:ielts|toefl|pte|oet|test|exam)|appointments?|slots?|deadlines?|refunds?|certificates?|transcripts?|score reports?|results?|score release|exam fees?|test fees?|test dates?|exam dates?|admissions?|scholarships?|eligibility|requirements?|minimum (?:band|score)|accepted by|validity|valid for|expir\w*|recheck\w*|remark\w*|eor|test (?:centres?|centers?|venues?|locations?)|when (?:do|will|can) .{0,25}(?:arrive|receive|get|come out)|where (?:can|do) i (?:take|sit|give)|where to (?:take|sit|give))\b/.test(sentence) ||
    (/\b(?:score|scores|band)\b/.test(sentence) && !/\b(?:improv\w*|increas\w*|boost\w*|tutor\w*|coach\w*|teacher\w*|practi[cs]\w*|lessons?|prepar\w*|train\w*|courses?|study partners?|speaking partners?)\b/.test(sentence)) ||
    /\b(?:resultados?|inscripcion|inscricao|matricula|admissao|admision|risultati|iscrizione|inscription|resultats?)\b|نتيجة|نتائج|التسجيل|成绩查询|考试报名/.test(sentence);
}

// Pick the language from the requester's words, never the exam, place or query.
const requests: [string, RegExp, RegExp][] = [
  ["es", /\b(?:necesito|necesitamos|busco|buscamos|estoy buscando|quiero|quisiera|me gustaria|me (?:pueden|podrian) recomendar|me recomiendan|alguien (?:me )?(?:recomienda|puede|conoce)|como (?:me )?puedo)\b/, /\b(?:profesora?|profe|tutora?|clases?|cursos?|companero|companera|ayuda|ayudarme|prepar\w*|practicar|estudiar|entrenar)\b/],
  ["pt", /\b(?:preciso|precisamos|procuro|procuramos|(?:es)?tou? (?:procurando|buscando)|quero|queria|gostaria|alguem (?:me )?(?:indica|recomenda|conhece|pode)|como (?:eu )?posso)\b/, /\b(?:professora?|prof|tutora?|aulas?|cursos?|parceir[oa]|ajuda|ajudar|prepar\w*|praticar|treinar|estudar)\b/],
  ["it", /\b(?:cerco|cerchiamo|sto cercando|vorrei|voglio|ho bisogno|mi serve|qualcuno (?:mi )?(?:puo|conosce|consiglia)|come posso)\b/, /\b(?:insegnante|professor\w*|tutor|lezioni|ripetizioni|corso|aiuto|aiutarmi|prepar\w*|esercitarmi|studiare)\b/],
  ["ar", /احتاج|ابحث|اريد|عايز|عاوز|محتاج|ابغي|ابغى|ابي |ادور|بدي|بغيت|نحب|حاب |(?:حد|احد|مين|منو) (?:يعرف|يرشح|ينصح|يساعد)|كيف (?:اقدر|استعد|اتحضر)/, /مدرس|معلم|استاذ|مدرب|كورس|دورة|حصص|دروس|شريك|تدريب|اتدرب|استعد|استعداد|اتحضر|تحضير|احضر|اجهز|مساعدة|يساعدني/],
  ["fr", /\b(?:je cherche|je recherche|je voudrais|je veux|(?:j'ai )?besoin d'aide|j'ai besoin|quelqu'un (?:peut|pourrait|connait)|comment (?:puis-je|je peux))\b/, /\b(?:prof(?:esseur)?|tuteur|cours|formation|aide|aider|prepar\w*|entrainer|pratiquer|partenaire)\b/],
  ["de", /\b(?:ich (?:suche|brauche|mochte|will)|suche|kann (?:mir )?jemand|wie kann ich)\b/, /lehrer|nachhilfe|kurs|trainer|vorbereit|uben|hilfe|lernpartner/],
  ["nl", /\b(?:ik (?:zoek|wil|heb .{1,45}nodig)|wie kan|kan iemand|hoe kan ik)\b/, /\b(?:docent|leraar|bijles|cursus|hulp|voorbereiden|oefenen|studiepartner)\b/],
  ["pl", /\b(?:szukam|potrzebuje|chce|ktos poleci|czy ktos|jak moge)\b/, /korepetytor|korepetycj|nauczyciel|lekcj|kurs|pomoc|przygotow|cwiczyc/],
  ["ru", /ищу|мне нуж|нужен|нужна|хочу|посоветуите|кто (?:может|знает)|как мне/, /репетитор|преподавател|курс|помо[щч]|подготов|заняти|партнер/],
  ["uk", /шукаю|мені потріб|потрібен|потрібна|хочу|порадьте|хто (?:може|знає)|як мені/, /репетитор|вчител|курс|допомо|підгот|занят|партнер/],
  ["tr", /ariyorum|istiyorum|ihtiyacim|onerir misiniz|nasil/, /ogretmen|kurs|ders|yardim|hazirlan|calismak/],
  ["ur", /مجھے|ہمیں|چاہیے|چاہتا|چاہتی|ضرورت|کوئی/, /تیاری|ٹیچر|استاد|کلاس|کورس|مدد|مشق/],
  ["hi", /मुझे|हमें|चाहिए|चाहता|चाहती|जरूरत|कोई/, /तैयारी|टीचर|शिक्षक|क्लास|कोर्स|मदद|अभ्यास/],
  ["bn", /আমার|চাই|দরকার|খুঁজছি|কেউ/, /প্রস্তুতি|শিক্ষক|টিচার|কোর্স|ক্লাস|সাহায্য|অনুশীলন/],
  ["ta", /வேண்டும்|தேவை|யாராவது/, /தயார|ஆசிரியர்|வகுப்பு|பயிற்சி|உதவி/],
  ["te", /కావాలి|ఎవరైనా|అవసరం/, /సిద్ధ|టీచర్|ట్యూటర్|క్లాస్|శిక్షణ|సహాయం/],
  ["fa", /می[‌ ]?خوا|دنبال|نیاز|کسی/, /استاد|معلم|کلاس|دوره|اماد|کمک|تمرین/],
  ["zh", /我想|想找|需要|求推荐|請推薦|有人可以|怎么|如何/, /备考|備考|准备|準備|老师|老師|家教|培训|课程|課程|搭子|陪练|陪練|练习|練習/],
  ["ja", /探して|たい|手伝ってほしい|おすすめ|教えてください|必要/, /対策|準備|先生|講師|教室|レッスン|練習|勉強/],
  ["ko", /찾고|구합니다|구해요|찾습니다|추천해|싶어요|필요/, /준비|선생님|학원|과외|수업|연습|공부/],
  ["vi", /\b(?:(?:minh|toi) (?:can|muon|tim|đang tim)|can tim|ai (?:biet|gioi thieu))\b/, /\b(?:on thi|luyen thi|luyen|gia su|giao vien|lop|khoa hoc|hoc)\b/],
  ["th", /อยาก|ต้องการ|กำลังหา|หาครู|ช่วยแนะนำ/, /เตรียม|ครู|ติว|คอร์ส|ฝึก|เรียน/],
  ["id", /\b(?:butuh|ingin|mencari|cari|ada yang)\b/, /\b(?:persiapan|mempersiapkan|kursus|guru|les|belajar|latihan|tutor)\b/],
  // Shared Roman Hindi/Urdu wording defaults to hi, as in romanLanguage.
  ["ur", /\b(?:mujhy|mujha[ey]|humain|darkar|chahye|rehnumai)\b/, /\b(?:tutor|ustaad|teacher|classes|ta[iy]{1,2}ari|madad|partner|practice)\b/],
  ["hi", /\b(?:cha+h?i?y?e|chahte?|chaht[ai]|karni hai|koi (?:hai|bata))\b/, /\b(?:tutor|teacher|classes|ta[iy]{1,2}ari|madad|partner|practice)\b/],
  ["en", /\b(?:(?:i|we)(?:'m|'re| am| are)? (?:need|want|would like|looking for|seeking)|i'd like|how (?:do|can|should) i|(?:can|could|would) (?:someone|anyone|you) (?:help me|recommend|suggest|coach me|teach me)|anyone (?:know|recommend|up for)|any recommendations for|who can help me)\b|^(?:looking for|lf|seeking|need)\b/, /\b(?:tutors?|teachers?|instructors?|coaches|coach(?:ing)?|lessons?|classes|class|courses?|training|study partners?|speaking partners?|practice partners?|study group|prep(?:aration|are|aring)?|practi[cs](?:e|ing)|study|someone to (?:help|teach|coach)|help (?:me )?(?:with|for)|feedback on|improve (?:my )?(?:speaking|writing|listening|reading))\b/],
];

const exclusions = [
  /\b(?:jobs? (?:as|teaching|vacanc\w*)|(?:find|seeking|looking for|need|want) (?:an? |new |more )?(?:job|employment|work as|(?:ielts|toefl|pte|oet) (?:students|pupils))|to work (?:at|in|for) (?:our|a|an)|scholarship|tutoring jobs?|vacantes?|trabajo (?:de|como)|emprego (?:de|como)|lavoro (?:da|come)|vaga de|puesto de|busco estudiantes|cerco studenti|procuro alunos)\b/,
  /وظيفة|وظيفه|شغل (?:ك)?(?:مدرس|معلم)|مطلوب (?:مدرس|معلم)|فرصة عمل|للعمل (?:في|ب)/,
  /\b(?:need|want|looking for|seeking) (?:a |an )?(?:tutor|teacher|coach|instructor) (?:for|in) (?:maths?|accounting|science|physics|french|spanish|german)\b/,
  /\b(?:hiring|recruiting|teaching position|looking for clients|study abroad consultancy|our academy|i am an? (?:certified )?(?:ielts|oet|toefl|pte|toeic) (?:tutor|coach|teacher)|i'm an? (?:certified )?(?:ielts|oet|toefl|pte|toeic) (?:tutor|coach|teacher)|we are looking for (?:qualified |experienced )?(?:ielts|toefl|pte|oet) (?:teachers|tutors|coaches)|vacancy|vacancies|salary|apply now|position|(?:teacher|teaching|tutor|coaching) jobs?|for our (?:school|academy|center)|to join our|students wanted|(?:looking for|need) (?:new |more )?students|i teach|(?:i|we) offer|can help you|our courses?|join (?:my|our)|register now|discount|dm (?:me )?for|book now|limited seats|free trial|sign up|are you looking|do you need|you need|are you seeking)\b/,
  /\b(?:no longer|not looking|i do not want|need to sell|i sell|look no further|book your|didn'?t need|don't want|i was looking|found a tutor|found an? (?:ielts|oet|toefl) tutor|don'?t (?:need|want)|do not (?:need|want)|already found|used to|just kidding|just joking|sarcasm|if i|why do i|example sentence|how to say|i passed|passed my|registration|register|reschedule|cancel|refund|test (?:date|center|centre)|score report|band descriptor|for my students|for my pupils|results?|certificate|exam (?:date|fee|centre|center)|study materials?|practice (?:books?|papers?)|leaked|answers?|cheat|proxy|without exam|take (?:the )?(?:test|exam) for me)\b/,
  /\b(?:no (?:busco|necesito|quiero)|soy (?:profesora?|tutora?)|ofrezco|doy clases|inscribete|alumnos|ya encontre|nao (?:quero|preciso|procuro)|sou (?:professora?|tutora?)|dou aulas|ofereco|vagas|alunos|ja encontrei|non (?:cerco|voglio)|non ho bisogno|nao (?:es)?tou? (?:procurando|buscando)|nao gostaria|no estoy buscando|sono un insegnante|offro|iscriviti|je propose|je donne|ne cherche (?:pas|plus)|pas besoin|non mi serve|kein\w*|nie szukam|hay vacantes)\b/,
  /لا (?:احتاج|ابحث|اريد)|مش (?:عايز|محتاج)|للتسجيل|احجز الان|للحجز|نقدم|اعطي دروس|مدرسين للعمل|بدون اختبار|تسريب|غير مطلوب|نہیں چاہیے|نہیں چاہتا|نہیں چاہتی|नहीं चाहिए|नौकरी|नही चाहिए|не (?:хочу|ищу|шукаю)|не потріб|招聘|招生|不需要|不想|講師募集|수강생 모집|chahiye nahi|nahi chahiye|nahi karni|nahin chahiye|tidak mencari/,
];

export function examRequest(text: string): { lang: string; matched: string } | undefined {
  const t = normalize(text);
  if (!exam.test(t)) return;
  const content = t.split(/[.!?。！？؟۔।;\n]/u).filter(sentence => !examAdministration(sentence)).join(". ");
  if (exclusions.some(rule => rule.test(content))) return;
  for (const part of t.split(/[.!?。！？؟۔।;\n]/u)) {
    const sentence = part.trim();
    if (examAdministration(sentence)) continue;
    // Generic rhetorical headlines are common in tutor advertisements.
    if (/^(?:need|looking for|lf|seeking)\b/.test(sentence) && t.includes(sentence + "?")) continue;
    const match = exam.exec(sentence);
    if (!match) continue;
    const near = sentence.slice(Math.max(0, match.index - 65), match.index + match[0].length + 65);
    const native = europeanRequest(near, true);
    if (native) return { lang: native.lang, matched: match[0] };
    for (const [lang, request, goal] of requests) {
      if (request.test(near) && goal.test(near)) return { lang, matched: match[0] };
    }
  }
}
