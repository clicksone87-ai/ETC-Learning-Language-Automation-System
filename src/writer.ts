import { ProviderHttpError } from "./http.ts";
import { audiences, generalCopy, localizedTemplates, romanAudience, romanTemplate } from "./locales.ts";

export type Parts = {
  hello: string;
  alt: string;
  intro: string;
  team: string;
  follow: string;
  focus: Record<string, string>;
  services: Record<string, string>;
  cta: string;
  subject: string;
  more: string;
  call: string;
};
const needs = [
  "Interviews",
  "Presentations",
  "Meetings",
  "Team training",
  "Workplace communication",
];
const services = [
  "professional",
  "corporate",
  "workshop",
  "assessment",
  "coaching",
];
const map = (keys: string[], s: string) =>
  Object.fromEntries(s.split("|").map((v, i) => [keys[i], v]));
export const templates: Record<string, Parts> = {
  ...localizedTemplates,
  en: {
    hello: "Hello,",
    alt: "Hi there,",
    intro: "You mentioned wanting to work on",
    team: "Your team is looking for support with",
    follow: "I wanted to follow up about",
    focus: map(
      needs,
      "job interviews in English|giving presentations in English|participating in meetings in English|using English as a team|English at work",
    ),
    services: {},
    cta: "",
    subject: "Practice for",
    more: "We focus on real workplace conversations and practical feedback.",
    call: "Ask which workplace conversation they most want to practice.",
  },
  es: {
    hello: "Hola,",
    alt: "Buen día,",
    intro: "Mencionaste tu interés en practicar",
    team: "Tu equipo busca apoyo para practicar",
    follow: "Quería retomar el tema de",
    focus: map(
      needs,
      "entrevistas en inglés|presentaciones en inglés|reuniones en inglés|inglés en equipo|inglés en el trabajo",
    ),
    services: map(
      services,
      "inglés profesional|inglés corporativo|talleres de inglés profesional|evaluaciones de inglés|coaching de inglés profesional",
    ),
    cta: "¿Te gustaría conversar sobre tus objetivos?",
    subject: "Práctica de",
    more: "Trabajamos con situaciones reales y comentarios prácticos.",
    call: "Pregunta qué conversación le gustaría practicar.",
  },
  pt: {
    hello: "Olá,",
    alt: "Oi,",
    intro: "Você mencionou que deseja praticar",
    team: "Sua equipe procura apoio para praticar",
    follow: "Queria retomar a conversa sobre",
    focus: map(
      needs,
      "entrevistas em inglês|apresentações em inglês|reuniões em inglês|inglês em equipe|inglês no trabalho",
    ),
    services: map(
      services,
      "inglês profissional|inglês corporativo|oficinas de inglês profissional|avaliações de inglês|coaching de inglês profissional",
    ),
    cta: "Podemos conversar sobre seus objetivos?",
    subject: "Prática de",
    more: "Usamos situações reais e orientação prática.",
    call: "Pergunte qual conversa gostaria de praticar.",
  },
  fr: {
    hello: "Bonjour,",
    alt: "Bonjour à vous,",
    intro: "Vous souhaitez travailler",
    team: "Votre équipe souhaite travailler",
    follow: "Je reviens vers vous au sujet de",
    focus: map(
      needs,
      "les entretiens en anglais|les présentations en anglais|les réunions en anglais|la communication en équipe en anglais|l’anglais au travail",
    ),
    services: map(
      services,
      "anglais professionnel|anglais en entreprise|ateliers d’anglais professionnel|évaluations d’anglais|coaching en anglais professionnel",
    ),
    cta: "Souhaitez-vous échanger sur vos objectifs ?",
    subject: "Pratique pour",
    more: "Nous travaillons sur des situations concrètes avec des retours pratiques.",
    call: "Demander quelle conversation la personne aimerait pratiquer.",
  },
};
export type Context = {
  lang: string;
  need: string;
  service: string;
  wording: string;
  cta: string;
  channel: string;
  kind: string;
  parts: Parts;
  previous: boolean;
};
export type Draft = { subject: string; body: string };

