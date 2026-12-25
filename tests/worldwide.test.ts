import assert from "node:assert/strict";
import { test } from "node:test";
import { templates, route } from "../src/writer.ts";
import { searchTopics } from "../src/topics.ts";
import { classify, library, romanLanguage } from "../src/intent.ts";
import { declaredCountry, extract } from "../src/contacts.ts";
import { learningTopic } from "../src/reader.ts";
import { learnerQueries } from "../src/searches.ts";
import { romanTemplate } from "../src/locales.ts";
import { european } from "../src/europe.ts";

test("SYNTHETIC short searches, voluntary contacts and native drafts for every registered language", async () => {
  assert.ok(Object.keys(templates).length >= 40);
  for (const [lang, , , subject] of library) {
    assert.ok(learningTopic(subject),lang);
    const searches = learnerQueries.filter(p=>p.lang===lang);
    assert.ok(searches.some(q=>q.phrase.includes("gmail.com")));
    assert.ok(searches.some(q=>q.phrase.includes("WhatsApp")));
    const parts = templates[lang];
    // Languages without native copy are drafted in English.
    if (!parts) {
      const draft = await route({
        parts: templates.en, lang, kind: "Medium", need: "Lessons", previous: false, service: "general",
        wording: "English lessons", cta: "Would you like to talk?", channel: "Email",
      }, [], async()=>{}, undefined, "rules");
      assert.ok(draft.body.includes(templates.en.hello), lang);
      continue;
    }
    for (const topic of ["Meetings","Presentations","Interviews","Workplace communication","Team training"])
      assert.ok(searchTopics(parts.focus[topic]).includes(topic));
    for (const kind of ["Medium", "Follow-up"])
      for (const need of ["Interviews","Lessons","Team training","Meetings","Presentations","Workplace communication"]) {
        const draft = await route({
          parts, lang, kind, need, previous: kind==="Follow-up", service: "professional",
          wording: "professional English", cta: "Would you like to talk?", channel: "Email",
        }, [], async()=>{}, undefined,"rules");
        assert.ok(draft.body.includes(parts.hello) && draft.subject.length);
        if (lang !== "en") assert.doesNotMatch(draft.body, /You mentioned|I wanted to|Hello,|offers professional English/);
      }
  }
  assert.ok(romanLanguage("Mujhy English ka tutor chahye"));
  const draft = await route({
    parts: romanTemplate, lang: "ur", kind: "Short", need: "Interviews", previous: false,
    service: "coaching", wording: "SYNTHETIC", cta: "SYNTHETIC", channel: "WhatsApp",
  }, [], async()=>{}, undefined, "rules");
  assert.match(draft.body, /Aap ne English/);
  assert.equal(draft.subject, "");
});

test("SYNTHETIC wanting to learn English reads as a request in every added language, adverts and jobs do not", () => {
  for (const { seed: [lang], wants: [learn] } of european) {
    const result = classify({ text: learn, synthetic: true });
    assert.equal(result.lang, lang, learn);
    assert.ok(result.demand, learn);
  }
  for (const text of [
    "דרושה מורה לאנגלית לבית ספר יסודי, משרה מלאה.", "Nagtuturo ako ng Ingles online, PM for rates.",
    "अंग्रेजी शिक्षक आवश्यकता, जागिरको लागि सम्पर्क गर्नुहोस्।", "Jawatan kosong: cikgu Bahasa Inggeris di sekolah kami.",
    "Tunaajiri mwalimu wa Kiingereza, tuma maombi.", "Nahitaji mtu wa kutafsiri cheti changu kwa Kiingereza.",
    "Biz təklif edirik: ingilis dili kursu.", "ಇಂಗ್ಲಿಷ್ ಶಿಕ್ಷಕರು ಬೇಕಾಗಿದ್ದಾರೆ, ನೇಮಕಾತಿ.", "ഇംഗ്ലീഷ് അധ്യാപക ഒഴിവ്, നിയമനം ഉടൻ.",
  ]) assert.equal(classify({ text, synthetic: true }).demand, false, text);
  // Code-switched posts write the English word itself.
  for (const [lang, text] of [["tl", "Naghahanap ako ng English tutor para sa anak ko"], ["sw", "Natafuta mwalimu wa English kwa mtoto wangu"]])
    assert.equal(classify({ text, synthetic: true }).lang, lang, text);
});

test("SYNTHETIC IELTS and TOEFL requests across every language, including dialects", () => {
  for (const [lang] of library) {
    const matches = learnerQueries.filter(q => q.lang===lang);
    for (const exam of ["IELTS","TOEFL"]) {
      assert.ok(matches.some(q => {
        const result = classify({text:q.phrase,synthetic:true});
        return q.phrase.includes(exam) && result.qualified && result.lang===lang && result.need==="Exam preparation";
      }),lang + " " + exam);
    }
  }
  for (const [lang,text] of [
    ["es","Me recomiendan un profe de inglés para mi trabajo?"],
    ["pt","Tô procurando aulas de conversação em inglês."],
    ["it","Mi consigliate un prof di inglese?"],
    ["ar","بدي أتعلم إنجليزي للشغل"], ["ar","بغيت نتعلم الإنجليزية"],
    ["ar","أبي مدرس إنجليزي للمحادثة"], ["ar","محتاجة أتمرن على انترفيو بالإنجليزي"],
  ]) {
    const result = classify({text,synthetic:true});
    assert.equal(result.lang,lang,text);
    assert.ok(result.demand,text);
  }
  assert.ok(romanLanguage("mujhe IELTS ki tayari karni hai"));
  assert.ok(romanLanguage("PTE ke liye tutor chahiye"));
});

test("SYNTHETIC evidence for country and international contact syntax", () => {
  assert.equal(declaredCountry("I live in Pakistan, and need English help."), "Pakistan");
  assert.equal(declaredCountry("Moro no Brasil. Quero aprender inglês."), "Brazil");
  assert.equal(declaredCountry("Vivo en México y quiero clases"), "Mexico");
  assert.equal(declaredCountry("I want an English teacher from Canada."), undefined);
  assert.equal(declaredCountry("I live in Mexico City."), undefined);
  assert.equal(declaredCountry("I live in Spain. I live in Peru."), undefined);
  assert.equal(extract("میرا ای میل: test123@fixture.invalid۔")[0].ref, "test123@fixture.invalid");
  assert.equal(extract("邮箱：test123@fixture.invalid。")[0].ref, "test123@fixture.invalid");
  assert.ok(extract("https://wa.me/12025550123").some(c=>c.ref==="+12025550123"));
  assert.deepEqual(extract("https://notwa.me/12025550123"), []);
  assert.deepEqual(extract("https://wa.me/12025550123123456789"), []);
});
