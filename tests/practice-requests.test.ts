import assert from "node:assert/strict";
import { test } from "node:test";
import { classify } from "../src/intent.ts";

const now = Date.UTC(2026, 11, 19, 6);
const classifyPost = (text: string, days = 1) => classify({
  synthetic: true, text, published: new Date(now - 86_400_000 * days).toISOString(),
}, false, 50, undefined, now, "mastodon");

test("SYNTHETIC explicit personal requests for English help need no workplace assumption", () => {
  for (const [lang, text] of [
    ["en", "Can someone work on my spoken English with me?"],
    ["es", "¿Alguien podría ayudarme a mejorar mi inglés hablado?"],
    ["pt", "Alguém poderia me ajudar a praticar o meu inglês?"],
    ["fr", "Pourriez-vous m’aider à parler anglais au bureau ?"],
    ["de", "Könnte jemand mir helfen, mein Englisch zu verbessern?"],
    ["ar", "في حد يساعدني في تحسين اللغة الإنجليزية؟"],
    ["hi", "क्या कोई मुझे इंग्लिश बोलने में मदद करेगा?"],
    ["zh", "有谁愿意帮我提高英语口语吗？"],
    ["ja", "英語の家庭教師を紹介してもらえませんか？"],
  ]) {
    const result = classifyPost(text);
    assert.equal(result.lang, lang, text);
    assert.equal(result.demand, true, text);
    assert.ok(result.matched, text);
    assert.equal(result.service, "general", text);
    assert.equal(classifyPost(text, 8).demand, false, text);
  }
  const workplace = classifyPost("Can someone work on my spoken English for client meetings?");
  assert.equal(workplace.service, "professional");
});

test("SYNTHETIC joint practice alone does not qualify peers for a service or imply active tutoring", () => {
  for (const [lang, text] of [
    ["en", "Does anybody want to practise English with me?"],
    ["es", "¿Alguien quiere conversar en inglés conmigo?"],
    ["pt", "Quem pode conversar em inglês comigo?"],
    ["pt", "Alguém quer treinar inglês comigo?"],
    ["en", "Does anybody want to practise English with me tomorrow?"],
    ["fr", "Qui voudrait pratiquer l’anglais avec moi ?"],
    ["de", "Kann jemand mit mir auf Englisch sprechen?"],
    ["ar", "عندكم حد يتدرب معايا على المحادثة بالانجليزي؟"],
    ["hi", "क्या कोई मेरे साथ अंग्रेज़ी बोलने की प्रैक्टिस करेगा?"],
    ["zh", "有谁愿意陪我练习英语口语吗？"],
    ["ja", "誰か一緒に英会話を練習しませんか？"],
    ["en", "Does anybody want to practise English with me after work?"],
  ]) {
    const result = classifyPost(text);
    assert.equal(result.lang, lang, text);
    assert.equal(result.demand, true, text);
    assert.equal(result.qualified, false, text);
    assert.equal(result.peerOnly, true, text);
    assert.equal(classify({synthetic:true,text,country:"Brazil",geoEvidence:"Brazil",
      published:new Date(now-60000).toISOString()},true,1,undefined,now,"owned").qualified,false);
    assert.equal(result.service, null, text);
    assert.equal(result.breakdown["Actively seeking help"], 0, text);
  }
});

test("SYNTHETIC a recurring practice request can match general English and still require peer review",()=>{
  for(const text of ["Does anybody want to practise English with me every morning?",
    "Alguém quer treinar inglês comigo todos os dias?"]){
    const result=classifyPost(text);
    assert.equal(result.qualified,true,text);
    assert.equal(result.peerPractice,true,text);
    assert.equal(result.service,"general",text);
  }
});

test("SYNTHETIC practice rules exclude teaching ads, other languages, quoted examples and refusals", () => {
  for (const text of [
    "Can someone work on my spoken English with me? Do not message me.",
    "Offering: English, Seeking: Korean. Would anybody like to practise English with me?",
    "Could somebody work on my spoken Spanish with me? My English is fine.",
    "I charge $20. Does anybody want to practise English with me?",
    "Would anyone like to practice English with me? Sign up now!",
    "¿Alguien podría ayudarme a mejorar mi inglés hablado? No me contacten.",
    "¿Alguien podría ayudarme a mejorar mi italiano? Hablo inglés.",
    "Não me contate. Alguém poderia me ajudar a praticar o meu inglês?",
    "Exemple : « Qui voudrait pratiquer l’anglais avec moi ? »",
    "Exemple : Qui voudrait pratiquer l’anglais avec moi ?",
    "Kann jemand mit mir auf Spanisch sprechen? Englisch kann ich schon.",
    "来週から有料のレッスンを開始します。誰か一緒に英会話を練習しませんか？",
    "مثال: «في حد يساعدني في تحسين اللغة الإنجليزية؟»",
    "有人愿意帮我提高中文吗？我想教英语。",
    "Ad: Can someone work on my spoken English with me?",
    "Can somebody help me get my spoken English test result?",
    "Could somebody help me find my lost wallet, not my spoken English?",
    "Alguém poderia me ajudar a praticar meu inglês? Sou professora de inglês.",
    "Ich biete Englischunterricht an. Kann jemand mit mir auf Englisch sprechen?",
    "Can someone work on my spoken English with me? I'm an English tutor.",
    "Offering: English, Seeking: Spanish. Does anybody want to practise English with me?",
    "Could anyone help me with French? My spoken English is good.",
    "“有谁愿意帮我提高英语口语吗？”",
    "Could you help me find a taxi? I speak English at work.",
    "Someone wrote: 'Does anybody want to practise English with me?'",
    "Does anybody want to practise English with me? Please don't contact me.",
  ]) {
    const result = classifyPost(text);
    assert.equal(result.demand, false, text);
    assert.equal(result.score, 0, text);
    assert.equal(result.service, null, text);
  }
});
