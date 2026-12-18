import { norm } from "./intent.ts";
import { templates } from "./writer.ts";
import { romanTemplate } from "./locales.ts";

// A small local concept vector for search. One coordinate per verified
// topic, with approved labels shared across languages. A search phrase
// can map to multiple topics. It never changes a lead or its qualification.
const topicTerms: Record<string, string[]> = {
  "Exam preparation": ["exam prep", "English exams", "preparación de exámenes", "preparação para exames", "preparazione esami", "التحضير للاختبارات"],
  Interviews: ["interview","interviews","job interview","job interviews","entrevista","entrevistas","entretien","colloquio","Vorstellungsgespräch","面试","面接","انٹرویو","مقابلة عمل","इंटरव्यू","собеседование"],
  Presentations: ["presentation","presentations","presentación","presentaciones","apresentação","présentation","präsentation","演讲","プレゼン","پریزنٹیشن","عرض تقديمي","प्रेजेंटेशन","презентация"],
  Meetings: ["meeting","meetings","reunión","reuniones","reunião","réunion","riunione","besprechung","团队会议","会議","میٹنگ","اجتماع","मीटिंग","встреча"],
  "Team training": ["team training","corporate","team","equipo","equipe","équipe","企业培训","チーム","ٹیم","فريق","टीम","команда"],
  "Workplace communication": ["business English","workplace","english for work","trabajo","trabalho","travail","arbeit","工作","仕事","کام","عمل","काम","работа"],
};
const topics = Object.keys(topicTerms);
const vocabulary = new Map<string, Set<string>>();
for (const topic of topics) {
  const terms = [...topicTerms[topic], topic,
    ...[...Object.values(templates), romanTemplate].map(parts => parts.focus[topic])];
  for (const term of terms.filter(Boolean)) {
    const key = norm(term);
    if (!vocabulary.has(key)) vocabulary.set(key, new Set());
    vocabulary.get(key)!.add(topic);
  }
}
export function searchTopics(input: string) {
  const key = norm(input);
  const vector = vocabulary.get(key) ?? vocabulary.get(key.replace(/^english (?:for )?| (?:in )?english$/g,"").trim());
  return [...(vector ?? [])];
}
