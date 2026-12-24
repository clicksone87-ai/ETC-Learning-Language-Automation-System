import assert from "node:assert/strict";
import { test } from "node:test";
import { canonical, classify, isGuardianRequest, itemSchema, selfIdentifiedMinor } from "../src/intent.ts";

const now = Date.UTC(2026, 11, 24, 10);
const day = 86_400_000;
const stamp = (delta: number) => new Date(now + delta).toISOString();
const learner = (text: string, source = "mastodon", age = 1, replyUntil?: string) =>
  classify({ text, synthetic: true, published: stamp(-age), replyUntil }, false, 50, undefined, now, source);

test("SYNTHETIC guardians can request lessons in their own language", () => {
  for (const [language, text] of [
    ["en", "I need English lessons for my 1-year-old child."],
    ["en", "My 7-year-old daughter needs an English tutor."],
    ["da", "Jeg søger en engelsklærer til min 16-årige datter."],
    ["hu", "Angoltanárt keresek gimnazista fiam számára."],
    ["es", "Mi hija necesita un profesor de inglés."],
    ["pt", "Procuro professora de inglês para minha filha."],
    ["fr", "Ma fille a besoin de cours d’anglais."],
    ["de", "Ich suche Englischnachhilfe für meine Tochter."],
    ["ar", "أبحث عن مدرس لغة إنجليزية لابني"],
    ["ur", "مجھے اپنی بیٹی کے لیے انگلش ٹیچر چاہیے۔"],
    ["hi", "मुझे अपनी बेटी के लिए अंग्रेजी का ट्यूटर चाहिए।"],
    ["zh", "我想给儿子找一位英语老师。"],
  ]) {
    const row = learner(text);
    assert.equal(row.qualified, true, text);
    assert.equal(row.lang, language, text);
    assert.equal(row.need, "Child lessons", text);
    assert.equal(row.service, "kids", text);
    assert.equal(selfIdentifiedMinor(text), false, text);
    assert.equal(isGuardianRequest(text), true, text);
  }
});

test("SYNTHETIC a teen asking for help cannot establish adult permission", () => {
  for (const text of [
    "I'm 15 and I need an English teacher.",
    "I'm seventeen and looking for an English tutor.",
    "I (16M) need an English tutor.",
    "I am in high school. I need an English tutor.",
    "I am a high school student. I want to learn English.",
    "Tengo 16 años. Busco profesor de inglés.",
    "Tenho 17 anos. Procuro aulas de inglês.",
  ]) {
    assert.equal(selfIdentifiedMinor(text), true, text);
    assert.equal(isGuardianRequest(text), false, text);
    assert.equal(learner(text).service, "kids", text);
  }
  assert.equal(isGuardianRequest("I'm 16. I need English lessons for my daughter."), false);
  assert.equal(isGuardianRequest("I need an English tutor for my niece."), false);
  assert.equal(isGuardianRequest("I need English lessons for my son. Contact him directly."), false);
  assert.equal(isGuardianRequest("I need English classes for my neighbor and his son."), false);
  assert.equal(isGuardianRequest("I want to learn English while my children are at school."), false);
  assert.equal(selfIdentifiedMinor("میری عمر ۱۵ سال ہے"), true);
  assert.equal(learner("I need an English tutor for my niece.").service, "kids");
  for (const text of [
    "I am 18. I need English lessons.",
    "I want to learn English while my children are at school.",
    "I am looking for an English tutor for my 21-year-old son.",
    "Looking for English classes for my student.",
  ]) {
    assert.equal(selfIdentifiedMinor(text), false, text);
    assert.equal(learner(text).service, "general", text);
  }
});

