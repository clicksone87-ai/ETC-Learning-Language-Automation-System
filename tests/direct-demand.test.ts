import assert from "node:assert/strict";
import { test } from "node:test";
import { classify } from "../src/intent.ts";

const now = Date.UTC(2026, 11, 19);
const day = 86_400_000;
const request = (text: string, age = day) =>
  classify({ text, synthetic: true, published: new Date(now - age).toISOString() }, false, 50, undefined, now, "bluesky");

test("SYNTHETIC explicit learner questions and regional conversation requests", () => {
  for (const [lang, text] of [
    ["en", "Can someone help me improve my spoken English? Please contact me."],
    ["en", "I need help with my spoken English."],
    ["en", "Someone please help me improve my spoken English. Contact me."],
    ["en", "Can anyone practise English with me? Contact me."],
    ["en", "I've been trying to find an English speaking partner. DM me."],
    ["en", "Looking for an English tutor. Contact me on WhatsApp."],
    ["es", "Estoy buscando un profesor de inglés. Escríbeme."],
    ["es", "Busco alguien con quien practicar inglés."],
    ["es", "Necesito un tutor de IELTS. Contact me."],
    ["pt", "Estou procurando um professor de inglês online."],
    ["pt", "Preciso de alguém para conversar em inglês."],
    ["pt", "Alguém quer praticar inglês? Me chama."],
    ["it", "Sto cercando un insegnante di inglese."],
    ["it", "Cerco qualcuno con cui parlare inglese."],
    ["ar", "أبحث عن شخص لممارسة اللغة الإنجليزية"],
    ["ar", "عايز حد يمارس معايا الانجليزي"],
  ]) {
    const result = request(text);
    assert.equal(result.lang, lang, text);
    assert.equal(result.qualified, true, text);
    assert.equal(result.service, /IELTS/.test(text) ? "exams" : "general", text);
  }
});

test("SYNTHETIC exchange listings alone do not establish a request for English instruction", () => {
  for (const text of [
    "Offering: Spanish (native) | Seeking: English",
    "Seeking: English, Offering: Arabic",
    "Offering: Italian. Seeking: English (B2). My work hours vary.",
    "Offering: Korean (native) / Seeking: English or Japanese",
    "Offering: Polish | Seeking: English/German",
    "Offering: Chinese(Mandarin)|Seeking: English:) Hi!",
    "Offering: Japanese (Native) | Seeking: American English & Friendship",
    "Offering spanish/seeking english",
    "Offering: Portuguese | Seeking: english I'm 19 years old.",
    "(Offering: Chinese | Seeking: English) hello",
    "Offering Arabic : seeking English. I can help you with Arabic too.",
    "Offering: Chinese | Seeking: English. I'm looking for a long-term English language partner. I don't want to give up.",
  ]) {
    const result = request(text);
    assert.equal(result.demand, false, text);
    assert.equal(result.qualified, false, text);
    assert.equal(result.service, null, text);
    assert.equal(result.breakdown["Service match"], 0, text);
  }
  assert.equal(request("Offering: Spanish | Seeking: English. I also need lessons. I need a private English tutor.").qualified, true);
  for (const text of [
    "Offering: English (native) | Seeking: Portuguese",
    "Offering: translation | Seeking: English",
    "Offering: Spanish | Seeking: English speakers",
    "Offering: English | Seeking: English",
    "Offering: Spanish | Seeking: English learners",
    "Offering: Spanish lessons. I can help you with Spanish and English. Seeking: English",
    "Offering english/seeking korean. I'm looking for partners looking to learn english that will teach me korean",
  ]) assert.equal(request(text).demand, false, text);
});

