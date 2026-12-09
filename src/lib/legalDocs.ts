import type { Lang, LegalDocSlug } from '../types';

export interface LegalDocumentContent {
  slug: LegalDocSlug;
  title: string;
  updatedAt: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

const LEGAL_DOCS: Record<LegalDocSlug, Record<Lang, LegalDocumentContent>> = {
  'privacy-policy': {
    ro: {
      slug: 'privacy-policy',
      title: 'Politica de confidențialitate',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Operatorul de date',
          paragraphs: [
            'Prezenta politică descrie modul în care Rubinden Group SRL (2B Media School), cu sediul în mun. Chișinău, str. București 68, Republica Moldova, prelucrează datele cu caracter personal în conformitate cu Regulamentul (UE) 2016/679 (GDPR Art. 6, 13, 17) și Legea nr. 133/2011 privind protecția datelor cu caracter personal.',
          ],
        },
        {
          heading: '2. Categorii de date colectate',
          paragraphs: [
            'La completarea formularului de înscriere colectăm: nume și prenume, număr de telefon, adresă de email, limba preferată, parametrii de atribuire (UTM, gclid, fbclid, pagină de aterizare, referrer) și metadate tehnice minime (adresă IP, User-Agent, identificator de sesiune) pentru protecție anti-spam și evidența consimțământului.',
          ],
        },
        {
          heading: '3. Scopul, temeiul legal și durata de stocare',
          paragraphs: [
            'Prelucrarea se realizează în temeiul Art. 6(1)(a) GDPR (consimțământ) și Art. 6(1)(b) GDPR (demersuri precontractuale la cererea persoanei vizate). Datele sunt păstrate timp de maximum 24 de luni de la ultima interacțiune, după care sunt șterse automat.',
          ],
        },
        {
          heading: '4. Drepturile persoanei vizate',
          paragraphs: [
            'Aveți dreptul de acces, rectificare, portabilitate, restricționare și ștergere definitivă a datelor („dreptul de a fi uitat”, Art. 17 GDPR). Solicitările se transmit la privacy@2bmediaschool.md.',
          ],
        },
      ],
    },
    en: {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Data Controller',
          paragraphs: [
            'This policy explains how Rubinden Group SRL (operating 2B Media School), located at 68 Bucuresti St., Chisinau, Republic of Moldova, processes personal data under EU GDPR (Articles 6, 13, 17) and Moldovan Law No. 133/2011 on Personal Data Protection.',
          ],
        },
        {
          heading: '2. Data We Collect',
          paragraphs: [
            'When you submit an enrollment inquiry we collect your full name, phone number, email address, preferred language, campaign attribution parameters (UTM, gclid, fbclid, landing page, referrer), and security telemetry (IP address, User-Agent, session ID) for anti-spam protection and consent auditing.',
          ],
        },
        {
          heading: '3. Legal Basis & 24-Month Retention',
          paragraphs: [
            'Processing relies on GDPR Art. 6(1)(a) (explicit consent) and Art. 6(1)(b) (pre-contractual steps requested by the applicant). Lead records are retained for 24 months and purged automatically thereafter.',
          ],
        },
        {
          heading: '4. Your Rights',
          paragraphs: [
            'You may request access, correction, export, or permanent erasure (GDPR Art. 17) at any time by writing to privacy@2bmediaschool.md.',
          ],
        },
      ],
    },
    ru: {
      slug: 'privacy-policy',
      title: 'Политика конфиденциальности',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Оператор персональных данных',
          paragraphs: [
            'Настоящая политика определяет порядок обработки персональных данных компанией Rubinden Group SRL (2B Media School), расположенной по адресу: г. Кишинёв, ул. Букурешть 68, Республика Молдова, в соответствии с Регламентом (ЕС) 2016/679 (GDPR ст. 6, 13, 17) и Законом РМ № 133/2011.',
          ],
        },
        {
          heading: '2. Собираемые данные',
          paragraphs: [
            'При отправке формы записи собираются: имя и фамилия, номер телефона, email, язык обращения, параметры атрибуции (UTM, gclid, fbclid, referrer, страница входа) и минимальные технические метаданные (IP-адрес, User-Agent, ID сессии) для защиты от спама и фиксации согласия.',
          ],
        },
        {
          heading: '3. Правовое основание и срок хранения',
          paragraphs: [
            'Обработка осуществляется на основании ст. 6(1)(a) GDPR (согласие) и ст. 6(1)(b) GDPR (преддоговорные действия по запросу абитуриента). Срок хранения заявок составляет 24 месяца, после чего данные автоматически удаляются.',
          ],
        },
        {
          heading: '4. Права субъекта данных',
          paragraphs: [
            'Вы вправе запросить доступ, исправление или полное удаление ваших данных (ст. 17 GDPR), направив обращение на privacy@2bmediaschool.md.',
          ],
        },
      ],
    },
  },
  'cookie-policy': {
    ro: {
      slug: 'cookie-policy',
      title: 'Politica de cookie',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Ce sunt modulele cookie',
          paragraphs: [
            'Cookie-urile sunt fișiere text mici stocate în browser pentru a asigura funcționarea sesiunii, preferința de limbă și, exclusiv cu acordul dvs., măsurarea traficului.',
          ],
        },
        {
          heading: '2. Categorii utilizate (Consent Mode v2)',
          paragraphs: [
            'Strict necesare: active permanent pentru securitatea formularelor și păstrarea preferințelor de consimțământ. Analiză (GA4) și Marketing: dezactivate implicit și activate doar după opt-in explicit.',
          ],
        },
      ],
    },
    en: {
      slug: 'cookie-policy',
      title: 'Cookie Policy',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. What Cookies Are',
          paragraphs: [
            'Cookies are small browser files used to maintain session security, language selection, and—only with explicit opt-in—analytics measurement.',
          ],
        },
        {
          heading: '2. Categories & Consent Mode v2',
          paragraphs: [
            'Strictly Necessary cookies remain active for security and consent storage. Analytics (GA4) and Marketing cookies default to denied and load only after your explicit consent.',
          ],
        },
      ],
    },
    ru: {
      slug: 'cookie-policy',
      title: 'Политика использования cookie',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Что такое файлы cookie',
          paragraphs: [
            'Cookie — это небольшие файлы браузера, необходимые для безопасности сессии, сохранения языка и (исключительно с вашего согласия) аналитики посещаемости.',
          ],
        },
        {
          heading: '2. Категории и Consent Mode v2',
          paragraphs: [
            'Строго необходимые cookie работают всегда. Аналитика (GA4) и маркетинг по умолчанию отключены и активируются только после явного согласия.',
          ],
        },
      ],
    },
  },
  terms: {
    ro: {
      slug: 'terms',
      title: 'Termeni și condiții',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Obiectul site-ului',
          paragraphs: [
            'Site-ul 2B Media School este administrat de Rubinden Group SRL și oferă informații despre programele educaționale ale școlii și un canal de înscriere la cursuri.',
          ],
        },
        {
          heading: '2. Proprietate intelectuală',
          paragraphs: [
            'Toate materialele editoriale, structura cursurilor și identitatea vizuală 2B Media School aparțin Rubinden Group SRL și nu pot fi reproduse comercial fără acord scris.',
          ],
        },
      ],
    },
    en: {
      slug: 'terms',
      title: 'Terms of Service',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Scope',
          paragraphs: [
            'This website is operated by Rubinden Group SRL to present 2B Media School educational tracks and handle prospective student inquiries.',
          ],
        },
        {
          heading: '2. Intellectual Property',
          paragraphs: [
            'All curriculum descriptions, editorial articles, and brand assets belong to Rubinden Group SRL and may not be republished commercially without written authorization.',
          ],
        },
      ],
    },
    ru: {
      slug: 'terms',
      title: 'Пользовательское соглашение',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Предмет соглашения',
          paragraphs: [
            'Сайт 2B Media School администрируется компанией Rubinden Group SRL и предназначен для информирования об учебных программах и приёма заявок на обучение.',
          ],
        },
        {
          heading: '2. Интеллектуальная собственность',
          paragraphs: [
            'Все учебные программы, статьи и элементы фирменного стиля принадлежат Rubinden Group SRL.',
          ],
        },
      ],
    },
  },
  'consent-processing': {
    ro: {
      slug: 'consent-processing',
      title: 'Consimțământ pentru prelucrarea datelor',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Declarație de consimțământ (Art. 7 GDPR)',
          paragraphs: [
            'Prin bifarea căsuței de consimțământ și trimiterea formularului, persoana vizată își exprimă acordul liber și informat pentru ca Rubinden Group SRL să prelucreze datele de contact în scopul contactării privind admiterea la cursurile 2B Media School.',
          ],
        },
        {
          heading: '2. Comunicări de marketing separate',
          paragraphs: [
            'Abonarea la noutăți și ateliere deschise este opțională, separată de formularul principal și supusă procedurii de confirmare dublă (double opt-in). Consimțământul poate fi retras oricând.',
          ],
        },
      ],
    },
    en: {
      slug: 'consent-processing',
      title: 'Consent to Personal Data Processing',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Consent Statement (GDPR Art. 7)',
          paragraphs: [
            'By checking the privacy consent box and submitting an inquiry, the applicant freely consents to Rubinden Group SRL processing their contact details to coordinate admissions for 2B Media School cohorts.',
          ],
        },
        {
          heading: '2. Separate Marketing Opt-In',
          paragraphs: [
            'Marketing updates for open workshops are strictly optional, decoupled from enrollment consent, and subject to double opt-in confirmation. Consent can be withdrawn at any time.',
          ],
        },
      ],
    },
    ru: {
      slug: 'consent-processing',
      title: 'Согласие на обработку персональных данных',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Заявление о согласии (ст. 7 GDPR)',
          paragraphs: [
            'Отмечая обязательный чекбокс и отправляя форму, субъект данных даёт информированное согласие компании Rubinden Group SRL на обработку контактных данных для консультации и зачисления в 2B Media School.',
          ],
        },
        {
          heading: '2. Отдельное согласие на рассылки',
          paragraphs: [
            'Подписка на анонсы открытых воркшопов является добровольной, отделена от основного согласия и подтверждается по принципу double opt-in.',
          ],
        },
      ],
    },
  },
  'enrollment-rules': {
    ro: {
      slug: 'enrollment-rules',
      title: 'Reguli de înscriere și participare',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Procedura de admitere',
          paragraphs: [
            'Înscrierea începe prin completarea formularului oficial cu nume, telefon și email valide. Coordonatorul academic confirmă locurile disponibile în ordinea solicitărilor și a discuției introductive.',
          ],
        },
        {
          heading: '2. Echipamentul de studio și siguranța',
          paragraphs: [
            'Studenții utilizează echipamentele 2B Media School sub îndrumarea mentorului, respectând regulile de manipulare a camerelor, luminilor și consolelor audio.',
          ],
        },
      ],
    },
    en: {
      slug: 'enrollment-rules',
      title: 'Enrollment & Studio Participation Rules',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Admissions Process',
          paragraphs: [
            'Enrollment starts by submitting the official form with valid name, phone, and email. Our admissions coordinator confirms cohort availability following an orientation call.',
          ],
        },
        {
          heading: '2. Studio Equipment Care',
          paragraphs: [
            'Students operate 2B Media School cameras, lighting, and audio consoles under mentor supervision in accordance with studio safety guidelines.',
          ],
        },
      ],
    },
    ru: {
      slug: 'enrollment-rules',
      title: 'Правила зачисления и участия',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Порядок зачисления',
          paragraphs: [
            'Поступление начинается с отправки официальной заявки с обязательным указанием имени, телефона и email. Координатор подтверждает место в группе после вводного созвона.',
          ],
        },
        {
          heading: '2. Работа со студийной техникой',
          paragraphs: [
            'Студенты используют камеры, свет и звуковое оборудование 2B Media School под руководством ментора с соблюдением правил техники безопасности.',
          ],
        },
      ],
    },
  },
  'minors-policy': {
    ro: {
      slug: 'minors-policy',
      title: 'Politica privind participanții minori',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Consimțământul reprezentantului legal (Art. 8 GDPR)',
          paragraphs: [
            'Persoanele cu vârsta între 15 și 17 ani pot participa la programele 2B Media School exclusiv cu acordul scris și verificat al părintelui sau tutorelui legal.',
          ],
        },
        {
          heading: '2. Protecția datelor și siguranța în studio',
          paragraphs: [
            'Nu colectăm și nu publicăm materiale video cu participanți minori fără autorizația expresă a reprezentantului legal.',
          ],
        },
      ],
    },
    en: {
      slug: 'minors-policy',
      title: 'Minors Protection & Participation Policy',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Parental / Guardian Authorization (GDPR Art. 8)',
          paragraphs: [
            'Applicants aged 15–17 may join 2B Media School cohorts only with verified written authorization from a parent or legal guardian.',
          ],
        },
        {
          heading: '2. Media & Data Safeguards',
          paragraphs: [
            'No personal data or studio footage involving minor participants is published without explicit written guardian consent.',
          ],
        },
      ],
    },
    ru: {
      slug: 'minors-policy',
      title: 'Политика в отношении несовершеннолетних',
      updatedAt: '2026-12-01',
      sections: [
        {
          heading: '1. Согласие законного представителя (ст. 8 GDPR)',
          paragraphs: [
            'Абитуриенты в возрасте 15–17 лет допускаются к обучению в 2B Media School только при наличии письменного согласия родителя или законного опекуна.',
          ],
        },
        {
          heading: '2. Защита данных и публикация материалов',
          paragraphs: [
            'Персональные данные и учебные видеоматериалы с участием несовершеннолетних не публикуются без отдельного согласия законного представителя.',
          ],
        },
      ],
    },
  },
};

export function getLegalDocument(slug: LegalDocSlug, lang: Lang): LegalDocumentContent {
  const doc = LEGAL_DOCS[slug];
  return doc ? doc[lang] || doc.ro : LEGAL_DOCS['privacy-policy'].ro;
}

export const ALL_LEGAL_SLUGS: LegalDocSlug[] = [
  'privacy-policy',
  'cookie-policy',
  'terms',
  'consent-processing',
  'enrollment-rules',
  'minors-policy',
];