test("SYNTHETIC private group lessons, company training, workplace help and exams have separate services", () => {
  for (const [service, text] of [
    ["general", "We are a group of four friends looking for English classes."],
    ["general", "We are looking for a tutor for a small group of adults learning English."],
    ["corporate", "Our HR team wants English language training for our staff."],
    ["corporate", "Our office needs English training for new hires."],
    ["professional", "I need help with my English for team meetings."],
    ["coaching", "I need English lessons for a job interview."],
    ["general", "Please correct my English."],
    ["general", "Looking for an English speaking partner."],
    ["exams", "How do I prepare for the Duolingo English Test?"],
    ["exams", "I need help preparing for Cambridge C1 Advanced."],
    ["exams", "I need TOEIC lessons."],
  ]) {
    const result = learner(text);
    assert.equal(result.qualified, true, text);
    assert.equal(result.service, service, text);
    assert.ok(result.breakdown["Service match"] > 0, text);
  }
});
test("SYNTHETIC learner venues allow grammar questions while excluding chatter, ads, third languages and refusals", () => {
  for (const source of ["stackexchange", "wordreference"]) {
    for (const text of [
      "Which preposition should I use with this verb?",
      "Is this correct?",
      "What's the difference between 'where' and 'were'?",
      "Why do we use the present perfect here?",
      "Does this sound natural?",
    ]) {
      const result = learner(text, source);
      assert.equal(result.qualified, true, text);
      assert.equal(result.service, "general", text);
      assert.equal(result.need, "English questions", text);
    }
    assert.equal(learner("Is this correct?", "mastodon").qualified, false);
  }
  assert.equal(learner("Can you help me with English grammar?", "fbgroups").qualified, true);
  assert.equal(learner("Can anyone suggest an IELTS tutor?", "fbgroups").service, "exams");
  assert.equal(learner("I want to improve my English for a job interview.", "fbgroups").service, "coaching");
  for (const source of ["stackexchange", "wordreference", "fbgroups"]) {
    for (const text of [
      "How do I use my phone?",
      "How do I correct a billing error?",
      "Can someone help me with French grammar?",
      "Can someone translate my essay into Spanish?",
      "What do you think about my cat?",
      "Is this phrase correct? https://example.invalid/shop",
      "How do I become an English tutor?",
      "I am an English tutor. Need lessons?",
      "Admissions open. Need help with English?",
      "I'm hiring an English teacher. Where should I advertise?",
      "I need an English teacher. Do not contact me.",
      "I don't need English lessons. Any work?",
      "Which words are wrong? Just kidding!",
      "My son needs piano lessons at his English school.",
    ]) assert.equal(learner(text, source).qualified, false, text);
  }
  for (const text of [
    "What is your favorite English word?",
    "Please help me with a visa. My IELTS certificate expired.",
    "Does anyone want to buy IELTS answers?",
    "Anyone got a high score in IELTS?",
    "Fill in the blanks with the correct English word. Please comment your answers!",
  ]) assert.equal(learner(text, "fbgroups").qualified, false, text);
});

test("SYNTHETIC open English training notices identify the training subject and enforce the deadline", () => {
  const tender = "Delivery of English language training for staff";
  for (const [language, text] of [
    ["en", tender],
    ["es", "Cursos de inglés para empresas"],
    ["pt", "Formação de inglês para os funcionários"],
    ["fr", "Formation en anglais pour les employés"],
    ["de", "Englischkurse für Mitarbeiter"],
    ["it", "Corso di lingua inglese"],
    ["pl", "Kurs języka angielskiego dla pracowników"],
    ["nl", "Taaltraining Engels voor medewerkers"],
    ["en", "Provision of foreign language courses including English and French."],
  ]) {
    const row = learner(text, "tenders", 1, stamp(1));
    assert.equal(row.qualified, true, text);
    assert.equal(row.need, "Team training", text);
    assert.equal(row.service, "corporate", text);
    assert.equal(row.lang, language, text);
  }
  for (const text of [
    "Award notice: English language training contract awarded to a company.",
    "English language training cancelled.",
    "Planned tender: English language courses.",
    "French language training for English speakers.",
    "English translation for language courses.",
    "French language training. Language of tender: English.",
    "Teacher recruitment for English language training. Apply now!",
    "Tender language: English. Training for computer software.",
    "I offer English training for your team.",
  ]) assert.equal(learner(text, "tenders", 1, stamp(1)).qualified, false, text);
  for (const deadline of [undefined, stamp(0), stamp(-1), "invalid"])
    assert.equal(learner(tender, "tenders", 1, deadline).qualified, false, deadline);
  assert.equal(itemSchema.safeParse({ text: tender, buyerEmail: "invalid" }).success, false);
  assert.equal(itemSchema.safeParse({ text: tender, buyerEmail: "tenders@example.invalid" }).success, true);
  assert.equal(itemSchema.safeParse({ text: tender, replyUntil: "invalid" }).success, false);
  assert.equal(itemSchema.safeParse({ text: tender, replyUntil: "2026-12-25T10:00:00+05:00" }).success, true);
});

test("SYNTHETIC family requests age out at seven social or fourteen web days with no URL duplication", () => {
  const text = "My daughter needs an English tutor.";
  for (const [source, former, limit] of [["mastodon", 1, 7], ["rss", 7, 14]] as const) {
    for (const delta of [-1, 0, 1]) {
      assert.equal(learner(text, source, former * day + delta).qualified, true);
      assert.equal(learner(text, source, limit * day + delta).qualified, delta <= 0);
    }
    assert.equal(classify({ text, synthetic: true }, false, 50, undefined, now, source).qualified, false);
    assert.equal(learner(text, source, -1).qualified, false);
  }
  const post = "https://example.invalid/fixture?post=124";
  assert.equal(canonical(post), canonical(post + "&utm_medium=feed#mirror"));
});
