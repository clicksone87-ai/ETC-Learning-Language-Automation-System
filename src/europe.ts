// Native requests and local cues for additional European languages. Keep the
// subject, request and learning goal close. A country never selects a language.
type Language = {
  seed: [string, string, string, string, string, string, string];
  exam: string;
  request: RegExp;
  goal: RegExp;
  exclude: RegExp;
};
export const european: Language[] = [
  {
    seed: ["ro", "Romanian", "Caut", "englez", "un profesor de engleză", "cursuri de engleză pentru serviciu", "lecții de engleză pentru interviu"],
    exam: "Caut un profesor pentru IELTS",
    request: /\b(?:caut|am nevoie|vreau sa|imi recomanda cineva)\b/, goal: /profesor|meditatii|curs|lectii|invat|pregat|exers/,
    exclude: /nu (?:caut|vreau)|ofer|angajam|angajare|pentru a lucra la|scoala noastra|caut elevi|traducator/,
  },
  {
    seed: ["cs", "Czech", "Hledám", "anglič", "učitele angličtiny", "kurz angličtiny do práce", "lekce angličtiny na pohovor"],
    exam: "Hledám lektora na přípravu k IELTS",
    request: /\b(?:hledam|potrebuji|potrebuju|chci|doporuci nekdo)\b/, goal: /ucitel|lektor|dou[cč]|kurz|lekce|naucit|procvic|priprav/,
    exclude: /nehledam|nabizim|prijmeme|volne misto|prekladatel/,
  },
  {
    seed: ["el", "Greek", "Ψάχνω", "αγγλικ", "καθηγητή αγγλικών", "μαθήματα αγγλικών για τη δουλειά", "μαθήματα αγγλικών για συνέντευξη"],
    exam: "Ψάχνω καθηγητή για προετοιμασία IELTS",
    request: /ψαχνω|χρειαζομαι|θελω να|αναζητω/, goal: /καθηγητ|μαθημα|μαθω|εξασκη|προετοιμα/,
    exclude: /δεν (?:ψαχνω|θελω)|παραδιδω|προσληψη|μεταφραστ/,
  },
  {
    seed: ["hu", "Hungarian", "Keresek", "angol", "egy angoltanárt", "angolórákat munkához", "angoltanárt állásinterjúra"],
    exam: "Tanárt keresek IELTS felkészítéshez",
    request: /\b(?:keresek|szeretnek|szuksegem van|tudtok ajanlani)\b/, goal: /tanar|angolora|tanfolyam|tanul|gyakorol|felkesz/,
    exclude: /nem (?:keresek|szeretnek)|vallalok|munkat keresek|allasajanlat/,
  },
  {
    seed: ["sv", "Swedish", "Jag söker", "engelsk", "en lärare i engelska", "engelskkurs för jobbet", "engelsklektioner inför en jobbintervju"],
    exam: "Jag söker en lärare inför IELTS",
    request: /\bjag (?:soker|behover|vill|letar efter)\b/, goal: /larare|lektion|kurs|lara mig|ova|forbered/,
    exclude: /\binte\b|erbjuder|anstaller|ledigt jobb/,
  },
  {
    seed: ["da", "Danish", "Jeg søger", "engelsk", "en engelsklærer", "engelskundervisning til arbejdet", "engelsktimer til en jobsamtale"],
    exam: "Jeg søger en lærer til IELTS",
    request: /jeg (?:søger|har brug for|vil gerne|leder efter)/, goal: /lærer|undervisning|engelsktimer|kursus|lære|øve|forbered/,
    exclude: /\bikke\b|tilbyder|ansætter|ledig stilling/,
  },
  {
    seed: ["no", "Norwegian", "Jeg søker", "engelsk", "en engelsklærer", "engelskkurs for jobben", "engelsktimer før jobbintervju"],
    exam: "Jeg søker en lærer til IELTS",
    request: /jeg (?:søker|trenger|vil|leter etter)/, goal: /lærer|engelsktimer|kurs|undervisning|lære|øve|forbered/,
    exclude: /\bikke\b|tilbyr|ansetter|ledig stilling/,
  },
  {
    seed: ["fi", "Finnish", "Etsin", "englan", "englannin opettajaa", "englannin kurssia työhön", "englannin opetusta työhaastatteluun"],
    exam: "Etsin opettajaa IELTS-kokeeseen",
    request: /\b(?:etsin|tarvitsen|haluan|voiko joku suositella)\b/, goal: /opettaja|kurssi|opetus|oppia|harjoit|valmistaut/,
    exclude: /en (?:etsi|tarvitse)|tarjoan|haemme|tyopaikka/,
  },
  {
    seed: ["bg", "Bulgarian", "Търся", "английск", "учител по английски", "курс по английски за работа", "уроци по английски за интервю"],
    exam: "Търся учител за подготовка за IELTS",
    request: /търся|имам нужда|искам да|препоръчаите/, goal: /учител|преподавател|курс|уроци|науча|упражня|подготов/,
    exclude: /не търся|предлагам|назначаваме|обява за работа/,
  },
  {
    seed: ["hr", "Croatian", "Tražim", "englesk", "učitelja engleskog", "tečaj engleskog za posao", "poduku iz engleskog za razgovor za posao"],
    exam: "Tražim poduku za IELTS",
    request: /\b(?:trazim|trebam|zelim)\b/, goal: /ucitelj|tecaj|poduk|instrukcij|nauciti|vjezb/,
    exclude: /ne trazim|nudim|zaposljavamo|trazim posao/,
  },
  {
    seed: ["sr", "Serbian", "Tražim", "englesk", "profesora engleskog", "kurs engleskog za posao", "časove engleskog za razgovor za posao"],
    exam: "Tražim časove za IELTS",
    request: /\b(?:trazim|treba mi|zelim)\b/, goal: /profesor|kurs|casov|naucim|vezba/,
    exclude: /ne trazim|nudim|zaposljavamo|trazim posao/,
  },
  {
    seed: ["sk", "Slovak", "Hľadám", "anglič", "učiteľa angličtiny", "kurz angličtiny do práce", "hodiny angličtiny na pohovor"],
    exam: "Hľadám učiteľa na prípravu na IELTS",
    request: /\b(?:hladam|potrebujem|chcem)\b/, goal: /ucitel|lektor|kurz|hodin|douc|naucit|precvic|priprav/,
    exclude: /nehladam|ponukam|prijmeme|volne miesto/,
  },
  {
    seed: ["sl", "Slovenian", "Iščem", "angleš", "učitelja angleščine", "tečaj angleščine za delo", "ure angleščine za razgovor za službo"],
    exam: "Iščem učitelja za pripravo na IELTS",
    request: /\b(?:iscem|potrebujem|zelim)\b/, goal: /ucitelj|tecaj|ure |nauciti|vadi|priprav/,
    exclude: /ne iscem|ponujam|zaposlimo|iscem delo/,
  },
  {
    seed: ["ca", "Catalan", "Busco", "anglès", "un professor d’anglès", "classes d’anglès per a la feina", "classes d’anglès per a una entrevista"],
    exam: "Busco un professor per preparar l’IELTS",
    request: /\b(?:busco|necessito|vull|em recomaneu)\b/, goal: /professor|classes|curs|aprendre|practicar|preparar/,
    exclude: /no (?:busco|vull)|ofereixo|soc professor|busco alumnes/,
  },
  {
    seed: ["lt", "Lithuanian", "Ieškau", "anglų", "anglų kalbos mokytojo", "anglų kalbos kursų darbui", "anglų kalbos pamokų darbo pokalbiui"],
    exam: "Ieškau mokytojo pasiruošti IELTS",
    request: /\b(?:ieskau|man reikia|noriu)\b/, goal: /mokytoj|kurs|pamok|ismokti|praktiku|pasiruos/,
    exclude: /neieskau|siulau|samdome|ieskau darbo/,
  },
  {
    seed: ["lv", "Latvian", "Meklēju", "angļu", "angļu valodas skolotāju", "angļu valodas kursus darbam", "angļu valodas nodarbības darba intervijai"],
    exam: "Meklēju skolotāju IELTS eksāmenam",
    request: /\b(?:mekleju|man vajag|velos)\b/, goal: /skolotaj|kurs|nodarb|iemacities|vingrin|sagatav/,
    exclude: /nemekleju|piedavaju|pienemam darba|mekleju darbu/,
  },
];

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const markers = european.map(({ seed }) => fold(seed[3]));
export function europeanRequest(text: string, forExam = false) {
  const value = fold(text);
  for (const [index, entry] of european.entries()) {
    if (!forExam && !value.includes(markers[index])) continue;
    if (entry.exclude.test(value)) continue;
    for (const clause of value.split(/[.!?;\n]/)) {
      const request = entry.request.exec(clause);
      if (!request) continue;
      const near = clause.slice(Math.max(0, request.index - 40), request.index + 85);
      if (!entry.goal.test(near) || (!forExam && !near.includes(markers[index]))) continue;
      // Spanish and Catalan share "busco". Only the Catalan construction is distinctive.
      if (entry.seed[0] === "ca" && forExam && !/\bper (?:a |preparar)|necessito|vull|em recomaneu/.test(near)) continue;
      return { lang: entry.seed[0], matched: request[0] };
    }
  }
}
