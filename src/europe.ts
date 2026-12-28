// Native requests for languages beyond the core 24, so every country's main language is covered. A country never selects the language.
type Language = {
  seed: [string, string, string, string, string, string, string];
  exam: string;
  request: RegExp;
  goal: RegExp;
  exclude: RegExp;
  // Searches for wanting to learn English, an English course and an app to learn it.
  wants: [string, string, string];
  // Other spellings that name English, including the English word in code-switched posts.
  marker?: RegExp;
};
export const european: Language[] = [
  {
    seed: ["ro", "Romanian", "Caut", "englez", "un profesor de engleză", "cursuri de engleză pentru serviciu", "lecții de engleză pentru interviu"],
    exam: "Caut un profesor pentru IELTS",
    request: /\b(?:caut|am nevoie|vreau sa|imi recomanda cineva)\b/, goal: /profesor|meditatii|curs|lectii|invat|pregat|exers/,
    exclude: /nu (?:caut|vreau)|ofer|angajam|angajare|pentru a lucra la|scoala noastra|caut elevi|traducator/,
    wants: ["Vreau să învăț engleza", "curs de engleză online", "aplicație pentru a învăța engleza"],
  },
  {
    seed: ["cs", "Czech", "Hledám", "anglič", "učitele angličtiny", "kurz angličtiny do práce", "lekce angličtiny na pohovor"],
    exam: "Hledám lektora na přípravu k IELTS",
    request: /\b(?:hledam|potrebuji|potrebuju|chci|doporuci nekdo)\b/, goal: /ucitel|lektor|dou[cč]|kurz|lekce|naucit|procvic|priprav/,
    exclude: /nehledam|nabizim|prijmeme|volne misto|prekladatel/,
    wants: ["Chci se naučit anglicky", "kurz angličtiny online", "aplikace na učení angličtiny"],
  },
  {
    seed: ["el", "Greek", "Ψάχνω", "αγγλικ", "καθηγητή αγγλικών", "μαθήματα αγγλικών για τη δουλειά", "μαθήματα αγγλικών για συνέντευξη"],
    exam: "Ψάχνω καθηγητή για προετοιμασία IELTS",
    request: /ψαχνω|χρειαζομαι|θελω να|αναζητω/, goal: /καθηγητ|μαθημα|μαθω|εξασκη|προετοιμα/,
    exclude: /δεν (?:ψαχνω|θελω)|παραδιδω|προσληψη|μεταφραστ/,
    wants: ["Θέλω να μάθω αγγλικά", "μαθήματα αγγλικών online", "εφαρμογή για να μάθω αγγλικά"],
  },
  {
    seed: ["hu", "Hungarian", "Keresek", "angol", "egy angoltanárt", "angolórákat munkához", "angoltanárt állásinterjúra"],
    exam: "Tanárt keresek IELTS felkészítéshez",
    request: /\b(?:keresek|szeretnek|szuksegem van|tudtok ajanlani)\b/, goal: /tanar|angolora|tanfolyam|tanul|gyakorol|felkesz/,
    exclude: /nem (?:keresek|szeretnek)|vallalok|munkat keresek|allasajanlat/,
    wants: ["Szeretnék angolul tanulni", "angol tanfolyam online", "alkalmazás angol tanuláshoz"],
  },
  {
    seed: ["sv", "Swedish", "Jag söker", "engelsk", "en lärare i engelska", "engelskkurs för jobbet", "engelsklektioner inför en jobbintervju"],
    exam: "Jag söker en lärare inför IELTS",
    request: /\bjag (?:soker|behover|vill|letar efter)\b/, goal: /larare|lektion|kurs|lara mig|ova|forbered/,
    exclude: /\binte\b|erbjuder|anstaller|ledigt jobb/,
    wants: ["Jag vill lära mig engelska", "engelskakurs online", "app för att lära sig engelska"],
  },
  {
    seed: ["da", "Danish", "Jeg søger", "engelsk", "en engelsklærer", "engelskundervisning til arbejdet", "engelsktimer til en jobsamtale"],
    exam: "Jeg søger en lærer til IELTS",
    request: /jeg (?:søger|har brug for|vil gerne|leder efter)/, goal: /lærer|undervisning|engelsktimer|kursus|lære|øve|forbered/,
    exclude: /\bikke\b|tilbyder|ansætter|ledig stilling/,
    wants: ["Jeg vil gerne lære engelsk", "engelskkursus online", "app til at lære engelsk"],
  },
  {
    seed: ["no", "Norwegian", "Jeg søker", "engelsk", "en engelsklærer", "engelskkurs for jobben", "engelsktimer før jobbintervju"],
    exam: "Jeg søker en lærer til IELTS",
    request: /jeg (?:søker|trenger|vil|leter etter)/, goal: /lærer|engelsktimer|kurs|undervisning|lære|øve|forbered/,
    exclude: /\bikke\b|tilbyr|ansetter|ledig stilling/,
    wants: ["Jeg vil lære engelsk", "engelskkurs på nett", "app for å lære engelsk"],
  },
  {
    seed: ["fi", "Finnish", "Etsin", "englan", "englannin opettajaa", "englannin kurssia työhön", "englannin opetusta työhaastatteluun"],
    exam: "Etsin opettajaa IELTS-kokeeseen",
    request: /\b(?:etsin|tarvitsen|haluan|voiko joku suositella)\b/, goal: /opettaja|kurssi|opetus|oppia|harjoit|valmistaut/,
    exclude: /en (?:etsi|tarvitse)|tarjoan|haemme|tyopaikka/,
    wants: ["Haluan oppia englantia", "englannin kurssi verkossa", "sovellus englannin oppimiseen"],
  },
  {
    seed: ["bg", "Bulgarian", "Търся", "английск", "учител по английски", "курс по английски за работа", "уроци по английски за интервю"],
    exam: "Търся учител за подготовка за IELTS",
    request: /търся|имам нужда|искам да|препоръчаите/, goal: /учител|преподавател|курс|уроци|науча|упражня|подготов/,
    exclude: /не търся|предлагам|назначаваме|обява за работа/,
    wants: ["Искам да науча английски", "курс по английски онлайн", "приложение за учене на английски"],
  },
  {
    seed: ["hr", "Croatian", "Tražim", "englesk", "učitelja engleskog", "tečaj engleskog za posao", "poduku iz engleskog za razgovor za posao"],
    exam: "Tražim poduku za IELTS",
    request: /\b(?:trazim|trebam|zelim)\b/, goal: /ucitelj|tecaj|poduk|instrukcij|nauciti|vjezb/,
    exclude: /ne trazim|nudim|zaposljavamo|trazim posao/,
    wants: ["Želim naučiti engleski", "tečaj engleskog online", "aplikacija za učenje engleskog"],
  },
  {
    seed: ["sr", "Serbian", "Tražim", "englesk", "profesora engleskog", "kurs engleskog za posao", "časove engleskog za razgovor za posao"],
    exam: "Tražim časove za IELTS",
    request: /\b(?:trazim|treba mi|zelim)\b/, goal: /profesor|kurs|casov|naucim|vezba/,
    exclude: /ne trazim|nudim|zaposljavamo|trazim posao/,
    wants: ["Želim da naučim engleski", "kurs engleskog onlajn", "aplikacija za učenje engleskog"],
  },
  {
    seed: ["sk", "Slovak", "Hľadám", "anglič", "učiteľa angličtiny", "kurz angličtiny do práce", "hodiny angličtiny na pohovor"],
    exam: "Hľadám učiteľa na prípravu na IELTS",
    request: /\b(?:hladam|potrebujem|chcem)\b/, goal: /ucitel|lektor|kurz|hodin|douc|naucit|precvic|priprav/,
    exclude: /nehladam|ponukam|prijmeme|volne miesto/,
    wants: ["Chcem sa naučiť anglicky", "kurz angličtiny online", "aplikácia na učenie angličtiny"],
  },
  {
    seed: ["sl", "Slovenian", "Iščem", "angleš", "učitelja angleščine", "tečaj angleščine za delo", "ure angleščine za razgovor za službo"],
    exam: "Iščem učitelja za pripravo na IELTS",
    request: /\b(?:iscem|potrebujem|zelim)\b/, goal: /ucitelj|tecaj|ure |nauciti|vadi|priprav/,
    exclude: /ne iscem|ponujam|zaposlimo|iscem delo/,
    wants: ["Želim se naučiti angleščino", "tečaj angleščine na spletu", "aplikacija za učenje angleščine"],
  },
  {
    seed: ["ca", "Catalan", "Busco", "anglès", "un professor d’anglès", "classes d’anglès per a la feina", "classes d’anglès per a una entrevista"],
    exam: "Busco un professor per preparar l’IELTS",
    request: /\b(?:busco|necessito|vull|em recomaneu)\b/, goal: /professor|classes|curs|aprendre|practicar|preparar/,
    exclude: /no (?:busco|vull)|ofereixo|soc professor|busco alumnes/,
    wants: ["Vull aprendre anglès", "curs d’anglès en línia", "aplicació per aprendre anglès"],
  },
  {
    seed: ["lt", "Lithuanian", "Ieškau", "anglų", "anglų kalbos mokytojo", "anglų kalbos kursų darbui", "anglų kalbos pamokų darbo pokalbiui"],
    exam: "Ieškau mokytojo pasiruošti IELTS",
    request: /\b(?:ieskau|man reikia|noriu)\b/, goal: /mokytoj|kurs|pamok|ismokti|praktiku|pasiruos/,
    exclude: /neieskau|siulau|samdome|ieskau darbo/,
    wants: ["Noriu išmokti anglų kalbą", "anglų kalbos kursai internetu", "programėlė anglų kalbai mokytis"],
  },
  {
    seed: ["lv", "Latvian", "Meklēju", "angļu", "angļu valodas skolotāju", "angļu valodas kursus darbam", "angļu valodas nodarbības darba intervijai"],
    exam: "Meklēju skolotāju IELTS eksāmenam",
    request: /\b(?:mekleju|man vajag|velos)\b/, goal: /skolotaj|kurs|nodarb|iemacities|vingrin|sagatav/,
    exclude: /nemekleju|piedavaju|pienemam darba|mekleju darbu/,
    wants: ["Vēlos iemācīties angļu valodu", "angļu valodas kursi tiešsaistē", "lietotne angļu valodas mācībām"],
  },
  {
    seed: ["is", "Icelandic", "Ég er að leita að", "ensku", "enskukennara", "enskunámskeiði fyrir vinnuna", "enskutímum fyrir atvinnuviðtal"],
    exam: "Ég er að leita að kennara fyrir IELTS",
    request: /ég er að leita að|ég þarf|ég vil|getur einhver mælt með/, goal: /kennar|kennsl|námskeið|enskutím|læra|æfa|undirbú/,
    exclude: /\bekki\b|ég býð|við bjóðum|ég kenni|ráðum í|laus staða|laust starf/,
    wants: ["Ég vil læra ensku", "enskunámskeið á netinu", "app til að læra ensku"],
  },
  {
    seed: ["sq", "Albanian", "Kërkoj", "anglisht", "një mësues të anglishtes", "kurs anglishteje për punë", "mësime anglishteje për intervistë pune"],
    exam: "Kërkoj mësues për përgatitjen e IELTS",
    request: /\b(?:kërkoj|kam nevojë|dua të|më rekomandoni)\b/, goal: /mësues|kurs|mësim|mëso|praktik|përgatit/,
    exclude: /nuk (?:kërkoj|dua)|ofroj|punësojmë|vend pune|jap mësime/,
    wants: ["Dua të mësoj anglisht", "kurs anglishteje online", "aplikacion për të mësuar anglisht"],
  },
  {
    seed: ["mk", "Macedonian", "Барам", "англиск", "професор по англиски", "курс по англиски за работа", "часови по англиски за интервју"],
    exam: "Барам професор за подготовка за IELTS",
    request: /барам|ми треба|сакам да|ми препорачувате/, goal: /професор|наставник|курс|часови|научам|вежбам|подготов/,
    exclude: /не барам|нудам|држам часови|вработуваме|оглас за работа/,
    wants: ["Сакам да научам англиски", "курс по англиски онлајн", "апликација за учење англиски"],
  },
  {
    seed: ["et", "Estonian", "Otsin", "inglise", "inglise keele õpetajat", "inglise keele kursust tööks", "inglise keele tunde tööintervjuuks"],
    exam: "Otsin õpetajat IELTS-i ettevalmistuseks",
    request: /\b(?:otsin|vajan|tahan|soovin|oskab keegi soovitada)\b/, goal: /õpetaja|kursus|tund|õppida|harjutada|ettevalmist/,
    exclude: /\bei otsi\b|pakun|anname tunde|võtame tööle|töökuulutus|otsin tööd/,
    wants: ["Tahan õppida inglise keelt", "inglise keele kursus veebis", "äpp inglise keele õppimiseks"],
  },
  {
    seed: ["ka", "Georgian", "ვეძებ", "ინგლისურ", "ინგლისურის მასწავლებელს", "ინგლისურის კურსს სამსახურისთვის", "ინგლისურის გაკვეთილებს გასაუბრებისთვის"],
    exam: "ვეძებ მასწავლებელს IELTS-ისთვის მოსამზადებლად",
    request: /ვეძებ|მჭირდება|მინდა|მირჩიეთ/, goal: /მასწავლებ|რეპეტიტორ|კურს|გაკვეთილ|სწავლ|ვარჯიშ|მოსამზადებ/,
    exclude: /არ ვეძებ|გთავაზობთ|ვასწავლი|ვაკანსია|ვეძებთ თანამშრომელს/,
    wants: ["მინდა ინგლისურის სწავლა", "ინგლისურის კურსი ონლაინ", "აპლიკაცია ინგლისურის სასწავლად"],
  },
  {
    seed: ["hy", "Armenian", "Փնտրում եմ", "անգլերեն", "անգլերենի ուսուցիչ", "անգլերենի դասընթաց աշխատանքի համար", "անգլերենի դասեր հարցազրույցի համար"],
    exam: "Փնտրում եմ ուսուցիչ IELTS-ի նախապատրաստման համար",
    request: /փնտրում եմ|ինձ պետք է|ուզում եմ|խորհուրդ տվեք/, goal: /ուսուցիչ|դասընթաց|դասեր|պարապմունք|կրկնուսույց|սովորել|պարապել|նախապատրաստ/,
    exclude: /չեմ փնտրում|առաջարկում ենք|դասավանդում եմ|աշխատանքի ենք ընդունում|թափուր աշխատատեղ/,
    wants: ["Ուզում եմ սովորել անգլերեն", "անգլերենի դասընթաց առցանց", "հավելված անգլերեն սովորելու համար"],
  },
  {
    seed: ["az", "Azerbaijani", "Mənə", "ingilis", "ingilis dili müəllimi lazımdır", "iş üçün ingilis dili kursu lazımdır", "müsahibə üçün ingilis dili dərsləri lazımdır"],
    exam: "IELTS hazırlığı üçün müəllim axtarıram",
    request: /axtarıram|lazımdır|istəyirəm|tövsiyə edin|məsləhət görün/, goal: /müəllim|repetitor|kurs|dərs|öyrən|məşq|hazırl/,
    exclude: /axtarmıram|təklif edirik|dərs deyirəm|işə qəbul|vakansiya/,
    wants: ["İngilis dilini öyrənmək istəyirəm", "ingilis dili kursu onlayn", "ingilis dili öyrənmək üçün tətbiq"],
  },
  {
    seed: ["kk", "Kazakh", "Маған", "ағылшын", "ағылшын тілі мұғалімі керек", "жұмысқа арналған ағылшын тілі курсы керек", "сұхбатқа дайындалу үшін ағылшын сабақтары керек"],
    exam: "IELTS-ке дайындалу үшін мұғалім іздеймін",
    request: /іздеймін|керек|қажет|үйренгім келеді|ұсына аласыздар ма/, goal: /мұғалім|оқытушы|репетитор|курс|сабақ|үйрен|жаттығ|дайындал/,
    exclude: /іздемеймін|ұсынамыз|сабақ беремін|жұмысқа шақырамыз|вакансия/,
    wants: ["Ағылшын тілін үйренгім келеді", "ағылшын тілі курсы онлайн", "ағылшын тілін үйренуге арналған қосымша"],
  },
  {
    seed: ["ky", "Kyrgyz", "Мага", "англис", "англис тили мугалими керек", "иш үчүн англис тили курсу керек", "маекке даярдануу үчүн англис тили сабактары керек"],
    exam: "IELTSке даярдануу үчүн мугалим издеп жатам",
    request: /издеп жатам|издейм|керек|үйрөнгүм келет|сунуштап койгула/, goal: /мугалим|репетитор|курс|сабак|үйрөн|машыг|даярдан/,
    exclude: /издебейм|сунуштайбыз|сабак берем|жумушка чакырабыз|вакансия/,
    wants: ["Англис тилин үйрөнгүм келет", "англис тили курсу онлайн", "англис тилин үйрөнүү үчүн тиркеме"],
  },
  {
    seed: ["tg", "Tajik", "Ман", "англисӣ", "муаллими забони англисӣ меҷӯям", "курси забони англисӣ барои кор меҷӯям", "дарсҳои забони англисӣ барои мусоҳиба меҷӯям"],
    exam: "Барои омодагӣ ба IELTS муаллим меҷӯям",
    request: /меҷӯям|лозим аст|даркор аст|мехоҳам|маслиҳат диҳед/, goal: /муаллим|омӯзгор|курс|дарс|омӯз|машқ|омода/,
    exclude: /намеҷӯям|пешниҳод мекунем|дарс медиҳам|ба кор қабул|ҷои корӣ/,
    wants: ["Мехоҳам забони англисиро омӯзам", "курси забони англисӣ онлайн", "барнома барои омӯзиши забони англисӣ"],
  },
  {
    seed: ["tk", "Turkmen", "Maňa", "iňlis", "iňlis dili mugallymy gerek", "iş üçin iňlis dili kursy gerek", "iş söhbetdeşligi üçin iňlis dili sapaklary gerek"],
    exam: "IELTS-e taýýarlanmak üçin mugallym gözleýärin",
    request: /maňa .{0,60}gerek|gözleýärin|isleýärin|maslahat beriň/, goal: /mugallym|kurs|sapak|öwren|türgenleş|taýýarlan/,
    exclude: /gözlemeýärin|hödürleýäris|sapak berýärin|işe alýarys/,
    wants: ["Iňlis dilini öwrenmek isleýärin", "iňlis dili kursy onlaýn", "iňlis dilini öwrenmek üçin programma"],
  },
  {
    seed: ["uz", "Uzbek", "Menga", "ingliz", "ingliz tili o'qituvchisi kerak", "ish uchun ingliz tili kursi kerak", "suhbatga tayyorlanish uchun ingliz tili darslari kerak"],
    exam: "IELTS imtihoniga tayyorlanish uchun o'qituvchi qidiryapman",
    request: /qidiryapman|qidirayapman|kerak|o.?rganmoqchiman|tavsiya qiling|maslahat bering/, goal: /o.?qituvchi|ustoz|repetitor|kurs|dars|o.?rgan|mashq|tayyorlan/,
    exclude: /qidirmayapman|taklif qilamiz|dars beraman|ishga taklif|vakansiya/,
    wants: ["Ingliz tilini o'rganmoqchiman", "ingliz tili kursi onlayn", "ingliz tilini o'rganish uchun ilova"],
  },
  {
    seed: ["mn", "Mongolian", "Би", "англи хэл", "англи хэлний багш хайж байна", "ажилд зориулсан англи хэлний сургалт хайж байна", "ярилцлагад бэлдэх англи хэлний хичээл хайж байна"],
    exam: "Би IELTS-д бэлдэх багш хайж байна",
    request: /хайж байна|хэрэгтэй|сурмаар байна|зөвлөөч|санал болгоно уу/, goal: /багш|сургалт|хичээл|курс|сурах|сурмаар|дадлага|бэлд/,
    exclude: /хайхгүй|санал болгож байна|хичээл заана|ажилд авна|ажлын байр/,
    wants: ["Би англи хэл сурмаар байна", "англи хэлний сургалт онлайн", "англи хэл сурах апп"],
  },
  {
    seed: ["ps", "Pashto", "زه", "انګلیس", "د انګلیسي ژبې ښوونکی لټوم", "د کار لپاره د انګلیسي ژبې کورس لټوم", "د مرکې لپاره د انګلیسي ژبې درسونه لټوم"],
    exam: "زه د IELTS د چمتووالي لپاره ښوونکی لټوم",
    request: /لټوم|پکار دی|ضرورت لرم|غواړم/, goal: /ښوونک|استاد|کورس|ټولګي|درس|زده کړ|تمرین|چمتو/,
    exclude: /(?:^|\s)نه لټوم|وړاندې کوو|درس ورکوم|استخدام|دنده/,
    wants: ["زه غواړم انګلیسي زده کړم", "د انګلیسي ژبې انلاین کورس", "د انګلیسي زده کړې اپلیکیشن"],
    marker: /انګرېز|انگلیسي|انگرېزي/,
  },
  {
    seed: ["ne", "Nepali", "मलाई", "ग्रेजी", "अंग्रेजी शिक्षक चाहियो", "कामका लागि अंग्रेजी कक्षा चाहियो", "अन्तर्वार्ताका लागि अंग्रेजी अभ्यास चाहियो"],
    exam: "मलाई IELTS तयारीका लागि शिक्षक चाहियो",
    request: /चाहियो|खोज्दै छु|खोजिरहेको छु|सिक्न चाहन्छु|पढ्न चाहन्छु|सुझाव दिनुहोस्/, goal: /शिक्षक|ट्युसन|ट्यूसन|कक्षा|कोर्स|सिक्न|अभ्यास|तयारी/,
    exclude: /चाहिँदैन|पढाउँछु|सिकाउँछौं|भर्ना खुला|जागिर|शिक्षक आवश्यकता/,
    wants: ["म अंग्रेजी सिक्न चाहन्छु", "अंग्रेजी कोर्स अनलाइन", "अंग्रेजी सिक्ने एप"],
    marker: /इंग्लिश|english/,
  },
  {
    seed: ["si", "Sinhala", "මට", "රීසි", "ඉංග්‍රීසි ගුරුවරයෙක් ඕනේ", "රැකියාව සඳහා ඉංග්‍රීසි පාඨමාලාවක් ඕනේ", "සම්මුඛ පරීක්ෂණයට ඉංග්‍රීසි පන්ති ඕනේ"],
    exam: "මට IELTS සඳහා ගුරුවරයෙක් ඕනේ",
    request: /ඕනේ|අවශ්|හොයනවා|සොයනවා|ඉගෙන ගන්න කැමතියි|යෝජනා කරන්න/, goal: /ගුරු|පන්ති|පාඨමාලා|ඉගෙන|පුහුණු|සූදානම්|ටියුෂන්/,
    exclude: /ඕනේ නැහැ|උගන්වනවා|පන්ති පවත්වනවා|රැකියා අවස්ථා|බඳවා ගැනේ/,
    wants: ["මට ඉංග්‍රීසි ඉගෙන ගන්න ඕනේ", "ඉංග්‍රීසි පාඨමාලා online", "ඉංග්‍රීසි ඉගෙන ගන්න app එකක්"],
    marker: /ඉංග්ලිෂ්|english/,
  },
  {
    seed: ["my", "Burmese", "ကျွန်ုပ်", "ဂလိပ်", "အင်္ဂလိပ်စာ ဆရာ ရှာနေပါတယ်", "အလုပ်အတွက် အင်္ဂလိပ်စာ သင်တန်း ရှာနေပါတယ်", "အင်တာဗျူးအတွက် အင်္ဂလိပ်စာ သင်ခန်းစာ ရှာနေပါတယ်"],
    exam: "IELTS အတွက် ဆရာ ရှာနေပါတယ်",
    request: /ရှာနေ|လိုချင်|လိုအပ်|သင်ချင်|လေ့လာချင်|အကြံပေးပါ/, goal: /ဆရာ|သင်တန်း|သင်ခန်းစာ|လေ့လာ|သင်ယူ|လေ့ကျင့်|ပြင်ဆင်/,
    exclude: /မလိုပါ|သင်ပေးပါတယ်|သင်တန်းဖွင့်|ဝန်ထမ်းခေါ်|အလုပ်ခေါ်/,
    wants: ["အင်္ဂလိပ်စာ လေ့လာချင်ပါတယ်", "အင်္ဂလိပ်စာ အွန်လိုင်း သင်တန်း", "အင်္ဂလိပ်စာ လေ့လာဖို့ app"],
  },
  {
    seed: ["lo", "Lao", "ຂ້ອຍ", "ອັງກິດ", "ຊອກຫາຄູສອນພາສາອັງກິດ", "ຊອກຫາຫຼັກສູດພາສາອັງກິດສຳລັບວຽກ", "ຊອກຫາບົດຮຽນພາສາອັງກິດສຳລັບການສຳພາດ"],
    exam: "ຂ້ອຍຊອກຫາຄູສອນ IELTS",
    request: /ຊອກຫາ|ຕ້ອງການ|ຢາກຮຽນ|ຊ່ວຍແນະນຳ/, goal: /ຄູ|ຫຼັກສູດ|ຮຽນ|ຝຶກ|ກຽມ/,
    exclude: /ບໍ່ຕ້ອງການ|ຮັບສອນ|ເປີດສອນ|ຮັບສະໝັກ/,
    wants: ["ຢາກຮຽນພາສາອັງກິດ", "ຫຼັກສູດພາສາອັງກິດອອນລາຍ", "ແອັບຮຽນພາສາອັງກິດ"],
  },
  {
    seed: ["km", "Khmer", "ខ្ញុំ", "អង់គ្លេស", "ត្រូវការគ្រូបង្រៀនភាសាអង់គ្លេស", "ត្រូវការវគ្គសិក្សាភាសាអង់គ្លេសសម្រាប់ការងារ", "ត្រូវការមេរៀនភាសាអង់គ្លេសសម្រាប់សម្ភាសន៍ការងារ"],
    exam: "ខ្ញុំកំពុងរកគ្រូបង្រៀន IELTS",
    request: /ត្រូវការ|កំពុងរក|ស្វែងរក|ចង់រៀន|សូមណែនាំ/, goal: /គ្រូ|វគ្គ|មេរៀន|រៀន|ហ្វឹកហាត់|ត្រៀម/,
    exclude: /មិនត្រូវការ|ទទួលបង្រៀន|បើកវគ្គ|ជ្រើសរើសបុគ្គលិក|ប្រាក់ខែ/,
    wants: ["ខ្ញុំចង់រៀនភាសាអង់គ្លេស", "វគ្គសិក្សាភាសាអង់គ្លេសអនឡាញ", "កម្មវិធីរៀនភាសាអង់គ្លេស"],
  },
  {
    seed: ["ms", "Malay", "Saya perlukan", "inggeris", "cikgu Bahasa Inggeris", "kursus Bahasa Inggeris untuk kerja", "kelas Bahasa Inggeris untuk temu duga"],
    exam: "Saya perlukan cikgu untuk persediaan IELTS",
    request: /\b(?:perlukan|saya nak|nak (?:belajar|cari)|sesiapa (?:boleh|ada|tahu)|cari cikgu)\b/, goal: /\b(?:cikgu|tutor|tuisyen|kelas|kursus|belajar|latihan|persediaan)\b/,
    exclude: /\b(?:tak (?:perlu|nak)|tidak perlukan|kami menawarkan|saya mengajar|ambil pelajar|jawatan kosong|kekosongan)\b/,
    wants: ["Saya nak belajar Bahasa Inggeris", "kursus Bahasa Inggeris online", "aplikasi untuk belajar Bahasa Inggeris"],
    marker: /\benglish\b/,
  },
  {
    seed: ["tl", "Tagalog", "Naghahanap ako ng", "ingles", "guro sa Ingles", "kurso sa Ingles para sa trabaho", "klase sa Ingles para sa job interview"],
    exam: "Naghahanap ako ng tutor para sa IELTS",
    request: /\b(?:naghahanap (?:ako|kami)|kailangan (?:ko|namin)|gusto (?:kong|ko ng)|may (?:marerekomenda|mairerekomenda))\b/, goal: /\b(?:guro|tutor|kurso|klase|leksyon|matuto|mag-?aral|magpraktis|praktis|review)/,
    exclude: /\b(?:hindi (?:ko kailangan|naghahanap)|nagtuturo ako|tumatanggap (?:kami|ako) ng|we are hiring|hiring)\b/,
    wants: ["Gusto kong matuto ng Ingles", "kurso sa Ingles online", "app para matuto ng Ingles"],
    marker: /\benglish\b/,
  },
  {
    seed: ["he", "Hebrew", "מחפש", "אנגלית", "מורה לאנגלית", "קורס אנגלית לעבודה", "שיעורי אנגלית לראיון עבודה"],
    exam: "מחפש מורה להכנה ל-IELTS",
    request: /מחפש|צריך|צריכ|רוצה ל|ממליצים|מכירים|דרוש/, goal: /מורה|שיעור|קורס|תגבור|ללמוד|לתרגל|הכנה/,
    // "דרוש מורה לאנגלית לבית ספר" is a school vacancy. A parent can still seek a private teacher.
    exclude: /לא מחפש|לא צריכ|אני מציע|אנחנו מציעים|אני מלמד|מעביר שיעורי|מעבירה שיעורי|משרה|ל(?:בית (?:ה)?ספר|בתי ספר|חטיבת ביניים|תיכון|צוות ההוראה)|דרוש(?:ה|ים|ות)? (?:מורה|מורים|מורות)(?!.*(?:פרטי|לילד|לבן שלי|לבת שלי|לבני|לבתי|עבורי))|קורות חיים|להצטרף לצוות|גיוס מורים|מגייסים/,
    wants: ["רוצה ללמוד אנגלית", "קורס אנגלית אונליין", "אפליקציה ללמוד אנגלית"],
  },
  {
    seed: ["am", "Amharic", "እኔ", "እንግሊዝ", "የእንግሊዝኛ አስተማሪ እፈልጋለሁ", "ለስራ የእንግሊዝኛ ኮርስ እፈልጋለሁ", "ለቃለ መጠይቅ የእንግሊዝኛ ትምህርት እፈልጋለሁ"],
    exam: "ለIELTS ዝግጅት አስተማሪ እፈልጋለሁ",
    request: /እፈልጋለሁ|እየፈለግሁ ነው|ያስፈልገኛል|ጠቁሙኝ/, goal: /አስተማሪ|መምህር|ኮርስ|ትምህርት|መማር|ልምምድ|ዝግጅት|ቲዩተር/,
    exclude: /አልፈልግም|እናስተምራለን|አስተምራለሁ|ቅጥር|ክፍት የስራ ቦታ/,
    wants: ["እንግሊዝኛ መማር እፈልጋለሁ", "የእንግሊዝኛ ኮርስ በኦንላይን", "እንግሊዝኛ ለመማር አፕ"],
  },
  {
    seed: ["so", "Somali", "Waxaan raadinayaa", "ingiriis", "macallin af-Ingiriisi", "koorso af-Ingiriisi shaqada", "casharro af-Ingiriisi waraysiga shaqada"],
    exam: "Waxaan raadinayaa macallin IELTS",
    request: /\b(?:waxaan (?:raadinayaa|u baahanahay|doonayaa|rabaa)|ma jiraa qof|igu tali)/, goal: /\b(?:macallin|koorso|cashar|fasal|bart|baran|tababar|diyaar|layli)/,
    exclude: /\b(?:uma baahni|waan dhigaa|waxaan bixinaa|shaqo bannaan|is diiwaangeli)/,
    wants: ["Waxaan rabaa inaan barto af-Ingiriisi", "koorso af-Ingiriisi online", "app lagu barto af-Ingiriisi"],
    marker: /\benglish\b/,
  },
  {
    seed: ["sw", "Swahili", "Natafuta", "ngereza", "mwalimu wa Kiingereza", "kozi ya Kiingereza kwa ajili ya kazi", "masomo ya Kiingereza kwa ajili ya usaili"],
    exam: "Natafuta mwalimu wa kunisaidia kujiandaa kwa IELTS",
    request: /\b(?:natafuta|tunatafuta|nahitaji|tunahitaji|nataka|tunataka|ningependa|naomba|mnipendekezee|nisaidieni)\b/, goal: /\b(?:mwalimu|walimu|kozi|masomo|darasa|madarasa|mafunzo|kujifunza|jifunza|mazoezi|kujiandaa|tuisheni)\b/,
    exclude: /\b(?:sihitaji|ninafundisha|nafundisha|tunafundisha|jiunge na|darasa langu|nafasi ya kazi|tuma maombi|tunaajiri|kutafsiri|tafsiri)\b/,
    wants: ["Nataka kujifunza Kiingereza", "kozi ya Kiingereza mtandaoni", "programu ya kujifunza Kiingereza"],
    marker: /\benglish\b/,
  },
  {
    seed: ["rw", "Kinyarwanda", "Ndashaka", "ongereza", "umwarimu w'icyongereza", "amasomo y'icyongereza yo ku kazi", "amasomo y'icyongereza yo kwitegura ikiganiro cy'akazi"],
    exam: "Ndashaka umwarimu wo kunyigisha IELTS",
    request: /\b(?:ndashaka|turashaka|nkeneye|dukeneye|ndakeneye|ndashakisha|ndifuza|mungire inama)\b/, goal: /\b(?:umwarimu|mwarimu|abarimu|amasomo|isomo|kwiga|niga|imyitozo|kwitegura|kunyigisha)/,
    exclude: /\b(?:sinkeneye|sinshaka|nigisha|twigisha|turaha akazi|kwiyandikisha)/,
    wants: ["Ndashaka kwiga icyongereza", "amasomo y'icyongereza kuri interineti", "porogaramu yo kwiga icyongereza"],
    marker: /\benglish\b/,
  },
  {
    seed: ["mg", "Malagasy", "Mitady", "anglisy", "mpampianatra teny anglisy", "fampianarana teny anglisy ho an'ny asa", "lesona teny anglisy ho an'ny resadresaka asa"],
    exam: "Mitady mpampianatra ho an'ny fanomanana IELTS aho",
    request: /\b(?:mitady|mila|te hianatra|maniry|misy ve)\b/, goal: /\b(?:mpampianatra|fampianarana|lesona|kilasy|hianatra|mianatra|fanazaran|fanomanana)/,
    exclude: /\b(?:tsy mila|tsy mitady|mampianatra aho|manolotra|asa malalaka|mitady mpiasa)\b/,
    wants: ["Te hianatra teny anglisy aho", "fampianarana teny anglisy an-tserasera", "application hianarana teny anglisy"],
  },
  {
    seed: ["ha", "Hausa", "Ina neman", "turanci", "malamin Turanci", "kwas na Turanci don aiki", "darussan Turanci don hira ta aiki"],
    exam: "Ina neman malami don shirin IELTS",
    request: /\b(?:ina neman|muna neman|ina bukatar|muna bukatar|ina son|ina so|wa zai iya)\b/, goal: /\b(?:malami|malama|kwas|darasi|darussa|koyo|koya|aji|horo|shiri)/,
    exclude: /\b(?:ba na neman|bana bukata|ina koyarwa|muna koyarwa|muna daukar ma'aikata|aikin yi)\b/,
    wants: ["Ina son koyon Turanci", "kwas na Turanci a intanet", "manhaja don koyon Turanci"],
    marker: /\benglish\b/,
  },
  {
    seed: ["mr", "Marathi", "मला", "इंग्रजी", "इंग्रजी शिक्षक हवा आहे", "नोकरीसाठी इंग्रजी कोर्स हवा आहे", "मुलाखतीसाठी इंग्रजी क्लास हवा आहे"],
    exam: "मला IELTS तयारीसाठी शिक्षक हवा आहे",
    request: /हवा आहे|हवी आहे|हवे आहे|पाहिजे|शोधत आहे|शिकायचे आहे|शिकायचं आहे|सुचवा/, goal: /शिक्षक|शिकवणी|क्लास|कोर्स|वर्ग|शिक|सराव|तयारी/,
    exclude: /नको आहे|शिकवतो|शिकवते|प्रवेश सुरू|भरती|नोकरीची संधी/,
    wants: ["मला इंग्रजी शिकायचे आहे", "इंग्रजी कोर्स ऑनलाइन", "इंग्रजी शिकण्यासाठी ॲप"],
    marker: /इंग्लिश|अंग्रेजी|english/,
  },
  {
    seed: ["gu", "Gujarati", "મને", "અંગ્રેજી", "અંગ્રેજી શિક્ષક જોઈએ છે", "નોકરી માટે અંગ્રેજી કોર્સ જોઈએ છે", "ઇન્ટરવ્યુ માટે અંગ્રેજી ક્લાસ જોઈએ છે"],
    exam: "મને IELTS ની તૈયારી માટે શિક્ષક જોઈએ છે",
    request: /જોઈએ|શોધું છું|શોધી રહ્યો છું|શોધી રહી છું|શીખવું છે|શીખવા માંગુ છું|સૂચવો/, goal: /શિક્ષક|ટ્યુશન|ક્લાસ|કોર્સ|વર્ગ|શીખ|પ્રેક્ટિસ|તૈયારી/,
    exclude: /નથી જોઈતું|શીખવાડું છું|ભણાવું છું|એડમિશન ચાલુ|ભરતી|નોકરીની તક/,
    wants: ["મારે અંગ્રેજી શીખવું છે", "અંગ્રેજી કોર્સ ઓનલાઇન", "અંગ્રેજી શીખવા માટે એપ"],
    marker: /ઇંગ્લિશ|english/,
  },
  {
    seed: ["pa", "Punjabi", "ਮੈਨੂੰ", "ਅੰਗਰੇਜ", "ਅੰਗਰੇਜ਼ੀ ਅਧਿਆਪਕ ਚਾਹੀਦਾ ਹੈ", "ਨੌਕਰੀ ਲਈ ਅੰਗਰੇਜ਼ੀ ਕੋਰਸ ਚਾਹੀਦਾ ਹੈ", "ਇੰਟਰਵਿਊ ਲਈ ਅੰਗਰੇਜ਼ੀ ਕਲਾਸ ਚਾਹੀਦੀ ਹੈ"],
    exam: "ਮੈਨੂੰ IELTS ਦੀ ਤਿਆਰੀ ਲਈ ਅਧਿਆਪਕ ਚਾਹੀਦਾ ਹੈ",
    request: /ਚਾਹੀਦਾ|ਚਾਹੀਦੀ|ਚਾਹੀਦੇ|ਲੱਭ ਰਿਹਾ|ਲੱਭ ਰਹੀ|ਸਿੱਖਣੀ ਹੈ|ਸਿੱਖਣਾ ਚਾਹੁੰਦਾ|ਸਿੱਖਣਾ ਚਾਹੁੰਦੀ/, goal: /ਅਧਿਆਪਕ|ਟੀਚਰ|ਟਿਊਸ਼ਨ|ਕਲਾਸ|ਕੋਰਸ|ਸਿੱਖਣ|ਅਭਿਆਸ|ਤਿਆਰੀ/,
    exclude: /ਨਹੀਂ ਚਾਹੀਦਾ|ਪੜ੍ਹਾਉਂਦਾ ਹਾਂ|ਪੜ੍ਹਾਉਂਦੀ ਹਾਂ|ਦਾਖਲ|ਦਾਖ਼ਲ|ਭਰਤੀ|ਨੌਕਰੀ ਦਾ ਮੌਕਾ/,
    wants: ["ਮੈਂ ਅੰਗਰੇਜ਼ੀ ਸਿੱਖਣੀ ਹੈ", "ਅੰਗਰੇਜ਼ੀ ਕੋਰਸ ਆਨਲਾਈਨ", "ਅੰਗਰੇਜ਼ੀ ਸਿੱਖਣ ਲਈ ਐਪ"],
    marker: /ਇੰਗਲਿਸ਼|english/,
  },
  {
    seed: ["kn", "Kannada", "ನನಗೆ", "ಇಂಗ್ಲ", "ಇಂಗ್ಲಿಷ್ ಶಿಕ್ಷಕರು ಬೇಕು", "ಕೆಲಸಕ್ಕಾಗಿ ಇಂಗ್ಲಿಷ್ ಕೋರ್ಸ್ ಬೇಕು", "ಸಂದರ್ಶನಕ್ಕಾಗಿ ಇಂಗ್ಲಿಷ್ ತರಗತಿ ಬೇಕು"],
    exam: "ನನಗೆ IELTS ತಯಾರಿಗೆ ಶಿಕ್ಷಕರು ಬೇಕು",
    request: /ಬೇಕು|ಹುಡುಕುತ್ತಿದ್ದೇನೆ|ಕಲಿಯಲು ಬಯಸುತ್ತೇನೆ|ಸಲಹೆ ನೀಡಿ/, goal: /ಶಿಕ್ಷಕ|ಟ್ಯೂಷನ್|ತರಗತಿ|ಕ್ಲಾಸ್|ಕೋರ್ಸ್|ಕಲಿ|ಅಭ್ಯಾಸ|ತಯಾರಿ/,
    exclude: /ಬೇಕಾಗಿಲ್ಲ|ಅಗತ್ಯವಿಲ್ಲ|ಕಲಿಸುತ್ತೇನೆ|ಬೇಕಾಗಿದ್ದಾರೆ|ನೇಮಕಾತಿ/,
    wants: ["ನನಗೆ ಇಂಗ್ಲಿಷ್ ಕಲಿಯಬೇಕು", "ಸ್ಪೋಕನ್ ಇಂಗ್ಲಿಷ್ ಕೋರ್ಸ್", "ಇಂಗ್ಲಿಷ್ ಕಲಿಯಲು ಆ್ಯಪ್"],
    marker: /english/,
  },
  {
    seed: ["ml", "Malayalam", "എനിക്ക്", "ഇംഗ്ല", "ഇംഗ്ലീഷ് അധ്യാപകനെ വേണം", "ജോലിക്കായി ഇംഗ്ലീഷ് കോഴ്സ് വേണം", "ഇന്റർവ്യൂവിനായി ഇംഗ്ലീഷ് ക്ലാസ് വേണം"],
    exam: "എനിക്ക് IELTS തയ്യാറെടുപ്പിന് അധ്യാപകനെ വേണം",
    request: /വേണം|തിരയുന്നു|അന്വേഷിക്കുന്നു|പഠിക്കണം|പഠിക്കാൻ ആഗ്രഹിക്കുന്നു|നിർദ്ദേശിക്കാമോ/, goal: /അധ്യാപക|ടീച്ചർ|ട്യൂഷൻ|ക്ലാസ്|കോഴ്സ്|പഠിക്ക|പരിശീലന|തയ്യാറെടുപ്പ്/,
    exclude: /ആവശ്യമില്ല|പഠിപ്പിക്കുന്നു|അഡ്മിഷൻ|ഒഴിവ്|നിയമനം/,
    wants: ["എനിക്ക് ഇംഗ്ലീഷ് പഠിക്കണം", "സ്പോക്കൺ ഇംഗ്ലീഷ് കോഴ്സ്", "ഇംഗ്ലീഷ് പഠിക്കാൻ ആപ്പ്"],
    marker: /english/,
  },
  {
    seed: ["yo", "Yoruba", "Mo ń wá", "geesi", "olùkọ́ èdè Gẹ̀ẹ́sì", "ẹ̀kọ́ èdè Gẹ̀ẹ́sì fún iṣẹ́", "ẹ̀kọ́ èdè Gẹ̀ẹ́sì fún ìfọ̀rọ̀wánilẹ́nuwò iṣẹ́"],
    exam: "Mo ń wá olùkọ́ láti múra sílẹ̀ fún IELTS",
    request: /\b(?:mo ń wá|a ń wá|mo nílò|a nílò|mo fẹ́|a fẹ́|ta ló lè|ẹ jọ̀ọ́)\b/, goal: /olùkọ́|ẹ̀kọ́|kíláàsì|kọ́ èdè|láti kọ́|múra sílẹ̀|ìdánilẹ́kọ̀ọ́|kọ́ọ̀sì|ìdánrawò|teacher|tutor|lesson|class/,
    exclude: /mi ò nílò|n kò nílò|mi ò fẹ́|mo ń kọ́ni|a ń kọ́ni|olùkọ́ ni mí|à ń gba òṣìṣẹ́|àǹfààní iṣẹ́|ìtúmọ̀/,
    wants: ["Mo fẹ́ kọ́ èdè Gẹ̀ẹ́sì", "ẹ̀kọ́ èdè Gẹ̀ẹ́sì lórí ayélujára", "àpù láti kọ́ èdè Gẹ̀ẹ́sì"],
    marker: /\benglish\b/,
  },
  {
    seed: ["zu", "Zulu", "Ngifuna", "singisi", "uthisha wesiNgisi", "isifundo sesiNgisi somsebenzi", "izifundo zesiNgisi zenhlolokhono yomsebenzi"],
    exam: "Ngifuna uthisha wokulungiselela i-IELTS",
    request: /\b(?:ngifuna|sifuna|ngidinga|sidinga|ngicela|ngiyacela|ngibheka|sibheka|ngingathanda|ningangisiza)\b/, goal: /\b(?:uthisha|othisha|isifundo|izifundo|ukufunda|ngifunde|ikilasi|amakilasi|inkambo|ukulungiselela|wokulungiselela|ukuzilungiselela|ukuzijwayeza|umqeqeshi)/,
    exclude: /\b(?:angidingi|angifuni|ngiyafundisa|siyafundisa|ngifundisa|siqasha|siyaqasha|isikhala somsebenzi|ukuhumusha)\b/,
    wants: ["Ngifuna ukufunda isiNgisi", "izifundo zesiNgisi ku-inthanethi", "uhlelo lokusebenza lokufunda isiNgisi"],
    marker: /\benglish\b/,
  },
  {
    seed: ["ku", "Kurmanji Kurdish", "Ez li", "ingiliz", "mamosteyekî îngilîzî digerim", "kursa îngilîzî ji bo kar digerim", "dersên îngilîzî ji bo hevpeyvîna kar digerim"],
    exam: "Ez ji bo amadekariya IELTS li mamosteyekî digerim",
    request: /\b(?:digerim|digerin|dixwazim|dixwazin|pêwîstiya min|hewcedarim|hewce dikim|ji kerema xwe|pêşniyar bikin)\b/, goal: /mamoste|hînker|kurs|ders|fêr bibim|fêrbûn|fêr bibe|hîn bibim|hînbûn|perwerde|amadekari|pratîk/,
    exclude: /\b(?:naxwazim|nagerim|ez ders didim|em ders didin|wergerandin|wergêr)\b|ji bo dibistana me|ji bo navenda me|cihê vala|serlêdan/,
    wants: ["Ez dixwazim îngilîzî fêr bibim", "kursa îngilîzî ya online", "sepana fêrbûna îngilîzî"],
    // Some write inglîzî or englîzî. Uzbek ingliz has no final vowel.
    marker: /\b(?:inglîzî|englîzî)|\benglish\b/,
  },
  {
    seed: ["ckb", "Sorani Kurdish", "من", "ینگلیز", "بەدوای مامۆستای ئینگلیزیدا دەگەڕێم", "بەدوای کۆرسی ئینگلیزی بۆ کار دەگەڕێم", "بەدوای وانەی ئینگلیزی بۆ چاوپێکەوتنی کار دەگەڕێم"],
    exam: "من بەدوای مامۆستایەکدا دەگەڕێم بۆ ئامادەکاری IELTS",
    // Stripped text loses the hamza on ئ, so no pattern starts with it.
    request: /دەگەڕێم|دەگەڕێین|پێویستم|پێویستمانە|دەمەوێ|دەمانەوێ|حەز دەکەم|پێشنیار بکەن/, goal: /مامۆستا|کۆرس|خول|وانە|فێرب|فێر ب|ڕاهێنان|امادەکاری|مەشق/,
    exclude: /پێویستم نییە|نامەوێ|وانە دەڵێمەوە|وانە دەڵێینەوە|دامەزراندن|هەلی کار|وەرگێڕان|بۆ قوتابخانەکەمان/,
    wants: ["دەمەوێ ئینگلیزی فێر ببم", "کۆرسی ئینگلیزی ئۆنلاین", "ئەپ بۆ فێربوونی ئینگلیزی"],
    marker: /\benglish\b/,
  },
];

// Patterns use ordinary spelling and are folded like the text. Classification already turns the dotless i into i.
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
const fold = (s: string) => plain(s.toLowerCase());
const folded = (r: RegExp) => new RegExp(plain(r.source), r.flags);
const rules = european.map(({ seed, request, goal, exclude, marker }) => ({
  stem: fold(seed[3]), request: folded(request), goal: folded(goal), exclude: folded(exclude), marker: marker && folded(marker),
}));
// Lets the AI review reread rejected posts that name English in these languages.
export const namesEnglish = (text: string) => {
  const value = fold(text);
  return rules.some(({ stem, marker }) => value.includes(stem) || !!marker?.test(value));
};
export function europeanRequest(text: string, forExam = false) {
  const value = fold(text);
  for (const [index, entry] of european.entries()) {
    const { stem, request, goal, exclude, marker } = rules[index];
    const named = (part: string) => part.includes(stem) || !!marker?.test(part);
    if (!forExam && !named(value)) continue;
    if (exclude.test(value)) continue;
    for (const clause of value.split(/[.!?;\n।።။។։؟]/)) {
      const found = request.exec(clause);
      if (!found) continue;
      const near = clause.slice(Math.max(0, found.index - 40), found.index + 85);
      if (!goal.test(near) || (!forExam && !named(near))) continue;
      // Spanish and Catalan share "busco". Only the Catalan construction is distinctive.
      if (entry.seed[0] === "ca" && forExam && !/\bper (?:a |preparar)|necessito|vull|em recomaneu/.test(near)) continue;
      return { lang: entry.seed[0], matched: found[0] };
    }
  }
}
