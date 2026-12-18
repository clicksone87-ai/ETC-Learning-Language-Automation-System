import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, social } from "../src/adapters.ts";
import { classify, itemSchema } from "../src/intent.ts";
import { holdout } from "./intent-holdout.ts";
import { auditCases } from "./intent-audit.ts";

const now = Date.parse("2026-12-17T10:23:45.000Z");
const day = 86_400_000;
const request = { synthetic: true, text: "I need an English tutor for work." };
// The original holdout is now a regression set. Its labels predate tuning.
test("SYNTHETIC frozen multilingual requests and non-demand examples", () => {
  for (const { lang, text, demand } of holdout) {
    const result = classify({ synthetic: true, text });
    assert.equal(result.lang, lang, text);
    assert.equal(result.demand, demand, text);
    if (demand) assert.ok(result.matched, text);
    else assert.equal(result.score, 0, text);
  }
});

test("SYNTHETIC audit exclusions and nearby ads, gifts, jobs and completed searches", () => {
  const negatives = auditCases.filter((row) => !row.demand).map((row) => row.text);
  for (const text of [
    ...negatives,
    "Any recommendations for a farewell gift for my English teacher?",
    "¿Cómo se traduce «necesito clases de inglés» al francés?",
    "Je cherche un emploi de professeur d'anglais pour la rentrée.",
    "Wir suchen eine Englischlehrerin für unsere Schule.",
    "كنا نبحث عن مدرس لغة انجليزية ووجدنا مدرسا امس.",
    "انگلش سیکھنا چاہتے ہیں؟ ہماری اکیڈمی میں داخلہ لیں۔",
    "इंग्लिश सीखना चाहते हैं? हमारे बैच में जुड़िए।",
    "想学英语吗？快来参加我们的口语体验课！",
    "英語の先生へのプレゼントを探しています。",
    "영어 선생님은 이미 찾았어요. 새로운 교실을 찾고 있어요.",
    "Szukam pracy jako nauczyciel angielskiego w liceum.",
    "Cari guru bahasa Inggris? Daftar sekarang untuk kelas saya!",
    "อยากเรียนภาษาอังกฤษไหม ลงทะเบียนเรียนวันนี้",
  ]) {
    const result = classify({ synthetic: true, text });
    assert.equal(result.demand, false, text);
    assert.equal(result.score, 0, text);
  }
});

test("SYNTHETIC recommendations, group training and alternate spellings", () => {
  for (const [lang, text] of [
    ["en", "Any recommendations for an online English tutor?"],
    ["es", "Queremos aprender inglés desde cero."],
    ["pt", "Precisamos de aulas de inglês para três adultos."],
    ["fr", "On cherche des cours d'anglais pour toute l'équipe."],
    ["de", "Wir brauchen Englischkurse für unsere Schule."],
    ["ar", "نبحث عن دورة انجليزية لمجموعة صغيرة."],
    ["hi", "मुझे इंग्लिश का टीचर चाहिए।"],
    ["ur", "انگلش کا کورس درکار ہے۔"],
    ["id", "Kami perlu kursus bahasa Inggris malam hari."],
    ["pl", "Potrzebujemy szkolenia z angielskiego."],
  ]) {
    const result = classify({ synthetic: true, text });
    assert.equal(result.lang, lang, text);
    assert.equal(result.demand, true, text);
    assert.ok(result.matched, text);
  }
});

test("SYNTHETIC practice requests alone carry no workplace service match", () => {
  for (const text of [
    "Could anyone help us improve our spoken English?",
    "¿Quién nos puede ayudar a aprender inglés?",
    "Alguém pode recomendar aulas de inglês?",
    "Qui peut m’aider à travailler mon anglais ?",
    "Vorrei imparare l’inglese da zero.",
    "मुझे अंग्रेज़ी का अभ्यास करना है।",
    "مجھے انگریزی کی مشق کرنی ہے۔",
    "请推荐英语口语课，什么时候开课，怎么报名？",
    "Посоветуйте репетитора по английскому для начинающих.",
  ]) {
    const result = classify({ synthetic: true, text });
    assert.equal(result.demand, true, text);
    assert.equal(result.service, null, text);
  }
  const text = "Qui peut m’aider à travailler mon anglais pour le travail ?";
  assert.equal(classify({ synthetic: true, text }).service, "professional");
});

