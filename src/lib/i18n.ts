import type { Lang } from '../types';

export const SUPPORTED_LANGS: Lang[] = ['ro', 'en', 'ru'];
export const DEFAULT_LANG: Lang = 'ro';

export function getHomePath(lang: Lang): string {
  return lang === DEFAULT_LANG ? '/' : `/${lang}`;
}

export function pickLocalized<T extends object>(obj: T, prefix: string, lang: Lang): string {
  const rec = obj as Record<string, unknown>;
  const val = rec[`${prefix}_${lang}`];
  if (typeof val === 'string' && val.trim().length > 0) {
    return val;
  }
  const fallback = rec[`${prefix}_${DEFAULT_LANG}`];
  return typeof fallback === 'string' ? fallback : '';
}

export interface UiDictionary {
  brandName: string;
  nav: {
    courses: string;
    news: string;
    about: string;
    teachers: string;
    faq: string;
    contacts: string;
    cta: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    badge: string;
    kicker: string;
    title: string;
    subtitle: string;
    cta: string;
    secondaryCta: string;
    studioCaption: string;
  };
  about: {
    kicker: string;
    title: string;
    lead: string;
    pillars: Array<{ num: string; title: string; desc: string }>;
    metrics: Array<{ value: string; label: string }>;
  };
  courses: {
    kicker: string;
    title: string;
    subtitle: string;
    btnSignup: string;
    btnDetails: string;
    formatLabel: string;
    durationLabel: string;
    audienceLabel: string;
    programTitle: string;
    backToCourses: string;
    noPricesNote: string;
  };
  news: {
    kicker: string;
    title: string;
    subtitle: string;
    readMore: string;
    backToNews: string;
    viewAll: string;
    allTitle: string;
    allSubtitle: string;
    empty: string;
  };
  enrollment: {
    kicker: string;
    title: string;
    subtitle: string;
    videoBadge: string;
    videoTitle: string;
    videoPlaying: string;
    studentsCount: string;
    studentsLabel: string;
    aiAvatarDisclaimer: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    courseLabel: string;
    coursePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    contactTimeLabel: string;
    contactTimePlaceholder: string;
    contactTimeOptions: string[];
    consentPrefix: string;
    consentLinkText: string;
    marketingLabel: string;
    submitBtn: string;
    submittingBtn: string;
    trustNote: string;
    successTitle: string;
    successBody: string;
    resetBtn: string;
    errors: {
      name: string;
      course: string;
      phone: string;
      email: string;
      consent: string;
      generic: string;
      rateLimit: string;
    };
  };
  teachers: {
    kicker: string;
    title: string;
    subtitle: string;
    items: Array<{ initials: string; name: string; role: string; bio: string }>;
  };
  faq: {
    kicker: string;
    title: string;
    subtitle: string;
    cta: string;
  };
  footer: {
    tagline: string;
    navTitle: string;
    legalTitle: string;
    contactsTitle: string;
    address: string;
    entityLine: string;
    gdprNotice: string;
    copyright: string;
    cookieSettings: string;
    legalLinks: {
      privacy: string;
      cookie: string;
      terms: string;
      consent: string;
      enrollment: string;
      minors: string;
    };
  };
  cookie: {
    title: string;
    description: string;
    necessaryLabel: string;
    necessaryDesc: string;
    analyticsLabel: string;
    analyticsDesc: string;
    marketingLabel: string;
    marketingDesc: string;
    acceptAll: string;
    rejectOptional: string;
    customize: string;
    savePrefs: string;
    policyLink: string;
  };
  notFound: {
    title: string;
    body: string;
    backHome: string;
  };
}