// Only known template focus enters the question. Never interpolate the post or author.
const topicQuestions: Record<string, (topic: string) => string> = {
  de: t => `Was fällt Ihnen beim Thema „${t}“ besonders schwer?`,
  it: t => `Pensando al tema «${t}», quale aspetto le risulta più difficile?`,
  nl: t => `Wat vindt u het lastigst aan ‘${t}’?`,
  pl: t => `Co sprawia najwięcej trudności w temacie „${t}”?`,
  ar: t => `ما الذي تجد فيه صعوبة أكبر في موضوع «${t}»؟`,
  ro: t => `Ce vi se pare cel mai dificil la tema „${t}”?`,
  cs: t => `Co je pro vás na tématu „${t}“ nejtěžší?`,
  el: t => `Τι σας δυσκολεύει περισσότερο στο θέμα «${t}»;`,
  hu: t => `Mi okozza a legtöbb nehézséget a „${t}” témakörben?`,
  sv: t => `Vad tycker du är svårast när det gäller ”${t}”?`,
  da: t => `Hvad synes du er sværest ved emnet ”${t}”?`,
  no: t => `Hva synes du er vanskeligst med temaet «${t}»?`,
  fi: t => `Mikä tuntuu vaikeimmalta aiheessa ”${t}”?`,
  bg: t => `Какво Ви затруднява най-много по темата „${t}“?`,
  hr: t => `Što vam je najteže u vezi s temom „${t}”?`,
  sr: t => `Šta vam je najteže u vezi sa temom „${t}“?`,
  sk: t => `Čo je pre vás pri téme „${t}“ najťažšie?`,
  sl: t => `Kaj vam pri temi »${t}« povzroča največ težav?`,
  ca: t => `Què et costa més del tema «${t}»?`,
  lt: t => `Kas jums sunkiausia kalbant apie temą „${t}“?`,
  lv: t => `Kas jums sagādā vislielākās grūtības saistībā ar tēmu “${t}”?`,
  hi: t => `“${t}” में आपको सबसे ज़्यादा मुश्किल किस बात में होती है?`,
  ur: t => `«${t}» کے حوالے سے آپ کو سب سے زیادہ مشکل کس بات میں ہوتی ہے؟`,
  bn: t => `“${t}” নিয়ে আপনার সবচেয়ে বেশি অসুবিধা হয় কোন জায়গায়?`,
  ta: t => `“${t}” என்ற தலைப்பில் உங்களுக்கு மிகவும் கடினமாக இருப்பது எது?`,
  te: t => `“${t}” విషయంలో మీకు ఏది ఎక్కువ కష్టంగా అనిపిస్తుంది?`,
  tr: t => `“${t}” konusunda en çok nerede zorlanıyorsunuz?`,
  fa: t => `در زمینهٔ «${t}» چه چیزی برایتان از همه دشوارتر است؟`,
  ru: t => `Что в теме «${t}» вызывает у вас больше всего трудностей?`,
  uk: t => `Що в темі «${t}» дається вам найважче?`,
  zh: t => `关于“${t}”，您觉得最难的是哪一部分？`,
  ja: t => `「${t}」で特に難しいと感じるのはどんなところですか？`,
  ko: t => `‘${t}’에서 어떤 부분이 가장 어려우신가요?`,
  vi: t => `Với chủ đề “${t}”, bạn thấy phần nào khó nhất?`,
  th: t => `ในหัวข้อ “${t}” คุณรู้สึกว่าส่วนไหนยากที่สุดคะ`,
  id: t => `Untuk topik “${t}”, bagian mana yang menurut Anda paling sulit?`,
  is: t => `Hvað finnst þér erfiðast við „${t}“?`,
  sq: t => `Çfarë ju duket më e vështirë te tema „${t}“?`,
  mk: t => `Што ви е најтешко во темата „${t}“?`,
  et: t => `Mis on teie jaoks teema „${t}“ juures kõige raskem?`,
  ka: t => `რა გიჭირთ ყველაზე მეტად თემაში „${t}“?`,
  hy: t => `Ի՞նչն է Ձեզ համար ամենադժվարը «${t}» թեմայում։`,
  az: t => `“${t}” mövzusunda sizə ən çətin gələn nədir?`,
  kk: t => `«${t}» тақырыбында сізге не ең қиын?`,
  ky: t => `«${t}» темасында сизге эмне эң кыйын?`,
  tg: t => `Дар мавзӯи «${t}» чӣ барои шумо аз ҳама душвортар аст?`,
  tk: t => `“${t}” temasynda size iň kyn zat näme?`,
  uz: t => `“${t}” mavzusida siz uchun eng qiyini nima?`,
  mn: t => `«${t}» сэдвийн хувьд танд юу хамгийн хэцүү байдаг вэ?`,
  ps: t => `د «${t}» په برخه کې تاسو ته تر ټولو ستونزمن څه دی؟`,
  ne: t => `“${t}” मा तपाईंलाई सबैभन्दा गाह्रो के लाग्छ?`,
  si: t => `“${t}” සම්බන්ධයෙන් ඔබට වඩාත්ම අපහසු කුමක්ද?`,
  my: t => `“${t}” နှင့်ပတ်သက်၍ ဘာက အခက်ခဲဆုံးလဲ။`,
  lo: t => `ໃນຫົວຂໍ້ “${t}” ທ່ານຮູ້ສຶກວ່າສ່ວນໃດຍາກທີ່ສຸດ?`,
  km: t => `ក្នុងប្រធានបទ “${t}” តើផ្នែកណាដែលអ្នកយល់ថាពិបាកជាងគេ?`,
  ms: t => `Untuk topik “${t}”, bahagian manakah yang paling sukar bagi anda?`,
  tl: t => `Sa paksang “${t}”, ano ang pinakamahirap para sa iyo?`,
  he: t => `מה הכי קשה לך בנושא „${t}”?`,
  am: t => `በ“${t}” ርዕስ ላይ በጣም የሚከብድዎት ምንድን ነው?`,
  so: t => `Mawduuca “${t}”, maxaa kuugu adag?`,
  sw: t => `Katika mada ya “${t}”, ni nini kinachokuwa kigumu zaidi kwako?`,
  rw: t => `Ku bijyanye na “${t}”, ni iki kibagora cyane?`,
  mg: t => `Inona no tena sarotra aminao amin'ny lohahevitra “${t}”?`,
  ha: t => `Game da “${t}”, me ya fi muku wahala?`,
  mr: t => `“${t}” मध्ये तुम्हाला सर्वात जास्त अवघड काय वाटते?`,
  gu: t => `“${t}” માં તમને સૌથી વધુ મુશ્કેલી શેમાં પડે છે?`,
  pa: t => `“${t}” ਵਿੱਚ ਤੁਹਾਨੂੰ ਸਭ ਤੋਂ ਵੱਧ ਮੁਸ਼ਕਲ ਕਿਸ ਗੱਲ ਵਿੱਚ ਆਉਂਦੀ ਹੈ?`,
  kn: t => `“${t}” ವಿಷಯದಲ್ಲಿ ನಿಮಗೆ ಯಾವುದು ಹೆಚ್ಚು ಕಷ್ಟವೆನಿಸುತ್ತದೆ?`,
  ml: t => `“${t}” എന്ന വിഷയത്തിൽ നിങ്ങൾക്ക് ഏറ്റവും ബുദ്ധിമുട്ടായി തോന്നുന്നത് എന്താണ്?`,
  yo: t => `Kí ló ṣòro jù fún yín nínú “${t}”?`,
  zu: t => `Kuyini okukunzima kakhulu kuwe ku-“${t}”?`,
  ku: t => `Di mijara “${t}” de çi ji bo we herî dijwar e?`,
  ckb: t => `لە بابەتی «${t}» دا چی بۆت لە هەمووی قورسترە؟`,
};