test("SYNTHETIC a reply invitation supports an explicit learning goal without creating a workplace fit", () => {
  for (const [goal, invitation] of [
    ["I want to learn English.", "Please contact me."],
    ["Quiero estudiar inglés.", "Escríbeme."],
    ["Quero falar inglês.", "Me chama."],
    ["Voglio parlare inglese.", "Scrivetemi."],
    ["أريد تعلم الإنجليزية.", "تواصل معي"],
  ]) {
    assert.equal(request(goal).qualified, true, goal);
    assert.equal(request(goal).breakdown["Actively seeking help"], 0, goal);
    const result = request(goal + " " + invitation);
    assert.equal(result.qualified, true, goal);
    assert.equal(result.service, "general", goal);
    assert.ok(result.breakdown["Actively seeking help"] > 0, goal);
    assert.equal(request(invitation).demand, false, invitation);
  }
  assert.equal(request("I want to learn English. Please don't contact me.").qualified, false);
});

test("SYNTHETIC people asking for the best coaching count while page titles and adverts do not", () => {
  for (const text of ["Best IELTS coaching in Pune?", "Which is the best spoken English institute in Lucknow?",
    "Can anyone please suggest good IELTS coaching centers?", "Suggest me the best platform to prepare for IELTS"])
    assert.equal(request(text).qualified, true, text);
  for (const text of ["Best IELTS coaching in Lahore", "Best IELTS coaching? Join our batch today", "Best IELTS coaching center in Dhaka. Contact us"])
    assert.equal(request(text).qualified, false, text);
  const page = classify({ text: "Which is the best IELTS coaching in Delhi? Top 10 institutes compared", synthetic: true,
    published: new Date(now - day).toISOString() }, false, 50, undefined, now, "tavily");
  assert.equal(page.qualified, false);
});

test("SYNTHETIC wanna requests count like want to and adverts asking you do not", () => {
  for (const text of ["I wanna learn English.", "Chinese guy, wanna learn English. Hi everyone!", "wanna improve my english", "I wanna practice my English with someone"])
    assert.equal(request(text).qualified, true, text);
  for (const text of ["If you wanna learn English join my class", "Do you wanna learn English? Message me", "You wanna learn English? We teach it."])
    assert.equal(request(text).qualified, false, text);
});

test("SYNTHETIC English in a list of exchange languages is insufficient", () => {
  for (const text of ["Seeking: Italian, Russian, English (+C1) | Offering: Portuguese (Brazilian), English (B2)",
    "Offering: Russian (Native), Ukrainian | Seeking: Chinese (Mandarin), English", "Offering: Korean | Seeking: Japanese and English"]) {
    const result = request(text);
    assert.equal(result.qualified, false, text);
    assert.equal(result.demand, false, text);
  }
  for (const text of ["Offering: Spanish | Seeking: Japanese, English is my native language", "Offering: Spanish | Seeking: French or English speakers",
    "Offering: Spanish | Seeking: Italian (Priority), German, Japanese", "Offering: Spanish | Seeking: Japanese, English (native)",
    "Offering: English | Seeking: Japanese, English"])
    assert.equal(request(text).demand, false, text);
});

test("SYNTHETIC also and really still ask to practise English", () => {
  for (const text of ["Looking for a go partner. I'd also like to practice my English while we chat.", "I'd really like to practise my English with someone patient."])
    assert.equal(request(text).qualified, true, text);
  for (const text of ["I'd also like to practice my Spanish while we chat.", "I also want a partner who speaks English."])
    assert.equal(request(text).qualified, false, text);
});

test("SYNTHETIC people asking which is better for exam preparation count while pages do not", () => {
  for (const text of ["Santa AI or TestAdmit? Which is better for TOEFL preparation?", "Which one is better for IELTS preparation, British Council or IDP?"])
    assert.equal(request(text).qualified, true, text);
  assert.equal(request("Which is better for TOEFL preparation? Join our academy today").qualified, false);
  const page = classify({ text: "Which is better for IELTS preparation: online or offline coaching? Read our guide", synthetic: true,
    published: new Date(now - day).toISOString() }, false, 50, undefined, now, "tavily");
  assert.equal(page.qualified, false);
});

