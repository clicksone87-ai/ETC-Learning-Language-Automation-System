// SYNTHETIC recall regressions. Sentences are modelled on learner requests the
// classifier missed in a 48-hour replay, rewritten with invented details.
// Labels concern learning intent only, never permission to contact.
import assert from "node:assert/strict";
import { test } from "node:test";
import { classify } from "../src/intent.ts";

const now = Date.UTC(2026, 11, 19);
const day = 86_400_000;
const post = (text: string, source = "bluesky") =>
  classify({ text, synthetic: true, published: new Date(now - day).toISOString() }, false, 50, undefined, now, source);

test("SYNTHETIC learner questions about where and how to learn English qualify", () => {
  for (const [lang, text] of [
    ["en", "Where can I learn English online without spending much?"],
    ["en", "Which app is best to improve my spoken English before my visa interview?"],
    ["en", "How can I get chances to speak English online apart from paid lessons?"],
    ["en", "If I wanted to learn basic English grammar for emails, what's the best book to start with?"],
    ["en", "Any good IELTS coaching centres near Gulberg?"],
    ["en", "Does anyone know a good PTE tutor in Melbourne?"],
    ["en", "Can you recommend an OET course for nurses?"],
    ["en", "Preparing for the Duolingo English Test next month. Can anyone help me?"],
    ["en", "My daughter needs help with English. Any tutors near Bandra?"],
    ["en", "Spoken English classes near me?"],
    ["en", "English tutor required for my 9 year old, Saturdays only."],
    ["en", "I'm practising my English writing, please correct my mistakes."],
    ["es", "¿Me recomiendan alguna academia de inglés en Arequipa?"],
    ["es", "¿Dónde puedo aprender inglés por las noches?"],
    ["tr", "İngilizce öğrenmek istiyorum, iyi bir kurs önerir misiniz?"],
    ["id", "Ada rekomendasi les bahasa Inggris di Surabaya?"],
    ["vi", "Có ai biết trung tâm tiếng Anh nào tốt ở Đà Nẵng không?"],
  ]) {
    const result = post(text);
    assert.equal(result.lang, lang, text);
    assert.equal(result.qualified, true, text);
  }
});

test("SYNTHETIC adverts, teachers, jobs, listicles and side questions stay unqualified", () => {
  for (const text of [
    "Where Can I Learn English Online? 7 Best Free Websites",
    "What is the best way to build English fluency with a daily speaking routine?",
    "Top 10 apps: where can I learn English for free?",
    "Where can I learn English online? You can start with our free trial class.",
    "If you want to improve your English, which app is best? Our app!",
    "Want to improve your English? Join our course today!",
    "Looking for an English tutor? I offer online lessons, DM me.",
    "English tutor required for our academy in Doha, apply now.",
    "Where can I find English teaching jobs in Busan?",
    "As a teacher, where can I find good English lesson plans?",
    "Which IELTS book should I recommend to my students?",
    "Any tips for teaching IELTS speaking to beginners?",
    "Does anyone know if IELTS results come out on Friday?",
    "Where can I take the IELTS test in Accra?",
    "I passed IELTS with help from my tutor. Can anyone recommend a visa agent?",
    "Does anyone know a good English speaking dentist in Porto?",
    "Could you suggest a hotel near my English classes?",
    "How can I translate this letter into English?",
    "Which app is best for learning Korean?",
    "If I needed an English tutor I'd just ask my mum lol",
    "Can someone help me practise English conversation? No tutors please.",
  ]) assert.equal(post(text).qualified, false, text);
});

test("SYNTHETIC recall rules keep web listings and dates out", () => {
  // A long undated web page with a question in its title is not a learner post.
  const page = "Where can I learn English online? | Guide # 12 best platforms compared. You can try our trial lesson.";
  assert.equal(classify({ text: page, synthetic: true }, false, 50, undefined, now, "tavily").qualified, false);
  // Freshness still applies to new question forms.
  const old = classify({ text: "Where can I learn English online for free?", synthetic: true,
    published: new Date(now - 8 * day).toISOString() }, false, 50, undefined, now, "bluesky");
  assert.equal(old.qualified, false);
  assert.match(old.reasons[0], /Published over 7 days ago/);
});