function question(c: Context) {
  const p = c.parts;
  const topic = p.focus[c.need];
  if (!needs.includes(c.need) || !topic) return p.cta;
  if (p === romanTemplate) return `“${topic}” mein aap ko sab se zyada mushkil kis baat mein hoti hai?`;
  // An editor's versioned call to action takes precedence over the default.
  if (p.cta !== localizedTemplates[c.lang]?.cta) return p.cta;
  return topicQuestions[c.lang]?.(topic) ?? p.cta;
}

export function write(c: Context, style = 0): Draft {
  if (!Object.hasOwn(templates, c.lang)) c = { ...c, lang: "en", parts: templates.en };
  const audience = c.parts === romanTemplate ? romanAudience : audiences[c.lang];
  const general = generalCopy[c.lang] ?? c.parts;
  const learner = c.need === "Child lessons" || c.service === "kids" ? audience.kids
    : c.need === "Exam preparation" || c.service === "exams" ? audience.exams
    : c.need === "English questions" ? { ...general, intro: audience.question }
    : c.need === "Team training" ? { subject: c.parts.focus["Team training"], intro: audience.team, cta: question(c) || c.cta }
    : c.need === "General English" || c.need === "Lessons" || c.service === "general" ? general
    : undefined;
  if (learner) {
    const p = c.parts;
    const {subject, cta} = learner;
    const follow = c.kind === "Follow-up" && c.previous;
    const intro = !follow ? learner.intro : localizedTemplates[c.lang] || p === romanTemplate
      ? p.follow : p.follow + " " + subject + ".";
    const greeting = style && !c.previous ? p.alt : p.hello;
    const separator = ["zh", "ja"].includes(c.lang) ? "" : " ";
    const body = c.channel === "Phone"
      ? [follow ? intro : subject, audience.practice, cta].join("\n")
      : [greeting + separator + intro, audience.practice, cta].join(c.channel === "Email" ? "\n\n" : separator);
    return { subject: c.channel === "Email" ? subject : "", body };
  }
  if (localizedTemplates[c.lang]) {
    const p = c.parts;
    const subject = p.focus[c.need] || p.subject;
    const intro = c.kind === "Follow-up" && c.previous ? p.follow : c.service === "corporate" ? audience.team : p.intro;
    const greeting = style && !c.previous ? p.alt : p.hello;
    const separator = ["zh", "ja"].includes(c.lang) ? "" : " ";
    const body = c.channel === "Phone" ? [subject, p.more, p.call].join("\n")
      : [greeting + separator + intro, p.more, question(c)].join(c.channel === "Email" ? "\n\n" : separator);
    return { subject: c.channel === "Email" ? subject : "", body };
  }
  const p = c.parts,
    // Even after a reviewer assigns a service, keep a general request general.
    topic =
      p.focus[c.need] ||
      (
        {
          en: "your English skills",
          es: "tu inglés",
          pt: "seu inglês",
          fr: "votre anglais",
        } as Record<string, string>
      )[c.lang];
  const service = c.lang === "en" ? c.wording : p.services[c.service];
  const cta = c.lang === "en" ? c.cta : p.cta;
  const intro =
    c.kind === "Follow-up" && c.previous
      ? p.follow
      : c.service === "corporate"
        ? p.team
        : p.intro;
  const sentence =
    (
      {
        en: "Evolving the Conversation offers ",
        es: "En Evolving the Conversation ofrecemos ",
        pt: "Na Evolving the Conversation, oferecemos ",
        fr: "Evolving the Conversation propose ",
      } as Record<string, string>
    )[c.lang] +
    service +
    ".";
  const opening =
    (style ? p.alt : p.hello) +
    " " +
    intro.charAt(0).toLowerCase() +
    intro.slice(1) +
    " " +
    topic +
    ".";
  const detail = c.kind === "Medium" && c.channel === "Email" ? p.more : "";
  const body =
    c.channel === "Phone"
      ? [p.call, topic + " — " + service + ".", cta].join("\n")
      : [opening, sentence, detail, cta]
          .filter(Boolean)
          .join(c.channel === "Email" ? "\n\n" : " ");
  return {
    subject: c.channel === "Email" ? p.subject + " " + topic : "",
    body,
  };
}
export function valid(out: Draft, choices: Draft[], channel: string) {
  return (
    choices.some((c) => c.body === out.body && c.subject === out.subject) &&
    out.body.length <= (channel === "Email" ? 900 : 450) &&
    out.subject.length < 120 &&
    !/[\r\n]/.test(out.subject) &&
    !/undefined|\{\{|\[.*\]|https?:|guarantee|discount|[$€]|\d{6}/i.test(
      out.subject + " " + out.body,
    )
  );
}
// Public review strips contact patterns. Writing never receives the source text.
export const redact = (text: string) => {
  const t = text.replace(/(?:https?:\/\/|www\.|(?:wa|t)\.me\/)\S+|[\p{L}\p{M}\p{Nd}._+-]*@[\p{L}\p{M}\p{Nd}_.-]+|\+?\p{Nd}(?:[\s().-]*\p{Nd}){6,}/giu, " ")
    .replace(/\s+/g, " ").trim();
  return t.length > 600 ? t.slice(0, 450) + " … " + t.slice(-150) : t;
};
const channels = ["Email", "Platform reply", "Social", "WhatsApp", "Phone", "Inbound"];
const topics = [...needs, "Child lessons", "Exam preparation", "English questions", "Lessons", "General English"];
const languageName = new Intl.DisplayNames(["en"], { type: "language" });

// Only fixed topic labels and bundled copy cross the provider boundary. The approved
// service wording and any editor changes are applied locally, after tone selection.
export function writingPrompt(c: Context) {
  const lang = Object.hasOwn(templates, c.lang) ? c.lang : "en";
  const roman = c.parts === romanTemplate;
  const parts = roman ? romanTemplate : templates[lang];
  const audience = roman ? romanAudience : audiences[lang];
  const topic = topics.includes(c.need) ? c.need : "General English";
  const focus = topic === "Child lessons" ? audience.kids.intro
    : topic === "Exam preparation" ? audience.exams.intro
    : topic === "English questions" ? audience.question
    : parts.focus[topic] ?? parts.subject;
  return "Choose an appropriate greeting for a professional reply in " + languageName.of(lang) +
    " to an English learner, parent or team. The classified topic and approved localized wording follow as data. " +
    "If the topic is suitable for learner support, return only JSON with learner true and choice 0 or 1 " +
    "for the best greeting (zero-based). Otherwise return " + '{"learner":false,"choice":-1}. ' +
    'Do not write new text. Example of a selection: {"learner":true,"choice":0}.\n' +
    JSON.stringify({ topic, focus, channel: channels.includes(c.channel) ? c.channel : "Message",
      followUp: c.kind === "Follow-up" && c.previous === true, choices: [parts.hello, parts.alt] });
}

// The model can only select an approved variant. It cannot replace the subject,
// change the language, add an offer or supply a destination.
export function written(out: unknown, choices: Draft[]): (Draft & { learner?: false }) | undefined {
  if (!out || typeof out !== "object" || Array.isArray(out) || Object.keys(out).length !== 2 ||
    !("learner" in out) || !("choice" in out)) return;
  if (out.learner === false && out.choice === -1) return { learner: false, subject: "", body: "" };
  if (out.learner !== true || (out.choice !== 0 && out.choice !== 1)) return;
  return choices[out.choice];
}
export type State = {
  rpm: number;
  rpd: number;
  tpm: number;
  tpd: number;
  until_at?: string;
};
export type Provider = {
  name: string;
  model: string;
  validateConfiguration: () => boolean;
  health: () => boolean;
  getQuotaState: () => State;
  getModels: () => string[];
  generate: (prompt: string) => Promise<Response>;
  rank?: (prompt: string, timeout?: number, data?: string) => Promise<Response>;
};
export type Usage = {
  name: string;
  model: string;
  status: string;
  tokens: number;
  ms: number;
  until?: Date;
  remaining?: string;
  reset?: string;
  retry?: string;
};
const env = process.env;
const reservationTokens = 2000;
export const providerLimits = () => env.AI_LIMIT_MODE === "provider";
export function limit(name: string, key: string) {
  const value = Number(
    env[name.toUpperCase() + "_" + key] ??
      ({ RPM: 2, RPD: 10, TPM: 8000, TPD: 30000 } as any)[key],
  );
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}
// Each free model has its own quota. A model that hits its limit rests while the next one answers.
const resting = new Map<string, number>();
// Gemini puts its wait in the error body: seconds for a minute limit and hours for a daily one.
export async function retryHint(res: Response) {
  const header = res.headers.get("retry-after");
  if (header) return delay(header);
  const body: any = await res.clone().json().catch(() => undefined);
  const details = body?.error?.details;
  const hint = Array.isArray(details) ? details.find(x => typeof x?.retryDelay === "string")?.retryDelay : null;
  return resetDelay(hint);
}
export function cloud(name: string, state: State, request = fetch): Provider {
  const prefix = name.toUpperCase(),
    key = env[prefix + "_API_KEY"],
    models = (env[prefix + "_MODEL"] || "").split(",").map((m) => m.trim()).filter(Boolean);
  const gem = name === "gemini",
    router = name === "openrouter";
  const ready = () => models.find((m) => (resting.get(name + " " + m) ?? 0) <= Date.now());
  const validateConfiguration = () =>
    !!key &&
    env.AI_FREE_ONLY === "true" &&
    !!env.CONFIRMED_FREE_PROVIDERS?.split(",").includes(name) &&
    models.length > 0 &&
    models.every((model) => /^[\w.:\-/]+$/.test(model) && !model.includes("..") &&
      (!router || model.endsWith(":free")) && (!gem || /^(?:gemini|gemma)-[\w.-]+$/.test(model))) &&
    ["gemini", "groq", "openrouter", "mistral"].includes(name);
  const submit = async (prompt: string, timeout: number, ranking = false, data?: string): Promise<Response> => {
    const model = ready();
    if (!validateConfiguration() || !model) throw Error("Provider disabled");
    const url = gem
      ? "https://generativelanguage.googleapis.com/v1beta/models/" +
        model +
        ":generateContent"
      : router
        ? "https://openrouter.ai/api/v1/chat/completions"
        : name === "mistral"
          ? "https://api.mistral.ai/v1/chat/completions"
          : "https://api.groq.com/openai/v1/chat/completions";
    const structured = name === "groq" && /^openai\/gpt-oss-(20|120)b$/.test(model);
    const body = gem
      ? {
          ...(data === undefined ? {} : { systemInstruction: { parts: [{ text: prompt }] } }),
          contents: [{ parts: [{ text: data ?? prompt }] }],
          generationConfig: {
            // Gemma answers in a fenced block without JSON mode, and parseReply reads it.
            ...(model.startsWith("gemma-") ? {} : { responseMimeType: "application/json" }),
            // Flash and Gemma models spent the whole reply budget thinking. Lite models do not think and keep their request unchanged.
            ...(/^gemini-(?!.*lite)|^gemma-/.test(model) ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}),
            maxOutputTokens: 450,
          },
        }
      : {
          model,
          messages: data === undefined ? [{ role: "user", content: prompt }] :
            [{ role: "system", content: prompt }, { role: "user", content: data }],
          ...(structured ? {
            // GPT-OSS counts reasoning against the completion budget. A strict schema keeps the reply to the object.
            reasoning_effort: "low", include_reasoning: false, max_completion_tokens: 1200,
            response_format: { type: "json_schema", json_schema: ranking ? {
              name: "rank_phrases", strict: true,
              schema: { type: "object", additionalProperties: false, required: ["picks"],
                properties: { picks: { type: "array", items: { type: "integer" } } } },
            } : {
              name: "draft", strict: true,
              schema: { type: "object", additionalProperties: false, required: ["learner", "choice"],
                properties: { learner: { type: "boolean" }, choice: { type: "integer", enum: [-1, 0, 1] } } },
            } },
          } : router ? {
            // Free OpenRouter models reason before answering; 450 tokens cut 29 of 44 replies short.
            response_format: { type: "json_object" }, max_tokens: 1500, reasoning: { effort: "low", exclude: true },
          } : { response_format: { type: "json_object" }, max_tokens: 450 }),
          ...(router
            ? {
                provider: {
                  max_price: { prompt: 0, completion: 0 },
                  allow_fallbacks: false,
                },
              }
            : {}),
        };
    // One reservation covers one HTTP attempt. Only a later reservation may use another model.
    return request(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [gem ? "x-goog-api-key" : "Authorization"]: gem
          ? key!
          : "Bearer " + key,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
      redirect: "error",
    }).catch((e) => {
      // A model that hangs rests five minutes so the next one answers instead of the provider stalling on it.
      if (e?.name === "TimeoutError" && models.length > 1) resting.set(name + " " + model, Date.now() + 300000);
      throw e;
    });
  };
  return {
    name,
    get model() {
      return ready() ?? models[0] ?? "";
    },
    validateConfiguration,
    getModels: () => models,
    getQuotaState: () => state,
    health: () =>
      validateConfiguration() &&
      !!ready() &&
      (!state.until_at || +new Date(state.until_at) <= Date.now()) &&
      (providerLimits() || (
        state.rpm < limit(name, "RPM") &&
        state.rpd < limit(name, "RPD") &&
        state.tpm + reservationTokens <= limit(name, "TPM") &&
        state.tpd + reservationTokens <= limit(name, "TPD")
      )),
    // Keep well below the 15s database timeout for a writer waiting on lock 6111.
    rank: (prompt, timeout = 9000, data) => submit(prompt, timeout, true, data),
    generate: prompt => submit(prompt, 9000),
  };
}
export function delay(value: string | null) {
  if (!value) return 0;
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value) * 1000;
  if (/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/.test(value))
    return Array.from(value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)).reduce(
      (n, m) =>
        n +
        Number(m[1]) *
          ({ ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 } as any)[m[2]],
      0,
    );
  return /^\d/.test(value)
    ? 0
    : Math.max(0, Date.parse(value) - Date.now()) || 0;
}
function resetDelay(value: string | null) {
  const ms = value && /^(?:\d{10}|\d{13})$/.test(value)
    ? Number(value) * (value.length === 10 ? 1000 : 1) - Date.now()
    : delay(value);
  // Keep valid multi-day resets. Malformed metadata must not produce an unsavable date.
  return ms > 0 && new Date(Date.now()+ms).getUTCFullYear() <= 9999 ? ms : 0;
}
// Some free models wrap the JSON object in prose or a code fence. Valid JSON is parsed unchanged.
export function parseReply(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  }
}
// Discovery and drafting share the same durable attempt accounting and provider waits.
export async function cloudCall<T>(
  p: Provider, send: () => Promise<Response>, accept: (value: any) => T | undefined,
  record: (u: Usage, reservation?: number) => Promise<void>,
  reserve?: (u: Usage) => Promise<number | undefined>,
): Promise<T | undefined> {
  if (!p.health()) return;
  const name = p.name;
  const usage: Usage = {
    name,
    model: p.model,
    status: "error",
    ms: 0,
    // A timeout may still have consumed the reserved tokens remotely.
    tokens: reservationTokens,
  };
  // Fail before dispatch if the durable reservation cannot be recorded.
  const reservation = await reserve?.({ ...usage, status: "pending" });
  if (reserve && (reservation === undefined || !Number.isSafeInteger(reservation) || reservation < 1)) return;
  const start = performance.now();
  let out: T | undefined;
  try {
    // Capture the selected model before the request can put it on cooldown.
    usage.model = p.model;
    const res = await send();
    const h = res.headers,
      remaining =
        h.get("x-ratelimit-remaining-requests") ??
        h.get("x-ratelimit-remaining"),
      reset =
        h.get("x-ratelimit-reset-requests") ?? h.get("x-ratelimit-reset"),
      retry = h.get("retry-after");
    usage.remaining = remaining?.slice(0, 25);
    usage.reset = reset?.slice(0, 60);
    usage.retry = retry?.slice(0, 60);
    if (
      !res.ok ||
      remaining === "0" ||
      h.get("x-ratelimit-remaining-tokens") === "0"
    ) {
      usage.until = new Date(
        Date.now() + Math.max(
          Math.min(86400000, delay(retry)),
          // A 400 can include a refill timer even with requests remaining. A 429 with requests left is a short token limit.
          remaining === "0" || (res.status === 429 && remaining == null) ? resetDelay(reset) : 0,
          res.status === 429 || h.get("x-ratelimit-remaining-tokens") === "0"
            ? resetDelay(h.get("x-ratelimit-reset-tokens")) : 0,
          res.status === 402 ? 86400000 : 60000,
        ),
      );
    }
    // A model that used its last request rests alone. The provider waits only once every model rests.
    if (res.ok && remaining === "0" && usage.until && p.getModels().length > 1) {
      resting.set(name + " " + usage.model, +usage.until);
      if (p.getModels().some((m) => (resting.get(name + " " + m) ?? 0) <= Date.now())) usage.until = undefined;
    }
    // A valid server deadline can exceed the fallback window on long outages.
    const deadline = new ProviderHttpError(res.status, retry).retryAt;
    if (deadline && (!usage.until || deadline > usage.until)) usage.until = deadline;
    if (res.status === 429 || res.status === 503) {
      const hint = await retryHint(res);
      const models = p.getModels();
      if (models.length > 1) {
        const pause = Math.max(15000, hint || (res.status === 429 ? 600000 : 60000));
        resting.set(name + " " + usage.model, Date.now() + pause);
      }
      // Preserve a body-only reset when there is no alternative model.
      if (hint && !retry && !models.some(m => m !== usage.model && (resting.get(name + " " + m) ?? 0) <= Date.now())) {
        const wait = new Date(Date.now() + hint);
        if (!usage.until || wait > usage.until) usage.until = wait;
      }
    }
    if (!res.ok) {
      usage.status = "HTTP " + res.status;
      await res.body?.cancel();
    } else {
      usage.status = "Invalid output";
      const v: any = await res.json();
      const tokens =
        v?.usageMetadata?.totalTokenCount ?? v?.usage?.total_tokens;
      // Malformed metadata must never roll back the successful fallback draft.
      if (Number.isSafeInteger(tokens) && tokens > 0 && tokens <= 100000)
        usage.tokens = tokens;
      out = accept(parseReply(
        // Gemma returns its reasoning as a separate part before the answer.
        v.candidates?.[0]?.content?.parts?.filter((part: any) => !part.thought).map((part: any) => part.text ?? "").join("") ??
        v.choices?.[0]?.message?.content));
      if (out !== undefined) usage.status = "ok";
    }
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError")
      usage.status = "Timeout";
    else if (usage.status === "error") usage.status = "Unavailable";
  }
  // A hung request is usually one slow reply while the provider answers others, so it pauses the provider briefly.
  if (!out && !usage.until) usage.until = new Date(Date.now() + (usage.status === "Timeout" ? 15000 : 60000));
  usage.ms = Math.round(performance.now() - start);
  await record(usage, reservation);
  return out;
}
export async function route(
  c: Context,
  providers: Provider[],
  record: (u: Usage, reservation?: number) => Promise<void>,
  local?: () => number | undefined,
  order = env.AI_PROVIDER_PRIORITY ||
    "gemini,groq,mistral,openrouter,local,rules",
  reserve?: (u: Usage) => Promise<number | undefined>,
): Promise<Draft & { provider: string; learner?: false }> {
  const choices = [write(c), write(c, 1)];
  if (!choices.every((d) => valid(d, choices, c.channel)))
    throw Error("Review template wording");
  for (const name of new Set([
    ...order.split(",").map((n) => n.trim()),
    "rules",
  ])) {
    if (name === "rules") {
      await record({ name, model: "template", status: "ok", tokens: 0, ms: 0 });
      return { ...choices[0], provider: name };
    }
    if (name === "local") {
      try {
        const i = local?.();
        if (i !== undefined && choices[i]) {
          await record({
            name,
            model: "centroid",
            status: "ok",
            tokens: 0,
            ms: 0,
          });
          return { ...choices[i], provider: name };
        }
      } catch {}
      continue;
    }
    const p = providers.find((p) => p.name === name);
    if (!p?.health()) continue;
    const out = await cloudCall(p, () => p.generate(writingPrompt(c)), (value) => written(value, choices),
      record, reserve);
    if (out) return { ...out, provider: name };
  }
  throw Error("Missing fallback");
}
