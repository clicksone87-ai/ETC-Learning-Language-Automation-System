import { norm } from "./intent.ts";
import { templates } from "./writer.ts";
import { romanTemplate } from "./locales.ts";

// Local concept vector for search, one coordinate per topic. It never changes a lead.
const topicTerms: Record<string, string[]> = {
  "Child lessons": ["kids","children","English for kids","clases para niños","aulas para crianças","anglais enfant","Englisch für Kinder","inglese per bambini","для детей","للأطفال","بچوں کے لیے","बच्चों के लिए","少儿英语","子供英会話","어린이 영어","ingilizce çocuk","dla dzieci","cho trẻ em","untuk anak"],
  "English questions": ["grammar","pronunciation","English grammar","gramática","grammaire","grammatica","قواعد","语法","文法"],
  "General English": ["spoken English","speaking practice","practicar inglés","praticar inglês","pratiquer anglais","inglese parlato","ممارسة الإنجليزية","英语口语","英会話"],
  Lessons: ["tutor","lessons","teacher","tutoring","clases de inglés","aulas de inglês","cours d'anglais","lezioni di inglese","دروس انجليزي"],
  "Exam preparation": ["IELTS","TOEFL","PTE","OET","Duolingo English Test","exam prep", "English exams", "preparación de exámenes", "preparação para exames", "preparazione esami", "التحضير للاختبارات"],
  Interviews: ["interview","interviews","job interview","job interviews","entrevista","entrevistas","entretien","colloquio","Vorstellungsgespräch","面试","面接","انٹرویو","مقابلة عمل","इंटरव्यू","собеседование"],
  Presentations: ["presentation","presentations","presentación","presentaciones","apresentação","présentation","präsentation","演讲","プレゼン","پریزنٹیشن","عرض تقديمي","प्रेजेंटेशन","презентация"],
  Meetings: ["meeting","meetings","reunión","reuniones","reunião","réunion","riunione","besprechung","团队会议","会議","میٹنگ","اجتماع","मीटिंग","встреча"],
  "Team training": ["team training","small group","group classes","employees","empleados","colaboradores","dipendenti","موظفين","فريق العمل","corporate","team","equipo","equipe","équipe","企业培训","チーム","ٹیم","فريق","टीम","команда"],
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
