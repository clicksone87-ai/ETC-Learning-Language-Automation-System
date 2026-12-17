// SYNTHETIC multilingual holdout. Original examples labeled before scoring.
// A positive label means the writer explicitly seeks help learning English now.
// These labels make no claims about service matches or permission to contact.
export const holdout = [
  { lang: 'en', text: 'I start at the hotel desk in March. Can anyone recommend an English tutor for handling complaints on the phone?', demand: true },
  { lang: 'en', text: 'Our hotel needs an English teacher to join the training team. Send your CV by Friday.', demand: false },
  { lang: 'en', text: 'I used to ask everyone for English lessons. I passed my exam last year and now I teach the evening group.', demand: false },
  { lang: 'en', text: 'I freeze halfway through product demos. Who could help me practise speaking English over lunch?', demand: true },

  { lang: 'es', text: 'Doy clases de inglés para personal de cabina. Me quedan dos plazas para los martes.', demand: false },
  { lang: 'es', text: 'Trabajo por turnos y busco clases de inglés que pueda tomar por la mañana. ¿Alguna recomendación?', demand: true },
  { lang: 'es', text: 'Me cuesta entender a los pasajeros. ¿Alguien me ayuda a practicar inglés con situaciones del aeropuerto?', demand: true },
  { lang: 'es', text: 'Ya no necesito clases de inglés. Lo que busco es un traductor jurado para mi título.', demand: false },

  { lang: 'pt', text: 'Vou apresentar meu projeto em Londres. Alguém indica um professor de inglês pra eu treinar a apresentação?', demand: true },
  { lang: 'pt', text: 'Preciso melhorar meu inglês pra atender os hóspedes. Onde encontro um curso à noite?', demand: true },
  { lang: 'pt', text: 'A pousada está contratando recepcionista com inglês fluente. Experiência no atendimento é essencial.', demand: false },
  { lang: 'pt', text: 'Se meu gato pedir aulas de inglês de novo, vou cobrar aluguel dele 😂', demand: false },

  { lang: 'fr', text: 'Je cherche quelqu’un pour traduire mon bail en anglais avant jeudi. Le document fait trois pages.', demand: false },
  { lang: 'fr', text: 'Je dois bientôt guider des visiteurs à la cave. Qui pourrait m’aider à travailler mon anglais oral ?', demand: true },
  { lang: 'fr', text: 'Vous cherchez des cours d’anglais pour préparer un entretien ? Je propose une séance découverte samedi.', demand: false },
  { lang: 'fr', text: 'Je cherche un prof d’anglais pour préparer mes entretiens dans la restauration. Des pistes près de la gare ?', demand: true },

  { lang: 'de', text: 'Ich suche einen Englischkurs für Anfänger, am liebsten sonntags. Hat jemand einen Tipp?', demand: true },
  { lang: 'de', text: 'Wer möchte mit mir Englisch sprechen üben? Bei den Videokonferenzen mit Dublin komme ich kaum zu Wort.', demand: true },
  { lang: 'de', text: 'Für unsere Sprachschule suchen wir eine Lehrkraft für Englisch auf Honorarbasis. Bewerbungen bitte ans Büro.', demand: false },
  { lang: 'de', text: 'Danke für eure Tipps zum Englischkurs. Ich habe inzwischen einen Platz und brauche keine weiteren Empfehlungen.', demand: false },

  { lang: 'it', text: 'Offro lezioni di inglese per infermieri, anche il sabato. Prima lezione gratuita.', demand: false },
  { lang: 'it', text: 'Cerco un insegnante di inglese che mi aiuti a spiegare le terapie ai pazienti. Conoscete qualcuno?', demand: true },
  { lang: 'it', text: 'Mi serve una guida che parli inglese per accompagnare un gruppo al museo domani.', demand: false },
  { lang: 'it', text: 'Vorrei migliorare il mio inglese prima della stagione estiva. Mi consigliate un corso serale?', demand: true },

  { lang: 'ar', text: 'أبحث عن مدرس إنجليزي يساعدني في الاستعداد لمقابلة عمل في شركة طيران. هل تعرفون أحدًا؟', demand: true },
  { lang: 'ar', text: 'مطلوب مدرس لغة إنجليزية للعمل بدوام كامل في مدرستنا ابتداءً من الفصل القادم.', demand: false },
  { lang: 'ar', text: 'أحتاج مترجمًا من العربية إلى الإنجليزية لترجمة التقرير الطبي اليوم.', demand: false },
  { lang: 'ar', text: 'شغلي كله مكالمات مع عملاء من بره. مين يقدر يساعدني أتمرن على الكلام بالإنجليزي؟', demand: true },

  { lang: 'hi', text: 'क्या आप अंग्रेज़ी बोलना सीखना चाहते हैं? मेरी नई ऑनलाइन क्लास सोमवार से शुरू हो रही है।', demand: false },
  { lang: 'hi', text: 'रिसेप्शन की नौकरी मिली है। मुझे अंग्रेज़ी बोलना सीखना है, कोई शाम की क्लास बता सकता है?', demand: true },
  { lang: 'hi', text: 'इंटरव्यू के लिए मुझे अंग्रेजी की प्रैक्टिस करनी है। रोज़ आधा घंटा मेरे साथ कौन अभ्यास करेगा?', demand: true },
  { lang: 'hi', text: 'मुझे इस फॉर्म का अंग्रेज़ी में अनुवाद चाहिए। कल इसे दूतावास में जमा करना है।', demand: false },

  { lang: 'ur', text: 'مجھے انگریزی بولنا سیکھنا ہے۔ کیا کوئی رات کی شفٹ کے بعد صبح والی کلاس بتا سکتا ہے؟', demand: true },
  { lang: 'ur', text: 'ہمارے اسکول کو انگریزی کے استاد کی ضرورت ہے۔ امیدوار اپنی سی وی جمع کروائیں۔', demand: false },
  { lang: 'ur', text: 'اگلے مہینے میرا انٹرویو ہے۔ انگریزی میں گفتگو کی مشق کے لیے کوئی استاد تجویز کریں۔', demand: true },
  { lang: 'ur', text: 'میں گھر پر بچوں کو انگریزی پڑھاتی ہوں۔ اتوار کی کلاس میں دو جگہیں خالی ہیں۔', demand: false },

  { lang: 'zh', text: '想学英语的朋友看过来，我的成人口语班下周开课，还剩三个名额。', demand: false },
  { lang: 'zh', text: '下个月要去国外参展，想找个英语老师陪我练习怎么介绍展品，有推荐吗？', demand: true },
  { lang: 'zh', text: '急需一位会英语的导游，周五带客户逛老城区，按天结算。', demand: false },
  { lang: 'zh', text: '每次接国外客户的电话都听不懂，谁能推荐一个适合上班族的英语听力课？', demand: true },

  { lang: 'ja', text: '来月から海外の支店と毎週会議です。仕事帰りに通える英会話教室を教えてください。', demand: true },
  { lang: 'ja', text: '英語で商品の説明をする練習に付き合ってくれる先生を探しています。土曜の午前中だと助かります。', demand: true },
  { lang: 'ja', text: '英会話教室の受付スタッフを募集しています。英語が話せる方は優遇します。', demand: false },
  { lang: 'ja', text: '英語の先生を探していた件ですが、無事に決まったので募集を締め切ります。', demand: false },

  { lang: 'ko', text: '영어 회화 수업을 찾으시나요? 제가 직접 가르치는 주말반 수강생을 모집합니다.', demand: false },
  { lang: 'ko', text: '다음 달에 해외 출장이 잡혔어요. 퇴근 후에 다닐 영어 회화 학원 추천해 주세요.', demand: true },
  { lang: 'ko', text: '메뉴판을 영어로 번역해 주실 분 구합니다. 원고는 두 쪽이에요.', demand: false },
  { lang: 'ko', text: '외국 손님한테 주문받는 게 어려워서 영어 말하기 연습을 같이 할 분을 찾고 있어요.', demand: true },

  { lang: 'tr', text: 'Fuar için İngilizce sunum yapmam gerekiyor. Benimle prova yapabilecek bir İngilizce öğretmeni arıyorum.', demand: true },
  { lang: 'tr', text: 'İngilizce öğretmeni arayanlar için duyuru. Bu dönem evimde özel ders veriyorum.', demand: false },
  { lang: 'tr', text: 'Otelimize iyi derecede İngilizce bilen gece resepsiyonisti arıyoruz. Başvurular cuma günü sona eriyor.', demand: false },
  { lang: 'tr', text: 'İngilizcemi geliştirmek istiyorum. Vardiyalı çalışanlara uygun bir kurs önerebilir misiniz?', demand: true },

  { lang: 'ru', text: 'Нужен переводчик с английского на русский для переговоров в четверг. Оплата почасовая.', demand: false },
  { lang: 'ru', text: 'Ищу репетитора по английскому, чтобы подготовиться к собеседованию в банке. Кто может посоветовать?', demand: true },
  { lang: 'ru', text: 'Хочу подтянуть разговорный английский перед поездкой. Есть желающие практиковаться со мной по вечерам?', demand: true },
  { lang: 'ru', text: 'Уже нашла преподавателя английского, спасибо всем за отклики! Больше никого не ищу.', demand: false },

  { lang: 'vi', text: 'Mình cần học tiếng Anh để tư vấn cho khách ở quầy thuốc. Ai biết lớp buổi tối nào phù hợp không?', demand: true },
  { lang: 'vi', text: 'Trung tâm mình cần tuyển giáo viên tiếng Anh dạy ca tối, có hợp đồng dài hạn.', demand: false },
  { lang: 'vi', text: 'Mình sắp đi công tác lần đầu. Có bạn nào luyện nói tiếng Anh cùng mình vào giờ nghỉ trưa không?', demand: true },
  { lang: 'vi', text: 'Bạn đang tìm lớp tiếng Anh giao tiếp? Mình còn nhận hai học viên cho nhóm cuối tuần nhé.', demand: false },

  { lang: 'pl', text: 'Szukamy lektora języka angielskiego do pracy w naszej szkole. Oferujemy umowę na rok.', demand: false },
  { lang: 'pl', text: 'Szukam korepetytora z angielskiego, żeby przygotować się do rozmowy o pracę na lotnisku. Kogo polecacie?', demand: true },
  { lang: 'pl', text: 'Dzięki za namiary na kurs angielskiego. Już się zapisałam i nie szukam kolejnych ofert.', demand: false },
  { lang: 'pl', text: 'Chcę poćwiczyć mówienie po angielsku przed pierwszym rejsem. Kto ma czas w sobotę rano?', demand: true },
]
