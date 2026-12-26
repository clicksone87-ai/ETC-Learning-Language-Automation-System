import { test } from "node:test";
import { classify } from "../src/intent.ts";
import assert from "node:assert/strict";
import { examRequest, mentionsEnglishExam } from "../src/exams.ts";

test("SYNTHETIC preparation requests use the learner's language across 24 locales", () => {
  const examples: [string, string][] = [
    ["en", "I need a speaking partner for IELTS."],
    ["en", "Can someone help me with OET writing?"],
    ["en", "Looking for a CELPIP tutor."],
    ["en", "How should I prepare for the Duolingo English Test?"],
    ["en", "I need to improve my speaking for PTE Academic."],
    ["en", "Can anyone recommend a coach for my professional English exam?"],
    ["en", "I need help with #IELTSWriting."],
    ["en", "I am looking for an instructor for Aptis."],
    ["es", "Necesito preparar el IELTS, ¿quién me ayuda?"],
    ["es", "Quisiera ayuda para un examen de inglés."],
    ["es", "¿Alguien me recomienda un profesor para el TOEFL?"],
    ["pt", "Preciso de uma professora para o TOEIC."],
    ["pt", "Tô procurando um curso preparatório pro IELTS."],
    ["pt", "Alguém me indica aulas para o Cambridge English?"],
    ["it", "Cerco un insegnante per prepararmi all’IELTS."],
    ["it", "Mi serve un corso per il B2 First."],
    ["ar", "محتاج حد يساعدني في الايلتس"],
    ["ar", "مين يرشحلي كورس توفل؟"],
    ["ar", "أبغى مدرس آيلتس بالرياض"],
    ["ar", "بدي أستاذ يساعدني في IELTS"],
    ["ar", "بغيت شي أستاذ ديال الآيلتس"],
    ["ar", "أحتاج مساعدة للتحضير لاختبار OET"],
    ["ar", "أحتاج مدرب لاختبار ستيب انجليزي"],
    ["ar", "بدي أستاذ لاختبار اللغة الإنجليزية"],
    ["fr", "Je cherche un prof pour préparer le TOEIC."],
    ["de", "Ich suche Nachhilfe für den TOEFL."],
    ["nl", "Ik zoek een cursus voor IELTS."],
    ["pl", "Szukam korepetytora do IELTS."],
    ["ru", "Ищу репетитора для подготовки к IELTS."],
    ["uk", "Шукаю викладача для підготовки до IELTS."],
    ["tr", "IELTS için öğretmen arıyorum."],
    ["ur", "مجھے IELTS کی تیاری کے لیے استاد چاہیے"],
    ["ur", "mujhy OET ke liye tutor chahye"],
    ["hi", "IELTS speaking ke liye partner chahiye"],
    ["hi", "मुझे IELTS की तैयारी के लिए टीचर चाहिए"],
    ["bn", "আমি আইইএলটিএস এর জন্য শিক্ষক খুঁজছি"],
    ["ta", "IELTS பயிற்சி வேண்டும்"],
    ["te", "IELTS టీచర్ కావాలి"],
    ["fa", "دنبال استاد آیلتس هستم"],
    ["zh", "我想找一位雅思老师。"],
    ["ja", "IELTS対策の先生を探しています。"],
    ["ko", "토익 과외 선생님 구합니다."],
    ["vi", "Mình cần gia sư luyện thi IELTS."],
    ["th", "อยากเรียนคอร์สเตรียมสอบ IELTS"],
    ["id", "Saya mencari guru untuk persiapan TOEFL."],
  ];
  assert.equal(new Set(examples.map(([lang]) => lang)).size, 24);
  for (const [lang, text] of examples) {
    assert.ok(mentionsEnglishExam(text), text);
    const exam = examRequest(text);
    assert.equal(exam?.lang, lang, text);
    assert.ok(exam?.matched, text);
    const decision = classify({ text, synthetic: true });
    assert.equal(decision.qualified, true, text);
    assert.equal(decision.need, "Exam preparation", text);
    assert.equal(decision.lang, lang, text);
  }
});