test("SYNTHETIC nearby requests for other services, negations and ads stay excluded", () => {
  for (const text of [
    "Who can help me translate my CV into English for a job?",
    "Can anyone help me fix my bike? I practise speaking English on the radio.",
    "¿Alguien me recomienda un guía que hable inglés para el trabajo?",
    "Alguém indica uma agência de tradução para inglês?",
    "Qui peut m’aider à imprimer un contrat en anglais pour le travail ?",
    "Ich suche keinen Englischkurs für meine Arbeit.",
    "Non vorrei migliorare il mio inglese, preferisco studiare greco.",
    "مين يقدر يساعدني في ترجمة إعلان العمل بالإنجليزي؟",
    "क्या आप अंग्रेज़ी सीखना चाहते हैं? हमारी कक्षा में शामिल हों।",
    "मुझे अंग्रेजी की प्रैक्टिस नहीं करनी है।",
    "ہمارے سکول کے لیے انگریزی کے استاد کی ضرورت ہے۔",
    "مجھے انگریزی کے استاد نے بلایا۔",
    "مجھے انگریزی نہیں سیکھنی ہے۔",
    "想学英语吗？现在报名参加我们的培训班。",
    "请推荐一位英语翻译，明天有工作会议。",
    "英会話スクールの講師を募集しています。仕事内容を教えてください。",
    "영어 회화 학원 강사 채용 공고를 추천해 주세요.",
    "İngilizcemi geliştirmek istemiyorum, başka bir dil öğreneceğim.",
    "Не хочу подтянуть разговорный английский.",
    "Mình không cần học tiếng Anh nữa.",
    "Nie chcę ćwiczyć mówienia po angielsku.",
  ]) {
    const result = classify({ synthetic: true, text });
    assert.equal(result.demand, false, text);
    assert.equal(result.score, 0, text);
  }
});

test("SYNTHETIC recruitment, directory and example sentences are not buyer evidence", () => {
  for (const text of [
    "I need an English teacher. A tutor can help you speak with confidence.",
    "Online English tutors for everyone. I need English lessons for work.",
    "英語の先生を探しています。正社員の募集です。",
    "Cómo aprender inglés para el trabajo. I want to improve my English at work.",
  ]) assert.equal(classify({ synthetic: true, text }).demand, false, text);
});
const at = (age: number) => ({
  ...request,
  published: new Date(now - age).toISOString(),
});

test("SYNTHETIC exact social and web boundaries use publication time", () => {
  for (const [sources, limit] of [
    [social, day],
    [["rss", "exa", "google", "manual"], 7 * day],
  ] as const) {
    for (const source of sources) {
      assert.equal(fresh(source, at(limit - 1), now), true, source);
      assert.equal(fresh(source, at(limit), now), true, source);
      assert.equal(fresh(source, at(limit + 1), now), false, source);
      assert.equal(fresh(source, at(-1), now), false, source);
      assert.equal(
        fresh(source, { ...request, published: "invalid" }, now),
        false,
        source,
      );
    }
  }
  const offset = { ...request, published: "2026-12-16T15:23:45+05:00" };
  for (const source of ["instagram", "ighashtags"]) {
    assert.equal(fresh(source, offset, now), true);
    assert.equal(fresh(source, offset, now + 1), false);
  }
});

test("SYNTHETIC missing dates are distinct from invalid dates", () => {
  for (const id of [...social, "rss", "jina", "contextdev", "crawl4ai"])
    assert.equal(fresh(id, request, now), false, id);
  for (const id of ["manual", "inbound", "owned", "google", "exa"])
    assert.equal(fresh(id, request, now), true, id);
});

