import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../src/intent.ts";
import { DAY_MS } from "../src/freshness.ts";
import { learnerQueries, workplacePhrases } from "../src/searches.ts";

// SYNTHETIC requests, deliberately separate from the frozen holdouts.
const now = Date.parse("2026-12-19T13:58:00Z");
const interview = "Can anyone help me prepare for a job interview in English?";
test("SYNTHETIC workplace search wording describes achievable services in each planned language", () => {
  const goals = new Map<string, Set<string>>();
  assert.equal(new Set(workplacePhrases).size, 26);
  for (const text of workplacePhrases) {
    const expected = learnerQueries.find(q => q.phrase === text);
    assert.ok(expected);
    const result = classify({ text, synthetic: true });
    assert.equal(result.lang, expected.lang, text);
    assert.equal(result.qualified, true, text);
    const services = goals.get(expected.lang) ?? new Set<string>();
    services.add(result.need + "/" + result.service);
    goals.set(expected.lang, services);
  }
  assert.equal(goals.size, 12);
  for (const [lang, services] of goals)
    assert.deepEqual(services, new Set(["Presentations/coaching", "Workplace communication/professional"]), lang);
});

test("SYNTHETIC one learner rehearsing a team meeting differs from employer-sponsored training", () => {
  for (const text of [
    "Could someone help me rehearse my team meeting in English?",
    "I need English lessons for my team's meetings.",
  ]) {
    const result = classify({ text, synthetic: true });
    assert.equal(result.qualified, true, text);
    assert.equal(result.need, "Meetings");
    assert.equal(result.service, "professional");
  }
  for (const text of [
    "We need English training for our staff.",
    "My team needs English training for team meetings.",
    "We need English lessons for our employees.",
  ]) assert.equal(classify({ text, synthetic: true }).service, "corporate", text);
});

test("SYNTHETIC translation jobs, finished slides, tutoring ads and past events are not training requests", () => {
  for (const text of [
    "I need someone to translate my presentation into English.",
    "I need help translating my presentation into English.",
    "We need a translator for our English presentation.",
    "We need someone to deliver the presentation in English.",
    "I need a presentation in English for my team meeting.",
    "I need an English presentation for tomorrow.",
    "Does anyone have a template for an English presentation?",
    "I can help you improve your English for presentations.",
    "Necesito traducir al inglés mi presentación de trabajo.",
    "Preciso de tradução para o inglês da apresentação.",
    "Devo fare una presentazione in inglese.",
    "أبحث عن مترجم للعرض التقديمي إلى الإنجليزية.",
    "Je propose des cours d’anglais pour vos présentations.",
    "Ich brauche eine Übersetzung meiner Präsentation ins Englische.",
    "Sunum için İngilizce tercüman arıyorum.",
    "प्रेजेंटेशन का इंग्लिश अनुवाद चाहिए।",
    "پریزنٹیشن کا انگلش ترجمہ چاہیے۔",
    "想找英语老师帮我练习演讲。已经找到了。",
    "英語の先生を探していました。プレゼンは終わりました。",
  ]) {
    const result = classify({ text, synthetic: true });
    assert.equal(result.qualified, false, text);
    assert.equal(result.service, null, text);
  }
  const text = "I need someone to translate my slides into English. I also need an English tutor for presentations.";
  assert.equal(classify({ text, synthetic: true }).service, "coaching");
});

