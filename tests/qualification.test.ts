import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, social } from "../src/adapters.ts";
import { classify, itemSchema } from "../src/intent.ts";

const now = Date.parse("2026-12-17T10:23:45.000Z");
const day = 86_400_000;
const request = { synthetic: true, text: "I need an English tutor for work." };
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