export const DICTIONARY: Record<Lang, UiDictionary> = {
  ro: {
    brandName: '2B Media School',
    nav: {
      courses: 'Cursuri',
      news: 'Noutăți',
      about: 'Despre noi',
      teachers: 'Profesori',
      faq: 'Întrebări',
      contacts: 'Contacte',
      cta: 'Înscrie-te',
      openMenu: 'Deschide meniul',
      closeMenu: 'Închide meniul',
    },
    hero: {
      badge: 'Noua generație de creatori',
      kicker: 'Școala de Producție Media · Chișinău',
      title: 'Producție video, audio și storytelling digital în studio real',
      subtitle:
        'Programe intensive construite în jurul practicii pe echipament media, cu grupe restrânse și proiecte de portofoliu.',
      cta: 'Înscrie-te',
      secondaryCta: 'Explorează cursurile',
      studioCaption: 'Platou de filmare și cameră acustică',
    },
    about: {
      kicker: 'Metodologie',
      title: 'Învățare aplicată direct pe platoul de producție',
      lead: 'La 2B Media School nu memorăm prezentări teoretice. Fiecare curs îmbină briefing-uri scurte cu lucru efectiv pe camere și stații calibrate de montaj.',
      pillars: [
        {
          num: '01.',
          title: 'Echipament de studio',
          desc: 'Camere, sisteme de iluminare și stații de montaj disponibile pentru orele de laborator.',
        },
        {
          num: '02.',
          title: 'Grupe restrânse de studiu',
          desc: 'Organizare în echipe compacte pentru colaborare directă și evaluare individuală.',
        },
        {
          num: '03.',
          title: 'Proiecte practice de final',
          desc: 'Finalizarea unui proiect aplicat pentru portofoliul personal, prezentat în cadrul școlii.',
        },
      ],
      metrics: [
        { value: '4', label: 'Direcții de producție' },
        { value: '2B', label: 'Laborator media' },
        { value: '100%', label: 'Abordare practică' },
        { value: 'MD', label: 'Chișinău' },
      ],
    },
    courses: {
      kicker: 'Programe de studiu',
      title: 'Direcții practice de pregătire media',
      subtitle: 'Alege specializarea potrivită obiectivelor tale și rezervă o consultație cu coordonatorul academic.',
      btnSignup: 'Înscrie-te',
      btnDetails: 'Detalii',
      formatLabel: 'Format',
      durationLabel: 'Durată',
      audienceLabel: 'Pentru cine este',
      programTitle: 'Structura programului',
      backToCourses: 'Toate cursurile',
      noPricesNote: 'Condițiile de participare și calendarul grupelor se comunică individual după înscriere.',
    },
    news: {
      kicker: 'Jurnal de studio',
      title: 'Noutăți și evenimente 2B Media School',
      subtitle: 'Premiere ale absolvenților, ateliere deschise și actualizări din laboratorul nostru media.',
      readMore: 'Citește articolul',
      backToNews: 'Înapoi la noutăți',
      viewAll: 'Toate noutățile',
      allTitle: 'Toate noutățile',
      allSubtitle: 'Arhiva completă a jurnalului de studio 2B Media School.',
      empty: 'Nu sunt încă noutăți publicate.',
    },
    enrollment: {
      kicker: 'Admitere',
      title: 'Rezervă un loc sau programează o vizită în studio',
      subtitle: 'Completează datele de contact și un coordonator îți va transmite orarul grupelor și pașii de înscriere.',
      videoBadge: 'Previzualizare studio',
      videoTitle: 'Atmosfera din laboratorul 2B Media School',
      videoPlaying: 'Redare secvență de studio…',
      studentsCount: '2B',
      studentsLabel: 'programe practice de producție media și storytelling',
      aiAvatarDisclaimer: 'Ilustrații simbolice generate AI — nu reprezintă studenți reali.',
      formTitle: 'Formular de înscriere',
      nameLabel: 'Nume și prenume',
      namePlaceholder: 'Ex: Elena Moraru',
      courseLabel: 'Alege cursul',
      coursePlaceholder: 'Selectează un curs',
      phoneLabel: 'Telefon',
      phonePlaceholder: '69 123 456',
      emailLabel: 'Email',
      emailPlaceholder: 'elena@exemplu.md',
      messageLabel: 'Mesaj (opțional)',
      messagePlaceholder: 'Spune-ne despre obiectivele sau experiența ta',
      contactTimeLabel: 'Momentul preferat de contact (opțional)',
      contactTimePlaceholder: 'Alege un interval',
      contactTimeOptions: [
        'Dimineața (09:00–12:00)',
        'După-amiaza (12:00–18:00)',
        'Seara (18:00–21:00)',
        'Oricând',
      ],
      consentPrefix: 'Prin trimiterea formularului, confirmați că sunteți de acord cu',
      consentLinkText: 'Politica de confidențialitate',
      marketingLabel: 'Doresc să primesc noutăți despre ateliere deschise și grupe noi (confirmare dublă pe email).',
      submitBtn: 'Înscrie-te',
      submittingBtn: 'Se trimite…',
      trustNote: 'Fără spam. Doar informații utile despre admitere și orar.',
      successTitle: 'Cererea a fost înregistrată',
      successBody: 'Vă mulțumim! Un reprezentant 2B Media School vă va contacta pentru confirmarea detaliilor și a programului.',
      resetBtn: 'Trimite o altă cerere',
      errors: {
        name: 'Introduceți numele complet (minim 2 caractere).',
        course: 'Selectați cursul care vă interesează.',
        phone: 'Introduceți un număr de telefon internațional valid.',
        email: 'Introduceți o adresă de email validă.',
        consent: 'Este necesar acordul pentru prelucrarea datelor conform Politicii de confidențialitate.',
        generic: 'Nu am putut trimite cererea. Verificați câmpurile și încercați din nou.',
        rateLimit: 'Prea multe încercări într-un interval scurt. Vă rugăm să așteptați câteva minute.',
      },
    },
    teachers: {
      kicker: 'Echipa academică',
      title: 'Mentorii tăi',
      subtitle: 'Practicieni activi în producție video, storytelling digital și regie de studio.',
      items: [
        {
          initials: 'AM',
          name: 'Alex M.',
          role: 'Regizor & AI Creative Lead',
          bio: 'Experiență în regie comercială, fluxuri cinema și post-producție video.',
        },
        {
          initials: 'MD',
          name: 'Maria D.',
          role: 'Videograf & Content Strategist',
          bio: 'Coordonează proiectele de format scurt, filmare de platou și producție social-first.',
        },
        {
          initials: 'VT',
          name: 'Vlad T.',
          role: 'Motion Designer & Sound Producer',
          bio: 'Specializat în pachete broadcast, identitate vizuală și inginerie audio de studio.',
        },
      ],
    },
    faq: {
      kicker: 'Întrebări frecvente',
      title: 'Răspunsuri despre cursuri și admitere',
      subtitle: 'Detalii esențiale despre format, echipamente, certificate și prelucrarea datelor.',
      cta: 'Vreau să învăț',
    },
    footer: {
      tagline: 'Școală practică de producție video, storytelling digital, podcasting și motion design.',
      navTitle: 'Navigare',
      legalTitle: 'Documente legale',
      contactsTitle: 'Contacte și sediu',
      address: 'Chișinău, Republica Moldova',
      entityLine: '2B Media School',
      gdprNotice: 'Datele colectate prin formulare sunt prelucrate exclusiv pentru comunicare educațională și admitere, conform normelor de confidențialitate.',
      copyright: '© 2026 2B Media School. Toate drepturile rezervate.',
      cookieSettings: 'Setări cookie',
      legalLinks: {
        privacy: 'Politica de confidențialitate',
        cookie: 'Politica de cookie',
        terms: 'Termeni și condiții',
        consent: 'Consimțământ prelucrare date',
        enrollment: 'Reguli de înscriere',
        minors: 'Politica privind minorii',
      },
    },
    cookie: {
      title: 'Preferințe privind modulele cookie',
      description: 'Folosim cookie-uri strict necesare pentru funcționarea site-ului și, doar cu acordul dvs., module de analiză și marketing (Consent Mode v2).',
      necessaryLabel: 'Strict necesare',
      necessaryDesc: 'Întotdeauna active pentru sesiune, securitate și preferința de limbă.',
      analyticsLabel: 'Analiză (GA4)',
      analyticsDesc: 'Ne ajută să înțelegem navigarea anonimă pe paginile de curs.',
      marketingLabel: 'Marketing și atribuire',
      marketingDesc: 'Măsoară eficiența campaniilor de admitere.',
      acceptAll: 'Acceptă tot',
      rejectOptional: 'Doar necesare',
      customize: 'Personalizează',
      savePrefs: 'Salvează preferințele',
      policyLink: 'Politica de cookie',
    },
    notFound: {
      title: 'Pagina nu a fost găsită',
      body: 'Ruta solicitată nu există sau a fost mutată.',
      backHome: 'Înapoi la pagina principală',
    },
  },
  en: {
    brandName: '2B Media School',
    nav: {
      courses: 'Courses',
      news: 'News',
      about: 'About',
      teachers: 'Mentors',
      faq: 'FAQ',
      contacts: 'Contacts',
      cta: 'Enroll',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    hero: {
      badge: 'New generation of creators',
      kicker: 'Media Production Academy · Chisinau',
      title: 'Video production, audio craft, and digital storytelling in a real studio',
      subtitle:
        'Hands-on cohorts built around media equipment, small groups, and portfolio deliverables.',
      cta: 'Enroll',
      secondaryCta: 'Explore courses',
      studioCaption: 'Film stage & acoustic audio booth',
    },
    about: {
      kicker: 'Methodology',
      title: 'Applied learning directly on the production floor',
      lead: 'At 2B Media School we replace passive slide decks with studio floor practice. Every program pairs concise briefings with direct work on cameras and calibrated editing suites.',
      pillars: [
        {
          num: '01.',
          title: 'Studio equipment',
          desc: 'Cameras, lighting systems, and editing workstations for lab sessions.',
        },
        {
          num: '02.',
          title: 'Compact study cohorts',
          desc: 'Organized in small teams for direct collaboration and individual evaluation.',
        },
        {
          num: '03.',
          title: 'Practical final projects',
          desc: 'Completion of an applied project for personal portfolios, presented at the school.',
        },
      ],
      metrics: [
        { value: '4', label: 'Production tracks' },
        { value: '2B', label: 'Media laboratory' },
        { value: '100%', label: 'Hands-on focus' },
        { value: 'MD', label: 'Chisinau' },
      ],
    },
    courses: {
      kicker: 'Curriculum',
      title: 'Practical media production tracks',
      subtitle: 'Choose the track aligned with your goals and schedule an admissions conversation.',
      btnSignup: 'Enroll',
      btnDetails: 'Details',
      formatLabel: 'Format',
      durationLabel: 'Duration',
      audienceLabel: 'Who it is for',
      programTitle: 'Syllabus outline',
      backToCourses: 'All courses',
      noPricesNote: 'Enrollment terms and upcoming cohort schedules are shared individually upon inquiry.',
    },
    news: {
      kicker: 'Studio Journal',
      title: '2B Media School News & Events',
      subtitle: 'Graduate screenings, open studio workshops, and lab updates.',
      readMore: 'Read article',
      backToNews: 'Back to news',
      viewAll: 'All news',
      allTitle: 'All news',
      allSubtitle: 'The complete 2B Media School studio journal archive.',
      empty: 'No news items are published yet.',
    },
    enrollment: {
      kicker: 'Admissions',
      title: 'Reserve your seat or book a studio tour',
      subtitle: 'Share your contact details and our coordinator will send cohort schedules and onboarding steps.',
      videoBadge: 'Studio Preview',
      videoTitle: 'Inside the 2B Media School production lab',
      videoPlaying: 'Playing studio reel preview…',
      studentsCount: '2B',
      studentsLabel: 'have completed practical training programs',
      aiAvatarDisclaimer: 'AI-generated placeholder avatars — not real students.',
      formTitle: 'Enrollment inquiry',
      nameLabel: 'Full name',
      namePlaceholder: 'e.g. Elena Moraru',
      courseLabel: 'Choose a course',
      coursePlaceholder: 'Select a course',
      phoneLabel: 'Phone number',
      phonePlaceholder: '69 123 456',
      emailLabel: 'Email address',
      emailPlaceholder: 'elena@example.md',
      messageLabel: 'Message (optional)',
      messagePlaceholder: 'Tell us about your goals or experience',
      contactTimeLabel: 'Preferred contact time (optional)',
      contactTimePlaceholder: 'Choose a time range',
      contactTimeOptions: [
        'Morning (09:00–12:00)',
        'Afternoon (12:00–18:00)',
        'Evening (18:00–21:00)',
        'Anytime',
      ],
      consentPrefix: 'By submitting this form, you agree to our',
      consentLinkText: 'Privacy Policy',
      marketingLabel: 'Send me occasional updates about open workshops and new cohorts (double opt-in by email).',
      submitBtn: 'Enroll',
      submittingBtn: 'Submitting…',
      trustNote: 'No spam. Only useful cohort schedules and admissions info.',
      successTitle: 'Inquiry received',
      successBody: 'Thank you! A 2B Media School representative will contact you to confirm details and schedule.',
      resetBtn: 'Submit another inquiry',
      errors: {
        name: 'Please enter your full name (at least 2 characters).',
        course: 'Please select a course.',
        phone: 'Please enter a valid international phone number.',
        email: 'Please enter a valid email address.',
        consent: 'Privacy Policy consent is required before submitting.',
        generic: 'Unable to submit inquiry. Please review the highlighted fields.',
        rateLimit: 'Too many requests in a short time. Please wait a few minutes.',
      },
    },
    teachers: {
      kicker: 'Faculty & Practitioners',
      title: 'Your mentors',
      subtitle: 'Active industry practitioners across directing, social video, motion graphics, and sound.',
      items: [
        {
          initials: 'AM',
          name: 'Alex M.',
          role: 'Director & AI Creative Lead',
          bio: 'Experience in commercial directing, cinema workflows, and video post-production.',
        },
        {
          initials: 'MD',
          name: 'Maria D.',
          role: 'Videographer & Content Strategist',
          bio: 'Leads short-form studio shoots, editorial pacing, and digital storytelling pipelines.',
        },
        {
          initials: 'VT',
          name: 'Vlad T.',
          role: 'Motion Designer & Sound Producer',
          bio: 'Specializes in broadcast graphics, brand motion systems, and acoustic studio mastering.',
        },
      ],
    },
    faq: {
      kicker: 'FAQ',
      title: 'Questions about courses & admissions',
      subtitle: 'Key details on studio access, cohort format, certification, and data protection.',
      cta: 'Start learning',
    },
    footer: {
      tagline: 'Practical academy for video production, digital storytelling, podcasting, and motion design.',
      navTitle: 'Navigation',
      legalTitle: 'Legal & Compliance',
      contactsTitle: 'Contacts & Campus',
      address: 'Chisinau, Republic of Moldova',
      entityLine: '2B Media School',
      gdprNotice: 'Form data is processed exclusively for educational communication and admissions, in accordance with privacy rules.',
      copyright: '© 2026 2B Media School. All rights reserved.',
      cookieSettings: 'Cookie settings',
      legalLinks: {
        privacy: 'Privacy Policy',
        cookie: 'Cookie Policy',
        terms: 'Terms of Service',
        consent: 'Data Processing Consent',
        enrollment: 'Enrollment Rules',
        minors: 'Minors Policy',
      },
    },
    cookie: {
      title: 'Cookie & Consent Preferences',
      description: 'We use strictly necessary cookies for site operation and, only with your opt-in, analytics and marketing storage (Consent Mode v2).',
      necessaryLabel: 'Strictly necessary',
      necessaryDesc: 'Always active for session security and language preference.',
      analyticsLabel: 'Analytics (GA4)',
      analyticsDesc: 'Helps us understand anonymous course page usage.',
      marketingLabel: 'Marketing & Attribution',
      marketingDesc: 'Measures enrollment campaign effectiveness.',
      acceptAll: 'Accept all',
      rejectOptional: 'Necessary only',
      customize: 'Customize',
      savePrefs: 'Save preferences',
      policyLink: 'Cookie Policy',
    },
    notFound: {
      title: 'Page not found',
      body: 'The requested page does not exist or has been moved.',
      backHome: 'Back to homepage',
    },
  },
  ru: {
    brandName: '2B Media School',
    nav: {
      courses: 'Курсы',
      news: 'Новости',
      about: 'О школе',
      teachers: 'Преподаватели',
      faq: 'FAQ',
      contacts: 'Контакты',
      cta: 'Записаться',
      openMenu: 'Открыть меню',
      closeMenu: 'Закрыть меню',
    },
    hero: {
      badge: 'Новое поколение креаторов',
      kicker: 'Школа медиапроизводства · Кишинёв',
      title: 'Видеопроизводство, звук и цифровой сторителлинг в реальной студии',
      subtitle:
        'Практические программы на медиаоборудовании, малые группы и проекты в портфолио.',
      cta: 'Записаться',
      secondaryCta: 'Смотреть курсы',
      studioCaption: 'Съёмочный павильон и студия',
    },
    about: {
      kicker: 'Методология',
      title: 'Прикладное обучение на реальной съёмочной площадке',
      lead: 'В 2B Media School мы заменяем сухие лекции практикой в студии. Каждое занятие сочетает короткий разбор задач с работой на камерах и монтажных станциях.',
      pillars: [
        {
          num: '01.',
          title: 'Студийная техника',
          desc: 'Камеры, свет и монтажные станции для практических занятий.',
        },
        {
          num: '02.',
          title: 'Малые группы',
          desc: 'Организация в компактных командах для совместной работы и оценки.',
        },
        {
          num: '03.',
          title: 'Практические проекты',
          desc: 'Завершение прикладного проекта для личного портфолио с презентацией в школе.',
        },
      ],
      metrics: [
        { value: '4', label: 'Направления обучения' },
        { value: '2B', label: 'Медиа-лаборатория' },
        { value: '100%', label: 'Практический фокус' },
        { value: 'MD', label: 'Кишинёв' },
      ],
    },
    courses: {
      kicker: 'Учебные программы',
      title: 'Практические направления медиашколы',
      subtitle: 'Выберите программу под ваши задачи и оставьте заявку на консультацию с координатором.',
      btnSignup: 'Записаться',
      btnDetails: 'Подробнее',
      formatLabel: 'Формат',
      durationLabel: 'Длительность',
      audienceLabel: 'Для кого курс',
      programTitle: 'Программа курса',
      backToCourses: 'Все курсы',
      noPricesNote: 'Условия участия и расписание ближайшего потока уточняются индивидуально после подачи заявки.',
    },
    news: {
      kicker: 'Журнал студии',
      title: 'Новости и события 2B Media School',
      subtitle: 'Премьерные показы выпускников, открытые воркшопы и обновления нашей медиа-лаборатории.',
      readMore: 'Читать материал',
      backToNews: 'Ко всем новостям',
      viewAll: 'Все новости',
      allTitle: 'Все новости',
      allSubtitle: 'Полный архив журнала студии 2B Media School.',
      empty: 'Новостей пока нет.',
    },
    enrollment: {
      kicker: 'Поступление',
      title: 'Забронируйте место или запишитесь на экскурсию в студию',
      subtitle: 'Заполните контакты, и координатор пришлёт расписание ближайших групп и детали поступления.',
      videoBadge: 'Превью студии',
      videoTitle: 'Атмосфера в лаборатории 2B Media School',
      videoPlaying: 'Воспроизведение студийного превью…',
      studentsCount: '2B',
      studentsLabel: 'прошли программы практической подготовки',
      aiAvatarDisclaimer: 'Иллюстративные аватары сгенерированы ИИ — не реальные студенты.',
      formTitle: 'Форма записи',
      nameLabel: 'Имя и фамилия',
      namePlaceholder: 'Например: Елена Морару',
      courseLabel: 'Выберите курс',
      coursePlaceholder: 'Выберите программу',
      phoneLabel: 'Телефон',
      phonePlaceholder: '69 123 456',
      emailLabel: 'Email',
      emailPlaceholder: 'elena@example.md',
      messageLabel: 'Сообщение (необязательно)',
      messagePlaceholder: 'Расскажите о ваших целях или опыте',
      contactTimeLabel: 'Предпочтительное время связи (необязательно)',
      contactTimePlaceholder: 'Выберите интервал',
      contactTimeOptions: [
        'Утро (09:00–12:00)',
        'День (12:00–18:00)',
        'Вечер (18:00–21:00)',
        'В любое время',
      ],
      consentPrefix: 'Отправляя форму, вы соглашаетесь с',
      consentLinkText: 'Политикой конфиденциальности',
      marketingLabel: 'Хочу получать приглашения на открытые воркшопы и новые наборы (двойное подтверждение по email).',
      submitBtn: 'Записаться',
      submittingBtn: 'Отправка…',
      trustNote: 'Без спама. Только расписание потоков и детали поступления.',
      successTitle: 'Заявка успешно отправлена',
      successBody: 'Спасибо! Представитель 2B Media School свяжется с вами для подтверждения деталей и расписания.',
      resetBtn: 'Отправить ещё одну заявку',
      errors: {
        name: 'Укажите имя и фамилию (минимум 2 символа).',
        course: 'Выберите интересующий вас курс.',
        phone: 'Введите корректный международный номер телефона.',
        email: 'Введите корректный адрес электронной почты.',
        consent: 'Необходимо согласие с Политикой конфиденциальности.',
        generic: 'Не удалось отправить форму. Проверьте отмеченные поля.',
        rateLimit: 'Слишком много запросов. Повторите попытку через несколько минут.',
      },
    },
    teachers: {
      kicker: 'Команда практиков',
      title: 'Твои менторы',
      subtitle: 'Действующие специалисты в режиссуре, съёмке, моушн-дизайне и студийном звуке.',
      items: [
        {
          initials: 'AM',
          name: 'Алекс М.',
          role: 'Режиссёр и AI Creative Lead',
          bio: 'Опыт в коммерческой режиссуре, кинопроизводстве и видеопостпродакшне.',
        },
        {
          initials: 'MD',
          name: 'Мария Д.',
          role: 'Видеограф и Контент-стратег',
          bio: 'Курирует студийные съёмки, монтаж динамичного видео и цифровой сторителлинг.',
        },
        {
          initials: 'VT',
          name: 'Влад Т.',
          role: 'Моушн-дизайнер и Саунд-продюсер',
          bio: 'Специализируется на эфирной графике, визуальных системах и акустике студии.',
        },
      ],
    },
    faq: {
      kicker: 'Частые вопросы',
      title: 'Вопросы об обучении и зачислении',
      subtitle: 'Ключевая информация о графике, оборудовании, сертификатах и защите данных.',
      cta: 'Хочу учиться',
    },
    footer: {
      tagline: 'Практическая школа видеопроизводства, цифрового сторителлинга, подкастинга и моушн-дизайна.',
      navTitle: 'Навигация',
      legalTitle: 'Правовые документы',
      contactsTitle: 'Контакты и кампус',
      address: 'Кишинёв, Республика Молдова',
      entityLine: '2B Media School',
      gdprNotice: 'Данные из форм обрабатываются исключительно для учебной коммуникации и поступления в соответствии с правилами конфиденциальности.',
      copyright: '© 2026 2B Media School. Все права защищены.',
      cookieSettings: 'Настройки cookie',
      legalLinks: {
        privacy: 'Политика конфиденциальности',
        cookie: 'Политика использования cookie',
        terms: 'Пользовательское соглашение',
        consent: 'Согласие на обработку данных',
        enrollment: 'Правила зачисления',
        minors: 'Политика в отношении несовершеннолетних',
      },
    },
    cookie: {
      title: 'Настройки файлов cookie',
      description: 'Мы используем строго необходимые cookie для работы сайта и, только с вашего согласия, аналитику и маркетинг (Consent Mode v2).',
      necessaryLabel: 'Строго необходимые',
      necessaryDesc: 'Всегда активны для безопасности сессии и сохранения выбранного языка.',
      analyticsLabel: 'Аналитика (GA4)',
      analyticsDesc: 'Помогает оценивать обезличенную посещаемость страниц курсов.',
      marketingLabel: 'Маркетинг и атрибуция',
      marketingDesc: 'Позволяет оценивать эффективность рекламных кампаний.',
      acceptAll: 'Принять все',
      rejectOptional: 'Только необходимые',
      customize: 'Настроить',
      savePrefs: 'Сохранить выбор',
      policyLink: 'Политика cookie',
    },
    notFound: {
      title: 'Страница не найдена',
      body: 'Запрошенная страница не существует или была перемещена.',
      backHome: 'Вернуться на главную',
    },
  },
};