test("SYNTHETIC exam advertisements, registration, fraud, results and jobs stay out", () => {
  const nonrequests = [
    "ابحث عن شغل كمدرس انجليزي",
    "Caut profesor de engleză pentru a lucra la școala noastră.",
    "I want a job as an IELTS teacher.",
    "We need an IELTS tutor to work in our institute.",
    "Busco trabajo de profesora de IELTS.",
    "Procuro emprego como professor de IELTS.",
    "Cerco lavoro come insegnante IELTS.",
    "أبحث عن وظيفة مدرس آيلتس",
    "محتاج شغل مدرس أيلتس",
    "I am looking for IELTS students for my online class.",
    "I need a scholarship to study in Canada, IELTS 7.5.",
    "I need an IELTS score of 7 for immigration.",
    "I need to book my TOEFL test next month.",
    "I need to reschedule my IELTS class.",
    "I want a copy of my IELTS certificate.",
    "My OET results are out. I need a tutor for maths.",
    "I need an IELTS tutor to join our school.",
    "We are looking for IELTS teachers. Apply now!",
    "I'm an IELTS tutor looking for students.",
    "I can help you with OET preparation. I offer personal coaching.",
    "Need an IELTS tutor? Book now!",
    "I need help with leaked TOEIC answers.",
    "I need help with OET registration.",
    "I don't need an IELTS tutor.",
    "Looking for IELTS coaching? Sign up for our classes.",
    "I want to prepare for tomorrow. The IELTS office is downtown.",
    "I need a tutor for accounting at Atlas Pte Ltd.",
    "No necesito un curso de IELTS.",
    "Soy profesora de TOEFL y busco alumnos.",
    "Não preciso de aulas para o IELTS.",
    "Sou professor e ofereço aulas de TOEIC.",
    "Non cerco corsi per IELTS.",
    "لا أحتاج مدرس آيلتس",
    "عايز مدرس آيلتس؟ احجز الآن",
    "I need a tutor for accounting https://example.org/ielts",
    "I need a coach for football.",
    "Need a TOEIC tutor?",
    "I need an IELTS instructor for my students.",
    "I was looking for IELTS classes but I found a tutor.",
    "I need an IELTS tutor for a teaching position.",
    "I need help with proxy testing for IELTS.",
    "I need to sell an IELTS prep guide.",
  ];
  for (const [lang, text] of [
    ["pt", "Estou buscando um professor para me preparar para a prova do IELTS."],
    ["es", "¿Me pueden recomendar a alguien para preparar el IELTS?"],
    ["ar", "ممكن حد يرشحلي مدرس تحضير ايلتس؟"],
    ["it", "Qualcuno può consigliarmi un corso per il TOEFL?"],
    ["sv", "Jag behöver en lärare som kan hjälpa mig med TOEFL."],
  ]) {
    const decision = classify({ text, synthetic: true });
    assert.equal(decision.lang, lang, text);
    assert.ok(decision.qualified, text);
  }
  for (const text of ["I need an English tutor for work. I already passed IELTS.", "Busco clases de inglés. Ya aprobé el IELTS."]) {
    const result = classify({text,synthetic:true});
    assert.equal(result.qualified,true,text);
    assert.notEqual(result.need,"Exam preparation");
  }
  for (const text of nonrequests) {
    assert.equal(examRequest(text), undefined, text);
    assert.equal(classify({ text, synthetic: true }).qualified, false, text);
  }
});

test("SYNTHETIC LF short for looking for opens an exam request", () => {
  for (const text of ["LF PTE Tutor.", "LF IELTS speaking partner, band 6 now"])
    assert.equal(examRequest(text)?.lang, "en", text);
  assert.equal(examRequest("LF PTE students. DM for classes"), undefined);
});