test("SYNTHETIC classification reports the current age rule", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  assert.ok(classify(at(7 * day)).reasons.includes("Published within 7 days"));
  const expired = classify(at(7 * day + 1));
  assert.equal(expired.qualified, false);
  assert.ok(expired.reasons.includes("Published over 7 days ago"));
  for (const item of [at(-1), { ...request, published: "invalid" }]) {
    assert.equal(itemSchema.safeParse(item).success, false);
    assert.equal(classify(item).demand, false);
  }
});

test("SYNTHETIC multilingual learners qualify without a contact or country", () => {
  for (const [lang, text] of [
    ["en", "I need an English teacher for work. Please contact me."],
    ["en", "We need to improve our English for team meetings."],
    ["es", "Necesitamos clases de inglés para reuniones con clientes."],
    ["pt", "Procuro aulas de inglês para uma entrevista."],
    ["fr", "Nous cherchons un professeur d’anglais pour le travail."],
    ["de", "Ich suche einen Englischlehrer für die Arbeit."],
    ["ar", "أحتاج إلى مدرس لغة إنجليزية للعمل."],
    ["ur", "مجھے انگریزی استاد کی ضرورت ہے۔"],
    ["zh", "我需要商务英语培训。"],
  ]) {
    const result = classify({ text, synthetic: true });
    assert.equal(result.lang, lang, text);
    assert.equal(result.qualified, true, text);
  }
});

test("SYNTHETIC jokes, vacancies, teacher ads and negations are not requests", () => {
  for (const text of [
    "I need an English teacher. Just kidding!",
    "Need an English teacher. Contact me to book your first lesson.",
    "I need a Java course in English for my job.",
    "I need an English teacher for a full-time position at our school.",
    "We need an English teacher to join our academy.",
    "¿Necesitas clases de inglés? Soy profesora. Reserva hoy.",
    "Busco alumnos para mis clases de inglés.",
    "No busco clases de inglés.",
    "Não procuro um professor de inglês.",
    "Je n’ai pas besoin de cours d’anglais.",
    "Ich suche keinen Englischlehrer.",
    "لا أحتاج إلى مدرس لغة إنجليزية",
    "مجھے انگریزی استاد کی ضرورت نہیں ہے۔",
    "मुझे अंग्रेज़ी शिक्षक नहीं चाहिए।",
    "Не ищу преподавателя английского.",
    "我不需要英语老师。",
  ]) {
    const result = classify({ ...request, published: new Date().toISOString(), text });
    assert.equal(result.demand, false, text);
    assert.equal(result.score, 0, text);
  }
});

test("SYNTHETIC tutor listings stay separate from group requests", () => {
  for (const text of [
    "I'm looking for English teacher jobs.",
    "I need a job teaching English online.",
    "I am seeking a position as an English teacher.",
    "I am looking for language-teaching jobs as an English tutor.",
    "We need Japanese teachers to teach English-speaking students.",
    "Looking for a Japanese teacher for English speakers.",
    "英語の先生を探しています。英会話講師募集。",
    "英語の先生を探しています。求人情報、応募資格あり。",
    "I need an English teacher. English tutor directory and reviews.",
    "Looking for an English tutor. Browse our tutors and compare prices.",
    "I need an English teacher. I can help you improve your English.",
    "I need an English teacher. I’ll help you improve your spoken English.",
  ])
    assert.equal(classify({ text, synthetic: true }).demand, false, text);
  for (const text of [
    "We are looking for an English teacher to help a group of Japanese adults.",
    "I am looking for an English teacher for a small group of working adults.",
    "We need English coaching for our Japanese teachers.",
    "I need a Japanese teacher to help me improve my English.",
    "I need an English teacher to prepare for my job interview.",
    "英語の先生を探しています。仕事のための英語が必要です。",
  ])
    assert.equal(classify({ text, synthetic: true }).qualified, true, text);
});