test("SYNTHETIC don't want to refuses lessons only when it names learning or buying", () => {
  for (const text of ["I'm looking for a long-term English language partner. I don't want to give up.",
    "I need an English tutor before my visa interview. I don't want to miss my chance.", "Looking for an English speaking partner. I don’t want to be shy anymore."])
    assert.equal(request(text).qualified, true, text);
  for (const text of ["I don't want to learn English.", "I don't want to take English classes again.", "I don't want to speak English with anyone."])
    assert.equal(request(text).demand, false, text);
});

test("SYNTHETIC contact tokens and URLs cannot supply intent, a language or professional needs", () => {
  for (const suffix of ["office@fixture.invalid", "teacher@fixture.invalid", "@interview", "https://fixture.invalid/teacher"]) {
    const text = "I want to learn English. " + suffix;
    const result = request(text);
    assert.equal(result.qualified, request("I want to learn English.").qualified, text);
    assert.equal(result.service, "general", text);
    assert.equal(result.score, request("I want to learn English.").score, text);
  }
  assert.equal(request("I need a tutor. Contact me at english@fixture.invalid").demand, false);
  assert.equal(request("I need a tutor. https://fixture.invalid/english").demand, false);
  assert.equal(request("Necesito practicar mi inglés para una entrevista. Contact me.").service, "coaching");
  assert.equal(request("أحتاج مدرس إنجليزي للعمل. Contact me.").service, "professional");
});

test("SYNTHETIC sales, teaching jobs, negations and rhetorical requests still fail", () => {
  for (const text of [
    "Need an English teacher. Contact me to book your first lesson.",
    "Looking for an English tutor? Contact me.",
    "Looking for an English speaking partner?",
    "I need an English teacher. Contact me for rates.",
    "Looking for an English tutor. Contact me to start learning today!",
    "I want to give English classes. Please contact me.",
    "We need an English teacher for our academy.",
    "If I need help with English I call a friend.",
    "Why do I want an English tutor?",
    "No estoy buscando un profesor de inglés. Escríbeme.",
    "Quiero dar clases de inglés.",
    "Quiero ser profesor de inglés.",
    "Quero ser professor de inglês.",
    "Voglio diventare insegnante di inglese.",
    "I need help with my spoken English for work. Please do not contact me at person@fixture.invalid.",
    "Busco profesor de inglés. No me escriban.",
    "Procuro um professor de inglês. Não me ligue.",
    "Cerco un insegnante di inglese. Non contattatemi.",
    "Estoy buscando alumnos para mis clases de inglés.",
    "Busco un profesor de inglés para nuestra escuela.",
    "Procuro trabalho como professor de inglês.",
    "Estou procurando um professor de inglês para nossa escola.",
    "Não estou buscando um professor de inglês.",
    "Sto cercando un insegnante di inglese per la nostra scuola.",
    "Non sto cercando un insegnante di inglese.",
    "ما بدي اتعلم انجليزي",
    "تريد تعلم الانجليزية؟ راسلني",
    "I need English lessons. https://fixture.invalid/one https://fixture.invalid/two",
  ]) assert.equal(request(text).demand, false, text);
});

test("SYNTHETIC course testimonials cannot count an old learning goal as a new request", () => {
  const review = "⭐⭐⭐⭐⭐ I joined this course to improve my English for work. I used to say I need an English tutor for job interviews. I highly recommend this program.";
  assert.equal(request(review).demand,false);
  assert.equal(request("I completed the course and appreciate the lessons. I am now looking for an English tutor for interviews.").qualified,true);
});

test("SYNTHETIC invitations never replace the social publication date or extend freshness", () => {
  const text = "Estoy buscando un profesor de inglés. Escríbeme.";
  assert.equal(request(text, 7 * day).qualified, true);
  assert.equal(request(text, 7 * day + 1).qualified, false);
  assert.equal(request(text, -1).qualified, false);
  assert.equal(classify({ text, synthetic: true }, false, 50, undefined, now, "bluesky").qualified, false);
});