test("SYNTHETIC direct first-person coaching asks identify English and the workplace goal together", () => {
  for (const [lang, need, text] of [
    ["en", "Interviews", interview],
    ["en", "Interviews", "Who can help me practise answering interview questions in English?"],
    ["en", "Interviews", "Can someone help me prepare for my English interview?"],
    ["en", "Presentations", "Could someone coach me for an English presentation?"],
    ["en", "Presentations", "I’d like to rehearse my presentation in English with a tutor."],
    ["en", "Presentations", "Can someone help me practice public speaking in English?"],
    ["en", "Presentations", "Could someone teach me to present in English?"],
    ["en", "Presentations", "I need help presenting in English."],
    ["en", "Meetings", "Could you help me rehearse a client meeting in English?"],
    ["es", "Interviews", "¿Alguien me puede ayudar a practicar una entrevista de trabajo en inglés?"],
    ["pt", "Presentations", "Alguém pode me ajudar a ensaiar uma apresentação em inglês?"],
    ["fr", "Interviews", "Quelqu’un peut-il m’aider à me préparer pour un entretien d’embauche en anglais ?"],
    ["it", "Interviews", "Qualcuno può aiutarmi a simulare un colloquio di lavoro in inglese?"],
    ["ar", "Interviews", "هل يعرف أحد مدرس إنجليزي لمقابلة عمل؟"],
    ["ar", "Interviews", "كيف أستعد للمقابلة باللغة الإنجليزية؟"],
    ["ar", "Presentations", "من يستطيع مساعدتي في التدرب على عرض تقديمي بالإنجليزية؟"],
    ["ar", "Meetings", "هل يمكن لأحد مساعدتي في التحضير لاجتماع عمل بالإنجليزية؟"],
  ]) {
    const result = classify({ text, synthetic: true });
    assert.equal(result.lang, lang, text);
    assert.equal(result.qualified, true, text);
    assert.equal(result.need, need, text);
    assert.equal(result.service, need === "Meetings" ? "professional" : "coaching", text);
    assert.ok(result.matched, text);
  }
});

test("SYNTHETIC coaching rules reject unrelated tasks, peers, quotes, pitches and refusals", () => {
  for (const text of [
    "Could someone help me translate my presentation into English?",
    "Can anyone help me prepare a presentation in English?",
    "Could someone help me prepare for my interview? I already speak English.",
    "Could someone help me prepare for a job interview in French? English later.",
    "Can someone help him rehearse his presentation in English?",
    "Does anyone want to practice interviews in English with me?",
    "Can someone help me practice interviews in English? No tutors please.",
    "Could someone help me rehearse my presentation in English? Join our webinar.",
    "Example: “Can anyone help me prepare for a job interview in English?”",
    interview + " Do not contact me.",
    interview + " I offer classes for professionals.",
    "¿Quién me ayuda a traducir una presentación al inglés?",
    "Alguém pode me ajudar a escrever uma apresentação em inglês?",
    "Qualcuno può aiutarmi a tradurre una presentazione in inglese?",
    "هل يعرف أحد مدرس إنجليزي للعمل في مدرستنا؟",
    "هل يعرف أحد مدرس إنجليزي للتوظيف؟",
    "هل يمكن لأحد مساعدتي في ترجمة عرض تقديمي بالإنجليزية؟",
    "من يساعدني في التدرب على عرض تقديمي بالإنجليزية؟ لا تراسلوني",
  ]) {
    const result = classify({ text, synthetic: true });
    assert.equal(result.qualified, false, text);
    assert.equal(result.service, null, text);
  }
});

test("SYNTHETIC English tutor recommendations alone do not establish workplace fit", () => {
  const result = classify({ synthetic: true, text: "هل يعرف أحد مدرس لغة إنجليزية للمبتدئين؟" });
  assert.equal(result.qualified, true);
  assert.equal(result.service, "general");
});

test("SYNTHETIC coaching retains source age boundaries, unknown dates and existing thresholds", () => {
  for (const [source, days] of [["mastodon", 7], ["exa", 14]] as const) {
    const decision = (age?: number) => classify({
      text: interview, synthetic: true,
      published: age === undefined ? undefined : new Date(now - age).toISOString(),
    }, false, 50, undefined, now, source);
    assert.equal(decision(days * DAY_MS - 1).qualified, true);
    assert.equal(decision(days * DAY_MS).qualified, true);
    assert.equal(decision(days * DAY_MS + 1).qualified, false);
    assert.equal(decision(-1).qualified, false);
    assert.equal(decision().qualified, false);
  }
  assert.equal(classify({ text: interview, synthetic: true }, false, 95).qualified, false);
});
