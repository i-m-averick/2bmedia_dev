import { db } from './db.ts';
import { hashPassword } from './security.ts';
import { NEUTRAL_DICTIONARY, NEUTRAL_SEO } from './neutralContent.ts';
import { NEUTRAL_LEGAL } from './neutralLegal.ts';

export function seedInitialData(): void {
  const now = new Date().toISOString();

  // Optional env-configured initial admin (never hardcoded secrets)
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envEmail && envPass) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(envEmail);
    if (!existing) {
      db.prepare(
        'INSERT INTO users (email, name, role, password_hash, totp_secret, totp_enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(envEmail, 'Administrator', 'admin', hashPassword(envPass), '', 0, now);
    }
  }

  const courseCount = (db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number }).c;
  if (courseCount === 0) {
    const insertCourse = db.prepare(`
      INSERT INTO courses (
        slug, order_index, active, image_url,
        name_ro, name_en, name_ru,
        brief_ro, brief_en, brief_ru,
        full_ro, full_en, full_ru,
        program_ro, program_en, program_ru,
        audience_ro, audience_en, audience_ru,
        format_ro, format_en, format_ru,
        duration_ro, duration_en, duration_ru,
        seo_title_ro, seo_title_en, seo_title_ru,
        seo_desc_ro, seo_desc_en, seo_desc_ru,
        teacher_name, teacher_role_ro, teacher_role_en, teacher_role_ru, teacher_photo_url,
        created_at, updated_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertCourse.run(
      'video-production-directing',
      1,
      '/src/assets/images/course_video_production_1796423037242.jpg',
      'Producție Video și Regie Comercială',
      'Video Production & Commercial Directing',
      'Видеопроизводство и коммерческая режиссура',
      'Producție video și regie comercială: de la idee la montaj.',
      'Video production and commercial directing: from idea to edit.',
      'Видеопроизводство и коммерческая режиссура: от идеи до монтажа.',
      '<p>Detalii despre programă se publică înainte de lansare.</p>',
      '<p>Programme details will be published before launch.</p>',
      '<p>Детали программы будут опубликованы перед запуском.</p>',
      '<p>Detalii despre structura programului vor fi publicate înainte de lansare.</p>',
      '<p>Programme structure details will be published before launch.</p>',
      '<p>Детали структуры программы будут опубликованы перед запуском.</p>',
      'Detalii despre publicul-țintă se publică înainte de lansare.',
      'Audience details will be published before launch.',
      'Подробности об аудитории будут опубликованы перед запуском.',
      'Formatul se confirmă la înscriere',
      'Format confirmed on enrollment',
      'Формат уточняется при записи',
      'Durata se confirmă la înscriere',
      'Duration confirmed on enrollment',
      'Длительность уточняется при записи',
      'Curs Producție Video și Regie — 2B Media School',
      'Video Production & Directing Course — 2B Media School',
      'Курс видеопроизводства и режиссуры — 2B Media School',
      'Producție video și regie comercială — 2B Media School.',
      'Video production and commercial directing — 2B Media School.',
      'Видеопроизводство и коммерческая режиссура — 2B Media School.',
      '',
      '',
      '',
      '',
      '',
      now,
      now
    );

    insertCourse.run(
      'smm-digital-storytelling',
      2,
      '/src/assets/images/course_smm_storytelling_1796423038777.jpg',
      'SMM, Reels și Storytelling Digital',
      'SMM, Reels & Digital Storytelling',
      'SMM, Reels и цифровой сторителлинг',
      'SMM și storytelling digital: conținut pentru rețelele sociale.',
      'SMM and digital storytelling: content for social media.',
      'SMM и цифровой сторителлинг: контент для соцсетей.',
      '<p>Detalii despre programă se publică înainte de lansare.</p>',
      '<p>Programme details will be published before launch.</p>',
      '<p>Детали программы будут опубликованы перед запуском.</p>',
      '<p>Detalii despre structura programului vor fi publicate înainte de lansare.</p>',
      '<p>Programme structure details will be published before launch.</p>',
      '<p>Детали структуры программы будут опубликованы перед запуском.</p>',
      'Detalii despre publicul-țintă se publică înainte de lansare.',
      'Audience details will be published before launch.',
      'Подробности об аудитории будут опубликованы перед запуском.',
      'Formatul se confirmă la înscriere',
      'Format confirmed on enrollment',
      'Формат уточняется при записи',
      'Durata se confirmă la înscriere',
      'Duration confirmed on enrollment',
      'Длительность уточняется при записи',
      'Curs SMM și Storytelling Digital — 2B Media School',
      'SMM & Digital Storytelling Course — 2B Media School',
      'Курс SMM и цифрового сторителлинга — 2B Media School',
      'SMM, Reels și storytelling digital — 2B Media School.',
      'SMM, Reels and digital storytelling — 2B Media School.',
      'SMM, Reels и цифровой сторителлинг — 2B Media School.',
      '',
      '',
      '',
      '',
      '',
      now,
      now
    );

    insertCourse.run(
      'podcasting-sound-design',
      3,
      '/src/assets/images/course_podcast_sound_1796423038738.jpg',
      'Podcasting și Inginerie de Sunet',
      'Podcasting & Broadcast Sound Design',
      'Подкастинг и саунд-дизайн',
      'Podcasting și inginerie de sunet pentru emisiuni audio.',
      'Podcasting and sound design for audio shows.',
      'Подкастинг и саунд-дизайн для аудиопрограмм.',
      '<p>Detalii despre programă se publică înainte de lansare.</p>',
      '<p>Programme details will be published before launch.</p>',
      '<p>Детали программы будут опубликованы перед запуском.</p>',
      '<p>Detalii despre structura programului vor fi publicate înainte de lansare.</p>',
      '<p>Programme structure details will be published before launch.</p>',
      '<p>Детали структуры программы будут опубликованы перед запуском.</p>',
      'Detalii despre publicul-țintă se publică înainte de lansare.',
      'Audience details will be published before launch.',
      'Подробности об аудитории будут опубликованы перед запуском.',
      'Formatul se confirmă la înscriere',
      'Format confirmed on enrollment',
      'Формат уточняется при записи',
      'Durata se confirmă la înscriere',
      'Duration confirmed on enrollment',
      'Длительность уточняется при записи',
      'Curs Podcasting și Sunet — 2B Media School',
      'Podcasting & Sound Design Course — 2B Media School',
      'Курс подкастинга и звукорежиссуры — 2B Media School',
      'Podcasting și inginerie de sunet — 2B Media School.',
      'Podcasting and sound design — 2B Media School.',
      'Подкастинг и саунд-дизайн — 2B Media School.',
      '',
      '',
      '',
      '',
      '',
      now,
      now
    );

    insertCourse.run(
      'motion-design-editing',
      4,
      '/src/assets/images/course_motion_design_1796423038746.jpg',
      'Motion Design și Post-Producție Avansată',
      'Motion Design & Editorial Post-Production',
      'Моушн-дизайн и продвинутый постпродакшн',
      'Motion design și post-producție video.',
      'Motion design and video post-production.',
      'Моушн-дизайн и видеопостпродакшн.',
      '<p>Detalii despre programă se publică înainte de lansare.</p>',
      '<p>Programme details will be published before launch.</p>',
      '<p>Детали программы будут опубликованы перед запуском.</p>',
      '<p>Detalii despre structura programului vor fi publicate înainte de lansare.</p>',
      '<p>Programme structure details will be published before launch.</p>',
      '<p>Детали структуры программы будут опубликованы перед запуском.</p>',
      'Detalii despre publicul-țintă se publică înainte de lansare.',
      'Audience details will be published before launch.',
      'Подробности об аудитории будут опубликованы перед запуском.',
      'Formatul se confirmă la înscriere',
      'Format confirmed on enrollment',
      'Формат уточняется при записи',
      'Durata se confirmă la înscriere',
      'Duration confirmed on enrollment',
      'Длительность уточняется при записи',
      'Curs Motion Design și Post-Producție — 2B Media School',
      'Motion Design & Post-Production Course — 2B Media School',
      'Курс моушн-дизайна и постпродакшна — 2B Media School',
      'Motion design și post-producție — 2B Media School.',
      'Motion design and post-production — 2B Media School.',
      'Моушн-дизайн и постпродакшн — 2B Media School.',
      '',
      '',
      '',
      '',
      '',
      now,
      now
    );
  }

  const newsCount = (db.prepare('SELECT COUNT(*) as c FROM news').get() as { c: number }).c;
  if (newsCount === 0) {
    const insertNews = db.prepare(`
      INSERT INTO news (
        slug, status, cover_url, published_at,
        title_ro, title_en, title_ru,
        brief_ro, brief_en, brief_ru,
        body_ro, body_en, body_ru,
        seo_title_ro, seo_title_en, seo_title_ru,
        seo_desc_ro, seo_desc_en, seo_desc_ru,
        created_at, updated_at
      ) VALUES (?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const aiNewsItems = [
      {
        slug: 'openai-gpt-5-announcement-multimodal-reasoning',
        cover_url: '/src/assets/images/hero_media_studio_1796423036779.jpg',
        published_at: new Date(Date.now() - 86400000 * 1).toISOString(),
        title_ro: 'OpenAI anunță arhitectura multimodală avansată pentru raționament video și audio',
        title_en: 'OpenAI Announces Advanced Multimodal Architecture for Video and Audio Reasoning',
        title_ru: 'OpenAI анонсирует передовую мультимодальную архитектуру для видео и аудиоанализа',
        brief_ro: 'Noua generație de modele aduce capabilități native de înțelegere a fluxului video în timp real și sinteză vocală hiper-realistă.',
        brief_en: 'The next model generation brings native real-time video stream understanding and hyper-realistic voice synthesis.',
        brief_ru: 'Новое поколение моделей обеспечивает нативное понимание видеопотока в реальном времени и гиперреалистичный синтез речи.',
        body_ro: '<p>OpenAI a prezentat cel mai recent update arhitectural care integrează direct procesarea video și audio în motorul de bază. Această evoluție permite creatorilor de conținut și studiourilor media să genereze și să editeze cadre video complexe direct prin interacțiune conversațională.</p><p>Experții subliniază că tranziția către modele native multimodale reduce latența și elimină pașii intermediari de conversie text-imagine.</p>',
        body_en: '<p>OpenAI has unveiled its latest architectural update integrating direct video and audio processing into the core engine. This evolution enables content creators and media studios to generate and edit complex video frames directly through conversational interaction.</p><p>Experts note that the transition to native multimodal models reduces latency and eliminates intermediate text-to-image conversion steps.</p>',
        body_ru: '<p>OpenAI представила последнее архитектурное обновление, интегрирующее прямую обработку видео и аудио в базовый движок. Эта эволюция позволяет создателям контента и медиастудиям генерировать и редактировать сложные видеокадры прямо через диалог.</p><p>Эксперты отмечают, что переход к нативным мультимодальным моделям снижает задержку и устраняет промежуточные этапы конвертации текста в изображение.</p>',
        seo_title_ro: 'OpenAI anunță arhitectură multimodală avansată — 2B Media School',
        seo_title_en: 'OpenAI Announces Advanced Multimodal Architecture — 2B Media School',
        seo_title_ru: 'OpenAI анонсирует мультимодальную архитектуру — 2B Media School',
        seo_desc_ro: 'Află cum noua generație de modele OpenAI influențează producția video și media digitală.',
        seo_desc_en: 'Discover how the new generation of OpenAI models impacts video production and digital media.',
        seo_desc_ru: 'Узнайте, как новое поколение моделей OpenAI влияет на видеопроизводство и цифровые медиа.',
      },
      {
        slug: 'sora-video-generation-commercial-workflows',
        cover_url: '/src/assets/images/course_video_production_1796423037242.jpg',
        published_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        title_ro: 'Integrarea modelului Sora în fluxurile comerciale de pre-producție video',
        title_en: 'Integrating Sora Video Generation into Commercial Pre-Production Workflows',
        title_ru: 'Интеграция генерации видео Sora в коммерческие препродакшн-процессы',
        brief_ro: 'Studiourile de producție din Europa adoptă instrumente generative pentru crearea rapidă de storyboard-uri și previzualizări 3D.',
        brief_ru: 'Европейские производственные студии внедряют генеративные инструменты для быстрой раскадровки и 3D-превизуализации.',
        brief_en: 'European production studios are adopting generative tools for rapid storyboard creation and 3D pre-visualization.',
        body_ro: '<p>Modelul Sora de generare video de înaltă fidelitate schimbă modul în care regizorii și directorii de imagine își planifică spoturile comerciale. Prin crearea instantanee de machete vizuale detaliate, echipele pot testa unghiuri de cameră și scheme de iluminare înainte de filmare.</p><p>La 2B Media School, aceste practici sunt integrate în modulele avansate de regie.</p>',
        body_ru: '<p>Модель генерации видеовысокой точности Sora меняет подход режиссёров и операторов к планированию коммерческих роликов. Мгновенно создавая детализированные визуальные макеты, команды могут тестировать ракурсы и схемы света до съёмок.</p><p>В 2B Media School эти практики интегрированы в продвинутые модули режиссуры.</p>',
        body_en: '<p>The Sora high-fidelity video generation model is transforming how commercial directors and cinematographers plan their spots. By instantly producing detailed visual mockups, teams can test camera angles and lighting setups before shooting.</p><p>At 2B Media School, these workflows are integrated into advanced directing modules.</p>',
        seo_title_ro: 'Sora în pre-producția comercială — 2B Media School',
        seo_title_en: 'Sora in Commercial Pre-Production — 2B Media School',
        seo_title_ru: 'Sora в коммерческом препродакшне — 2B Media School',
        seo_desc_ro: 'Cum influențează modelul Sora storyboard-ul și planificarea spoturilor publicitare.',
        seo_desc_en: 'How the Sora model impacts storyboarding and commercial advertising planning.',
        seo_desc_ru: 'Как модель Sora влияет на раскадровку и планирование рекламных роликов.',
      },
      {
        slug: 'elevenlabs-multilingual-voice-cloning-broadcasting',
        cover_url: '/src/assets/images/course_podcast_sound_1796423038738.jpg',
        published_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        title_ro: 'ElevenLabs lansează instrumente profesionale de clonare vocală multilingvă pentru podcasturi',
        title_en: 'ElevenLabs Launches Professional Multilingual Voice Cloning for Podcasting',
        title_ru: 'ElevenLabs запускает профессиональные инструменты многоязычного клонирования голоса для подкастов',
        brief_ro: 'Tehnologia de sinteză vocală permite localizarea automată a emisiunilor audio păstrând timbrul și emoția originală.',
        brief_en: 'Voice synthesis technology enables automated audio show localization while preserving original timbre and emotion.',
        brief_ru: 'Технология синтеза речи позволяет автоматически локализовать аудиошоу с сохранением оригинального тембра и эмоций.',
        body_ro: '<p>Podcasterii și creatorii de conținut pot acum să-și traducă și să-și republice episoadele în limbi străine menținându-și propria voce intactă. Sistemele avansate de la ElevenLabs analizează inflexiunile vocale și respirația, oferind un rezultat imposibil de deosebit de o înregistrare în studio.</p>',
        body_en: '<p>Podcasters and content creators can now translate and republish episodes into foreign languages while keeping their exact voice intact. Advanced ElevenLabs systems analyze vocal inflections and breathing pauses, yielding indistinguishable studio-grade output.</p>',
        body_ru: '<p>Подкастеры и создатели контента теперь могут переводить и публиковать эпизоды на иностранных языках, сохраняя свой голос. Продвинутые системы ElevenLabs анализируют голосовые интонации и паузы дыхания, обеспечивая студийное качество.</p>',
        seo_title_ro: 'Clonare vocală ElevenLabs pentru podcasturi — 2B Media School',
        seo_title_en: 'ElevenLabs Voice Cloning for Podcasts — 2B Media School',
        seo_title_ru: 'Клонирование голоса ElevenLabs для подкастов — 2B Media School',
        seo_desc_ro: 'Descoperă cum funcționează localizarea vocală AI în producția de podcasturi.',
        seo_desc_en: 'Discover how AI voice localization works in podcast production.',
        seo_desc_ru: 'Узнайте, как работает локализация голоса с помощью ИИ в производстве подкастов.',
      },
      {
        slug: 'runway-gen-3-alpha-cinematic-video-generation',
        cover_url: '/src/assets/images/course_motion_design_1796423038746.jpg',
        published_at: new Date(Date.now() - 86400000 * 4).toISOString(),
        title_ro: 'Runway Gen-3 Alpha redefinește standardele de calitate pentru efecte vizuale și CGI',
        title_en: 'Runway Gen-3 Alpha Redefines Quality Standards for Visual Effects and CGI',
        title_ru: 'Runway Gen-3 Alpha переопределяет стандарты качества для визуальных эффектов и CGI',
        brief_ro: 'Noul motor generativ oferă control cinematic fin asupra mișcărilor camerei și coerenței spațiale în scene complexe.',
        brief_en: 'The new generative engine provides fine cinematic camera movement control and spatial coherence in complex scenes.',
        brief_ru: 'Новый генеративный движок обеспечивает тонкий кинематографический контроль движений камеры и пространственную когерентность.',
        body_ro: '<p>Industria de post-producție integrează Runway Gen-3 pentru compoziting rapid și adăugarea de elemente vizuale complexe. Capacitatea de a menține consistența personajelor și a luminii de-a lungul mai multor secunde deschide noi orizonturi pentru filmul independent.</p>',
        body_en: '<p>The post-production industry is integrating Runway Gen-3 for rapid compositing and adding complex visual elements. The ability to maintain character and lighting consistency across multiple seconds opens new horizons for independent cinema.</p>',
        body_ru: '<p>Индустрия постпродакшна интегрирует Runway Gen-3 для быстрого композитинга и добавления сложных визуальных элементов. Способность сохранять постоянство персонажей и освещения открывает новые горизонты для независимого кино.</p>',
        seo_title_ro: 'Runway Gen-3 Alpha în post-producție — 2B Media School',
        seo_title_en: 'Runway Gen-3 Alpha in Post-Production — 2B Media School',
        seo_title_ru: 'Runway Gen-3 Alpha в постпродакшне — 2B Media School',
        seo_desc_ro: 'Află cum influențează Runway Gen-3 efectes vizuale și motion design-ul.',
        seo_desc_en: 'Learn how Runway Gen-3 impacts visual effects and motion design.',
        seo_desc_ru: 'Узнайте, как Runway Gen-3 влияет на визуальные эффекты и моушн-дизайн.',
      },
      {
        slug: 'adobe-firefly-video-generative-fill-premiere',
        cover_url: '/src/assets/images/course_video_production_1796423037242.jpg',
        published_at: new Date(Date.now() - 86400000 * 5).toISOString(),
        title_ro: 'Adobe introduce funcții de Generative Fill și extindere video în Premiere Pro',
        title_en: 'Adobe Introduces Generative Fill and Video Extension Features in Premiere Pro',
        title_ru: 'Adobe представляет функции Generative Fill и расширения видео в Premiere Pro',
        brief_ro: 'Editorii video pot extinde cadrele filmate și elimina obiecte nedorite direct din cronologia de montaj.',
        brief_en: 'Video editors can extend filmed frames and remove unwanted objects directly from the timeline.',
        brief_ru: 'Видеомонтажёры могут расширять отснятые кадры и удалять нежелательные объекты прямо на таймлайн.',
        body_ro: '<p>Actualizarea suitei Adobe aduce instrumente bazate pe inteligență artificială care simplifică semnificativ fluxurile de lucru de la montaj. Extinderea cadrelor și curățarea fundalurilor devin operațiuni de câteva secunde.</p>',
        body_en: '<p>The Adobe suite update brings AI-powered tools that significantly streamline editing workflows. Frame extension and background cleanup become operations taking mere seconds.</p>',
        body_ru: '<p>Обновление пакета Adobe добавляет инструменты на базе ИИ, значительно упрощающие монтажные процессы. Расширение кадров и очистка фонов занимают считанные секунды.</p>',
        seo_title_ro: 'Adobe Firefly în Premiere Pro — 2B Media School',
        seo_title_en: 'Adobe Firefly in Premiere Pro — 2B Media School',
        seo_title_ru: 'Adobe Firefly в Premiere Pro — 2B Media School',
        seo_desc_ro: 'Noile instrumente AI din Premiere Pro pentru editori video și creatori.',
        seo_desc_en: 'New AI tools in Premiere Pro for video editors and creators.',
        seo_desc_ru: 'Новые инструменты ИИ в Premiere Pro для видеомонтажёров и авторов.',
      },
      {
        slug: 'meta-movie-gen-media-foundation-models',
        cover_url: '/src/assets/images/news_showcase_screening_1796423038717.jpg',
        published_at: new Date(Date.now() - 86400000 * 6).toISOString(),
        title_ro: 'Meta prezintă Movie Gen: noul reper în generarea de conținut video și audio sincronizat',
        title_en: 'Meta Unveils Movie Gen: The New Benchmark in Synchronized Video and Audio Generation',
        title_ru: 'Meta представляет Movie Gen: новый стандарт генерации синхронизированного видео и аудио',
        brief_ro: 'Modelul poate crea clipuri HD de 10 secunde cu efecte sonore ambientale potrivite și tranziții cinematografice.',
        brief_en: 'The model can create 10-second HD clips with matching environmental sound effects and cinematic transitions.',
        brief_ru: 'Модель способна создавать 10-секундные HD-клипы с подходящими звуковыми эффектами и переходами.',
        body_ro: '<p>Meta a detaliat capabilitățile familiei Movie Gen, subliniind precizia ridicată în urmărirea mișcării și generarea automată a coloanei sonore bazate pe text. Tehnologia promite să democratizeze și mai mult producția media independentă.</p>',
        body_en: '<p>Meta detailed the capabilities of the Movie Gen family, emphasizing high motion tracking precision and text-prompted automated soundtrack generation. The technology promises to further democratize independent media production.</p>',
        body_ru: '<p>Meta детализировала возможности семействе Movie Gen, подчеркнув высокую точность отслеживания движений и автоматическую генерацию саундтрека по текстовому запросу. Технология призвана демократизировать независимое производство.</p>',
        seo_title_ro: 'Meta Movie Gen video și audio — 2B Media School',
        seo_title_en: 'Meta Movie Gen Video and Audio — 2B Media School',
        seo_title_ru: 'Meta Movie Gen видео и аудио — 2B Media School',
        seo_desc_ro: 'Totul despre noul model Meta Movie Gen pentru generare video și sunet.',
        seo_desc_en: 'Everything about the new Meta Movie Gen model for video and audio generation.',
        seo_desc_ru: 'Всё о новой модели Meta Movie Gen для генерации видео и звука.',
      },
      {
        slug: 'suno-udio-ai-music-production-broadcast-standards',
        cover_url: '/src/assets/images/course_podcast_sound_1796423038738.jpg',
        published_at: new Date(Date.now() - 86400000 * 7).toISOString(),
        title_ro: 'Evoluția generării muzicale AI: cum influențează Suno și Udio producția de spoturi publicitare',
        title_en: 'The Evolution of AI Music Generation: How Suno and Udio Shape Commercial Advertising',
        title_ru: 'Эволюция генерации музыки ИИ: как Suno и Udio влияют на производство рекламных роликов',
        brief_ro: 'Compozitorii și producătorii folosesc instrumente generative pentru crearea de identități sonore unice și demo-uri rapide.',
        brief_en: 'Composers and producers use generative tools to craft unique sonic brand identities and rapid audio demos.',
        brief_ru: 'Композиторы и продюсеры используют генеративные инструменты для создания уникальной звуковой идентичности брендов.',
        body_ro: '<p>Piața de sound design adoptă rapid soluții generative pentru generarea de coloane sonore originale adaptate ritmului vizual. La 2B Media School, cursinții învață să integreze aceste fluxuri în producțiile lor de podcast și video.</p>',
        body_en: '<p>The sound design market is rapidly adopting generative solutions for custom soundtracks tailored to visual pacing. At 2B Media School, trainees learn to integrate these workflows into their podcast and video productions.</p>',
        body_ru: '<p>Рынок саунд-дизайна активно внедряет генеративные решения для создания оригинальных саундтреков под визуальный ритм. В 2B Media School студенты учатся интегрировать эти инструменты в свои проекты.</p>',
        seo_title_ro: 'Suno și Udio în producția publicitară — 2B Media School',
        seo_title_en: 'Suno and Udio in Advertising Production — 2B Media School',
        seo_title_ru: 'Suno и Udio в производстве рекламы — 2B Media School',
        seo_desc_ro: 'Cum se utilizează muzica generată de AI în spoturi comerciale și media.',
        seo_desc_en: 'How AI-generated music is used in commercial spots and media.',
        seo_desc_ru: 'Как используется музыка, сгенерированная ИИ, в рекламных роликах и медиа.',
      },
      {
        slug: 'davinci-resolve-neural-engine-ai-tools-update',
        cover_url: '/src/assets/images/course_motion_design_1796423038746.jpg',
        published_at: new Date(Date.now() - 86400000 * 8).toISOString(),
        title_ro: 'Blackmagic Design actualizează DaVinci Resolve Neural Engine cu instrumente avansate de izolare audio',
        title_en: 'Blackmagic Design Updates DaVinci Resolve Neural Engine with Advanced Audio Isolation',
        title_ru: 'Blackmagic Design обновляет DaVinci Resolve Neural Engine продвинутыми инструментами изоляции звука',
        brief_ro: 'Noile capabilități de machine learning permit eliminarea zgomotului de fond extrem și izolarea clară a vocilor pe platou.',
        brief_en: 'New machine learning capabilities allow extreme background noise removal and pristine dialogue isolation on set.',
        brief_ru: 'Новые возможности машинного обучения позволяют удалять фоновый шум и чисто изолировать речь на площадке.',
        body_ro: '<p>DaVinci Resolve continuă să integreze funcții bazate pe rețele neuronale pentru colorizare automată, reframing inteligent și curățare audio. Aceste unelte sunt predate în cadrul cursurilor noastre de post-producție avansată.</p>',
        body_en: '<p>DaVinci Resolve continues integrating neural network-driven features for automatic color grading, smart reframing, and audio cleanup. These tools are taught extensively in our advanced post-production courses.</p>',
        body_ru: '<p>DaVinci Resolve продолжает внедрять функции на базе нейросетей для автоматической цветокоррекции, умного фрейминга и очистки звука. Эти инструменты подробно изучаются на наших курсах постпродакшна.</p>',
        seo_title_ro: 'DaVinci Resolve Neural Engine update — 2B Media School',
        seo_title_en: 'DaVinci Resolve Neural Engine Update — 2B Media School',
        seo_title_ru: 'Обновление DaVinci Resolve Neural Engine — 2B Media School',
        seo_desc_ro: 'Descoperă noile unelte AI din DaVinci Resolve pentru montaj și sunet.',
        seo_desc_en: 'Discover the new DaVinci Resolve AI editing and audio tools.',
        seo_desc_ru: 'Откройте для себя новые инструменты ИИ в DaVinci Resolve для монтажа и звука.',
      },
      {
        slug: 'ai-driven-retention-analytics-short-form-video',
        cover_url: '/src/assets/images/course_smm_storytelling_1796423038777.jpg',
        published_at: new Date(Date.now() - 86400000 * 9).toISOString(),
        title_ro: 'Analitica de retenție bazată pe inteligență artificială pentru campanii SMM pe TikTok și Reels',
        title_en: 'AI-Driven Retention Analytics for TikTok and Instagram Reels Campaigns',
        title_ru: 'Аналитика удержания на базе ИИ для кампаний в TikTok и Instagram Reels',
        brief_ro: 'Algoritmii de predicție a atenției ajută creatorii să optimizeze primele trei secunde ale fiecărui videoclip.',
        brief_en: 'Attention prediction algorithms help creators optimize the first three seconds of every short-form clip.',
        brief_ru: 'Алгоритмы прогнозирования внимания помогают авторам оптимизировать первые три секунды каждого ролика.',
        body_ro: '<p>Optimizarea conținutului vertical nu mai este doar o chestiune de intuiție. Noile platforme de analiză bazate pe AI evaluează graficele secundă cu secundă ale ratei de abandon pentru a sugera îmbunătățiri de ritm și montaj.</p>',
        body_en: '<p>Vertical content optimization is no longer just a matter of intuition. New AI-powered analytics platforms evaluate second-by-second drop-off graphs to suggest pacing and editing enhancements.</p>',
        body_ru: '<p>Оптимизация вертикального контента больше не строится только на интуиции. Новые аналитические ИИ-платформы оценивают графики удержания секунда за секундой для рекомендаций по темпу и монтажу.</p>',
        seo_title_ro: 'Analitică AI pentru SMM și Reels — 2B Media School',
        seo_title_en: 'AI Analytics for SMM and Reels — 2B Media School',
        seo_title_ru: 'ИИ-аналитика для SMM и Reels — 2B Media School',
        seo_desc_ro: 'Cum crești retenția pe TikTok și Instagram cu ajutorul analiticii predictive.',
        seo_desc_en: 'How to increase retention on TikTok and Instagram using predictive analytics.',
        seo_desc_ru: 'Как повысить удержание в TikTok и Instagram с помощью предиктивной аналитики.',
      },
      {
        slug: 'virtual-production-led-volumes-unreal-engine-ai',
        cover_url: '/src/assets/images/hero_media_studio_1796423036779.jpg',
        published_at: new Date(Date.now() - 86400000 * 10).toISOString(),
        title_ro: 'Revoluția volumelor LED și Unreal Engine în producția cinematografică modernă',
        title_en: 'The Revolution of LED Volumes and Unreal Engine in Modern Cinematic Production',
        title_ru: 'Революция LED-экранов и Unreal Engine в современном кинопроизводстве',
        brief_ro: 'Fundalurile virtuale generate în timp real înlocuiesc ecranele verzi clasice și reduc costurile de deplasare.',
        brief_en: 'Real-time generated virtual backgrounds replace classic green screens and reduce location travel costs.',
        brief_ru: 'Виртуальные фоны в реальном времени заменяют классические зелёные экраны и снижают расходы на локации.',
        body_ro: '<p>Studiourile de ultimă generație folosesc ecrane LED curbate și randare în timp real în Unreal Engine pentru a proiecta decoruri fotorealiste direct pe platou. Această tehnologie este explorată în cadrul programelor noastre de regie și operare cameră.</p>',
        body_en: '<p>State-of-the-art studios use curved LED walls and real-time Unreal Engine rendering to project photorealistic sets directly on set. This technology is explored within our directing and camera operation programs.</p>',
        body_ru: '<p>Современные студии используют изогнутые LED-экраны и рендеринг в реальном времени в Unreal Engine для проекции фотореалистичных декораций на съёмочной площадке. Эта технология изучается в наших программах.</p>',
        seo_title_ro: 'Volume LED și Unreal Engine în cinema — 2B Media School',
        seo_title_en: 'LED Volumes and Unreal Engine in Cinema — 2B Media School',
        seo_title_ru: 'LED-экраны и Unreal Engine в кино — 2B Media School',
        seo_desc_ro: 'Află cum funcționează producția virtuală LED și randarea în timp real.',
        seo_desc_en: 'Learn how LED virtual production and real-time rendering work.',
        seo_desc_ru: 'Узнайте, как работает виртуальное производство на LED-экранах и рендеринг в реальном времени.',
      },
      {
        slug: 'generative-ai-ethics-copyright-creative-industry',
        cover_url: '/src/assets/images/news_showcase_screening_1796423038717.jpg',
        published_at: new Date(Date.now() - 86400000 * 11).toISOString(),
        title_ro: 'Etica inteligenței artificiale și drepturile de autor în industria creativă europeană',
        title_en: 'AI Ethics and Copyright in the European Creative Industry',
        title_ru: 'Этика искусственного интеллекта и авторское право в европейской креативной индустрии',
        brief_ro: 'Noile reglementări UE impun transparență riguroasă asupra seturilor de date folosite în antrenarea modelelor generative.',
        brief_en: 'New EU regulations mandate rigorous transparency regarding datasets used to train generative models.',
        brief_ru: 'Новые регламенты ЕС требуют строгой прозрачности в отношении датасетов, используемых для обучения моделей.',
        body_ro: '<p>Pe măsură ce instrumentele generative devin omnipresente, specialiștii din media trebuie să cunoască cadrul legal privind proprietatea intelectuală, drepturile de autor și transparența etică conform legislației europene și naționale.</p>',
        body_en: '<p>As generative tools become omnipresent, media professionals must understand the legal framework regarding intellectual property, copyright, and ethical transparency under European and national legislation.</p>',
        body_ru: '<p>По мере распространения генеративных инструментов медиаспециалисты должны понимать правовую базу в отношении интеллектуальной собственности, авторского права и этической прозрачности по законам ЕС.</p>',
        seo_title_ro: 'Etică AI și drepturi de autor în media — 2B Media School',
        seo_title_en: 'AI Ethics and Copyright in Media — 2B Media School',
        seo_title_ru: 'Этика ИИ и авторское право в медиа — 2B Media School',
        seo_desc_ro: 'Cadrul legal european privind utilizarea AI în producția de conținut și media.',
        seo_desc_en: 'The European legal framework regarding AI use in content and media production.',
        seo_desc_ru: 'Европейская правовая база использования ИИ в производстве контента и медиа.',
      },
      {
        slug: 'automated-ai-subtitling-localization-workflows',
        cover_url: '/src/assets/images/course_smm_storytelling_1796423038777.jpg',
        published_at: new Date(Date.now() - 86400000 * 12).toISOString(),
        title_ro: 'Sisteme automatizate de subtitrare și traducere video bazate pe modele lingvistice mari',
        title_en: 'Automated AI Subtitling and Video Translation Workflows Powered by LLMs',
        title_ru: 'Автоматизированные системы субтитрования и перевода видео на базе больших языковых моделей',
        brief_ro: 'Transcripția automată cu punctuație inteligentă și adaptare stilistică reduce timpul de post-producție cu peste 70%.',
        brief_en: 'Automated transcription with smart punctuation and stylistic adaptation reduces post-production time by over 70%.',
        brief_ru: 'Автоматическая транскрипция с умной пунктуацией и стилистической адаптацией сокращает время постпродакшна более чем на 70%.',
        body_ro: '<p>Generarea automată de subtitrări dinamice adaptate pentru Instagram Reels și TikTok a devenit standardul industriei. Echipele noastre de la 2B Media School folosesc aceste unelte pentru a asigura accesibilitatea și impactul maxim al materialelor.</p>',
        body_en: '<p>Automated generation of dynamic subtitles tailored for Instagram Reels and TikTok has become the industry standard. Our teams at 2B Media School utilize these tools to ensure accessibility and maximum impact.</p>',
        body_ru: '<p>Автоматическая генерация динамических субтитров для Instagram Reels и TikTok стала стандартом индустрии. Наши команды в 2B Media School используют эти инструменты для обеспечения максимального охвата.</p>',
        seo_title_ro: 'Subtitrari automate AI pentru video — 2B Media School',
        seo_title_en: 'Automated AI Subtitling for Video — 2B Media School',
        seo_title_ru: 'Автоматические субтитры ИИ для видео — 2B Media School',
        seo_desc_ro: 'Cum se optimizează fluxurile de subtitrare și localizare video cu AI.',
        seo_desc_en: 'How to optimize subtitling and video localization workflows with AI.',
        seo_desc_ru: 'Как оптимизировать процессы субтитрования и локализации видео с помощью ИИ.',
      },
      {
        slug: 'ai-scriptwriting-dramaturgy-commercial-spots',
        cover_url: '/src/assets/images/course_video_production_1796423037242.jpg',
        published_at: new Date(Date.now() - 86400000 * 13).toISOString(),
        title_ro: 'Scenaristica asistată de inteligență artificială în dramaturgia spoturilor comerciale',
        title_en: 'AI-Assisted Scriptwriting and Dramaturgy in Commercial Advertising Spots',
        title_ru: 'Сценаристика с поддержкой ИИ в драматургии рекламных роликов',
        brief_ro: 'Scenariștii folosesc modele lingvistice pentru generarea rapidă de variante narative și testarea structurii emoționale.',
        brief_en: 'Screenwriters use language models for rapid narrative variation generation and emotional structure testing.',
        brief_ru: 'Сценаристы используют языковые модели для быстрой генерации сюжетных вариантов и проверки эмоциональной структуры.',
        body_ro: '<p>De la structura în trei acte până la rafinarea dialogurilor publicitare, asistenții AI oferă scenariștilor un instrument valoros de brainstorming și structurare a ideilor creative complexe.</p>',
        body_en: '<p>From three-act structure to refining advertising dialogue, AI assistants provide screenwriters with a valuable brainstorming and structuring tool for complex creative concepts.</p>',
        body_ru: '<p>От трёхактной структуры до шлифовки рекламных диалогов, ИИ-ассистенты предоставляют сценаристам ценный инструмент для брейншторминга и структурирования сложных креативных концепций.</p>',
        seo_title_ro: 'Scenaristica AI pentru spoturi comerciale — 2B Media School',
        seo_title_en: 'AI Scriptwriting for Commercial Spots — 2B Media School',
        seo_title_ru: 'Сценаристика ИИ для рекламных роликов — 2B Media School',
        seo_desc_ro: 'Rolul inteligenței artificiale în scenaristică și structura narativă video.',
        seo_desc_en: 'The role of artificial intelligence in scriptwriting and video narrative structure.',
        seo_desc_ru: 'Роль искусственного интеллекта в сценаристике и структуре видеоповествования.',
      },
      {
        slug: 'neural-color-grading-cinematic-looks-ai',
        cover_url: '/src/assets/images/course_motion_design_1796423038746.jpg',
        published_at: new Date(Date.now() - 86400000 * 14).toISOString(),
        title_ro: 'Gradarea de culoare neuronală și emularea filmului clasic prin rețele neuronale',
        title_en: 'Neural Color Grading and Classic Film Emulation via Neural Networks',
        title_ru: 'Нейронная цветокоррекция и эмуляция классической плёнки с помощью нейросетей',
        brief_ro: 'Algoritmii avansați pot transfera paleta cromatică a peliculelor legendare direct pe înregistrări digitale 4K.',
        brief_en: 'Advanced algorithms can transfer legendary film stock color palettes directly onto digital 4K footage.',
        brief_ru: 'Продвинутые алгоритмы могут переносить цветовую палитру легендарных плёнок прямо на цифровой 4K-материал.',
        body_ro: '<p>Colorizarea video a beneficiat enorm de pe urma modelelor de deep learning. Acestea permit egalizarea automată a nuanțelor de piele și aplicarea de look-uri cinematografice complexe cu un control granular extrem de precis.</p>',
        body_en: '<p>Video color grading has benefited immensely from deep learning models. They enable automated skin tone matching and complex cinematic look applications with extreme granular precision.</p>',
        body_ru: '<p>Цветокоррекция видео колоссально выиграла от моделей глубокого обучения. Они позволяют автоматизировать выравнивание оттенков кожи и применять сложные кинематографические луки с высокой точностью.</p>',
        seo_title_ro: 'Colorizare video AI și film emulation — 2B Media School',
        seo_title_en: 'AI Video Color Grading and Film Emulation — 2B Media School',
        seo_title_ru: 'ИИ цветокоррекция видео и эмуляция плёнки — 2B Media School',
        seo_desc_ro: 'Cum se folosesc rețelele neuronale în gradarea de culoare și look-uri cinematografice.',
        seo_desc_en: 'How neural networks are used in color grading and cinematic looks.',
        seo_desc_ru: 'Как нейросети используются в цветокоррекции и создании кинематографических образов.',
      },
      {
        slug: 'future-of-media-schools-ai-era-moldova',
        cover_url: '/src/assets/images/news_showcase_screening_1796423038717.jpg',
        published_at: new Date(Date.now() - 86400000 * 15).toISOString(),
        title_ro: 'Viitorul școlilor media în era inteligenței artificiale: Abordarea 2B Media School',
        title_en: 'The Future of Media Schools in the AI Era: The 2B Media School Approach',
        title_ru: 'Будущее медиашкол в эпоху искусственного интеллекта: Подход 2B Media School',
        brief_ro: 'Combinarea măiestriei practice de studio cu cele mai recente inovații AI pregătește profesioniștii media pentru piața globală.',
        brief_en: 'Combining hands-on studio mastery with the latest AI innovations prepares media professionals for the global market.',
        brief_ru: 'Сочетание практического студийного мастерства с новейшими ИИ-инновациями готовит медиаспециалистов к глобальному рынку.',
        body_ro: '<p>La 2B Media School, credem că tehnologia amplifică creativitàtea umană, fără a o înlocui. Programele noastre combină operarea riguroasă a echipamentelor cinema, sunetul de broadcast și montajul avansat cu fluxurile moderne bazate pe inteligență artificială, oferind absolvenților un avantaj competitiv decisiv pe piața internațională.</p>',
        body_en: '<p>At 2B Media School, we believe technology amplifies human creativity rather than replacing it. Our programs combine rigorous cinema equipment operation, broadcast sound, and advanced editing with modern AI-driven workflows, giving graduates a decisive competitive advantage in the global market.</p>',
        body_ru: '<p>В 2B Media School мы верим, что технологии усиливают человеческое творчество, а не заменяют его. Наши программы сочетают строгую работу с кинотехникой, вещательный звук и продвинутый монтаж с современными ИИ-процессами, давая выпускникам ключевое преимущество.</p>',
        seo_title_ro: 'Viitorul școlilor media în era AI — 2B Media School',
        seo_title_en: 'Future of Media Schools in AI Era — 2B Media School',
        seo_title_ru: 'Будущее медиашкол в эпоху ИИ — 2B Media School',
        seo_desc_ro: 'Cum pregătește 2B Media School profesioniștii media ai viitorului prin tehnologie și practică.',
        seo_desc_en: 'How 2B Media School prepares future media professionals through technology and hands-on practice.',
        seo_desc_ru: 'Как 2B Media School готовит медиапрофессионалов будущего через технологии и практику.',
      }
    ];

    for (const item of aiNewsItems) {
      insertNews.run(
        item.slug,
        item.cover_url,
        item.published_at,
        item.title_ro,
        item.title_en,
        item.title_ru,
        item.brief_ro,
        item.brief_en,
        item.brief_ru,
        item.body_ro,
        item.body_en,
        item.body_ru,
        item.seo_title_ro,
        item.seo_title_en,
        item.seo_title_ru,
        item.seo_desc_ro,
        item.seo_desc_en,
        item.seo_desc_ru,
        now,
        now
      );
    }
  }

  const faqCount = (db.prepare('SELECT COUNT(*) as c FROM faqs').get() as { c: number }).c;
  if (faqCount === 0) {
    const insertFaq = db.prepare(`
      INSERT INTO faqs (
        order_index, active,
        question_ro, question_en, question_ru,
        answer_ro, answer_en, answer_ru,
        created_at, updated_at
      ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const faqSeed: Array<[string, string, string, string, string, string]> = [
      [
        'Am nevoie de experiență anterioară sau echipament propriu pentru a începe?',
        'Do I need prior experience or personal camera gear to start?',
        'Нужен ли предыдущий опыт или собственная техника для старта?',
        'Disponibilitatea echipamentelor și necesitatea experienței anterioare se confirmă la înscriere.',
        'Equipment availability and any experience prerequisites are confirmed on enrollment.',
        'Доступность оборудования и требования к опыту уточняются при записи.',
      ],
      [
        'În ce limbi se desfășoară cursurile și materialele de studiu?',
        'Which languages are classes and course materials delivered in?',
        'На каких языках проходят занятия и учебные материалы?',
        'Limbile de desfășurare se confirmă la înscriere.',
        'Teaching languages are confirmed on enrollment.',
        'Языки обучения уточняются при записи.',
      ],
      [
        'Care este formatul și programul orelor practice?',
        'What is the schedule and format of practical classes?',
        'В каком формате и по какому графику проходят занятия?',
        'Programul și formatul se confirmă la înscriere.',
        'Schedule and format are confirmed on enrollment.',
        'Расписание и формат уточняются при записи.',
      ],
      [
        'Câți studenți sunt într-o grupă?',
        'How many students are in each cohort?',
        'Сколько человек занимается в одной группе?',
        'Mărimea grupelor se confirmă la înscriere.',
        'Cohort size is confirmed on enrollment.',
        'Размер групп уточняется при записи.',
      ],
      [
        'Ce conține portofoliul la finalizarea cursului?',
        'What portfolio deliverables do graduates complete?',
        'Какое портфолио остаётся у выпускников после окончания курса?',
        'Conținutul proiectelor practice se prezintă la începutul programului.',
        'Practical project details are presented at the start of the programme.',
        'Детали практических проектов представляются в начале программы.',
      ],
      [
        'Primesc un certificat la absolvire?',
        'Do students receive a completion certificate?',
        'Выдаётся ли сертификат по окончании обучения?',
        'Detalii privind emiterea documentelor de absolvire se comunică individual în funcție de cerințele programului.',
        'Details regarding graduation documents are confirmed individually based on program requirements.',
        'Детали выдачи документов о завершении уточняются индивидуально в зависимости от требований программы.',
      ],
      [
        'Pot participa persoane sub 18 ani?',
        'Can applicants under 18 enroll?',
        'Могут ли обучаться абитуриенты младше 18 лет?',
        'Participarea minorilor se realizează conform vârstei minime aplicabile programului, confirmată la înscriere, cu acordul reprezentantului legal.',
        'Minors may participate subject to the programme minimum age, confirmed on enrollment, with legal-representative consent.',
        'Участие несовершеннолетних — при достижении минимального возраста программы, подтверждаемого при записи, с согласия законного представителя.',
      ],
      [
        'Cum se desfășoară procesul de înscriere după trimiterea formularului?',
        'What happens after I submit the enrollment form?',
        'Как проходит зачисление после отправки заявки?',
        'Un reprezentant 2B Media School vă contactează după înscriere pentru a confirma direcția aleasă și detaliile programului.',
        'A 2B Media School representative will contact you after enrollment to confirm your chosen track and programme details.',
        'Представитель 2B Media School свяжется с вами после регистрации для подтверждения выбранного направления и деталей программы.',
      ],
      [
        'Se oferă mentorat și după finalizarea cursului?',
        'Is post-graduation mentorship or community support available?',
        'Есть ли поддержка или менторство после выпуска?',
        'Detalii despre activitățile de după curs și comunitate se comunică la înscriere.',
        'Details regarding post-course activities and community support are shared upon enrollment.',
        'Детали послекурсовой поддержки и сообщества уточняются при зачислении.',
      ],
      [
        'Cum sunt protejate datele mele personale la înscriere?',
        'How is my personal data protected when applying?',
        'Как защищены мои персональные данные при подаче заявки?',
        'Datele sunt prelucrate conform Politicii de confidențialitate publicate pe site și pot fi șterse la cerere.',
        'Data is processed under the Privacy Policy published on this site and can be deleted upon request.',
        'Данные обрабатываются согласно Политике конфиденциальности на этом сайте и могут быть удалены по запросу.',
      ],
    ];

    faqSeed.forEach((item, idx) => {
      insertFaq.run(idx + 1, item[0], item[1], item[2], item[3], item[4], item[5], now, now);
    });
  }

  db.prepare("UPDATE leads SET course_slug = 'video-production-directing' WHERE course_slug = ''").run();

  // One-time neutralisation of previously seeded unverified content in existing DBs.
  neutralizeExistingContent(now);

  // One-time label fixes for existing DBs (first-name field, phone placeholder).
  applyContentV2(now);

  // Default social links (YT, TT, TG, IG) editable via Admin
  const insertSettingIfMissing = db.prepare(
    'INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)'
  );
  const defaultSocials: Array<[string, string]> = [
    ['social_yt', 'https://www.youtube.com/@2bmediaschool'],
    ['social_tiktok', 'https://www.tiktok.com/@2bmediaschool'],
    ['social_tg', 'https://t.me/twobmediagroup'],
    ['social_ig', 'https://www.instagram.com/2bmediaschool'],
  ];
  for (const [k, v] of defaultSocials) {
    insertSettingIfMissing.run(k, v, now);
  }

  // Initial public texts/legal/SEO are seeded into the DB once (first run or when
  // rows are absent). From then on they live only in app_settings and are edited
  // via Admin -> Content/SEO tabs. No text defaults exist in frontend code.
  insertSettingIfMissing.run('site_brand_subline', 'Create The Next', now);
  // Optional enrollment-form fields stay hidden until enabled in Admin -> Content.
  insertSettingIfMissing.run('form_show_message', 'false', now);
  insertSettingIfMissing.run('form_show_contact_time', 'false', now);
  insertSettingIfMissing.run('form_show_marketing', 'false', now);
  for (const lang of ['ro', 'en', 'ru'] as const) {
    insertSettingIfMissing.run(`site_texts_${lang}`, JSON.stringify(NEUTRAL_DICTIONARY[lang]), now);
    insertSettingIfMissing.run(`legal_docs_${lang}`, JSON.stringify(NEUTRAL_LEGAL[lang]), now);
  }
  for (const [k, v] of Object.entries(NEUTRAL_SEO)) {
    insertSettingIfMissing.run(k, v, now);
  }
}

const NEUTRAL_FLAG_KEY = 'content_neutralized_v1';

const SEEDED_NEWS_SLUGS = [
  'openai-gpt-5-announcement-multimodal-reasoning',
  'sora-video-generation-commercial-workflows',
  'elevenlabs-multilingual-voice-cloning-broadcasting',
  'runway-gen-3-alpha-cinematic-video-generation',
  'adobe-firefly-video-generative-fill-premiere',
  'meta-movie-gen-media-foundation-models',
  'suno-udio-ai-music-production-broadcast-standards',
  'davinci-resolve-neural-engine-ai-tools-update',
  'ai-driven-retention-analytics-short-form-video',
  'virtual-production-led-volumes-unreal-engine-ai',
  'generative-ai-ethics-copyright-creative-industry',
  'automated-ai-subtitling-localization-workflows',
  'ai-scriptwriting-dramaturgy-commercial-spots',
  'neural-color-grading-cinematic-looks-ai',
  'future-of-media-schools-ai-era-moldova',
];

// Fill only keys missing from an existing DB JSON tree (admin values always win).
function fillMissingKeys(target: Record<string, unknown>, defaults: Record<string, unknown>): void {
  for (const [key, def] of Object.entries(defaults)) {
    if (target[key] === undefined) {
      target[key] = def;
    } else if (
      def !== null && typeof def === 'object' && !Array.isArray(def) &&
      target[key] !== null && typeof target[key] === 'object' && !Array.isArray(target[key])
    ) {
      fillMissingKeys(target[key] as Record<string, unknown>, def as Record<string, unknown>);
    }
  }
}

function neutralizeExistingContent(now: string): void {
  try {
    const flag = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(NEUTRAL_FLAG_KEY) as { value: string } | undefined;
    if (flag) return;

    // Atomic: either every neutralisation lands together with the flag, or none does.
    db.exec('BEGIN IMMEDIATE');

    const genericFull = ['<p>Detalii despre programă se publică înainte de lansare.</p>', '<p>Programme details will be published before launch.</p>', '<p>Детали программы будут опубликованы перед запуском.</p>'];
    const genericProgram = ['<p>Detalii despre structura programului vor fi publicate înainte de lansare.</p>', '<p>Programme structure details will be published before launch.</p>', '<p>Детали структуры программы будут опубликованы перед запуском.</p>'];
    const genericAudience = ['Detalii despre publicul-țintă se publică înainte de lansare.', 'Audience details will be published before launch.', 'Подробности об аудитории будут опубликованы перед запуском.'];
    const genericFormat = ['Formatul se confirmă la înscriere', 'Format confirmed on enrollment', 'Формат уточняется при записи'];
    const genericDuration = ['Durata se confirmă la înscriere', 'Duration confirmed on enrollment', 'Длительность уточняется при записи'];

    // seedDurationRo/seedTeacher are the exact values the old seed wrote: rows that
    // an admin has since edited no longer match and are left untouched.
    const courseBriefs: Record<string, { brief: string[]; seoDesc: string[]; seedDurationRo: string; seedTeacher: string }> = {
      'video-production-directing': {
        brief: ['Producție video și regie comercială: de la idee la montaj.', 'Video production and commercial directing: from idea to edit.', 'Видеопроизводство и коммерческая режиссура: от идеи до монтажа.'],
        seoDesc: ['Producție video și regie comercială — 2B Media School.', 'Video production and commercial directing — 2B Media School.', 'Видеопроизводство и коммерческая режиссура — 2B Media School.'],
        seedDurationRo: '8 săptămâni (48 ore practice)',
        seedTeacher: 'Moraru Alexandru',
      },
      'smm-digital-storytelling': {
        brief: ['SMM și storytelling digital: conținut pentru rețelele sociale.', 'SMM and digital storytelling: content for social media.', 'SMM и цифровой сторителлинг: контент для соцсетей.'],
        seoDesc: ['SMM, Reels și storytelling digital — 2B Media School.', 'SMM, Reels and digital storytelling — 2B Media School.', 'SMM, Reels и цифровой сторителлинг — 2B Media School.'],
        seedDurationRo: '6 săptămâni (32 ore aplicate)',
        seedTeacher: 'Dumitraș Maria',
      },
      'podcasting-sound-design': {
        brief: ['Podcasting și inginerie de sunet pentru emisiuni audio.', 'Podcasting and sound design for audio shows.', 'Подкастинг и саунд-дизайн для аудиопрограмм.'],
        seoDesc: ['Podcasting și inginerie de sunet — 2B Media School.', 'Podcasting and sound design — 2B Media School.', 'Подкастинг и саунд-дизайн — 2B Media School.'],
        seedDurationRo: '6 săptămâni (30 ore în studio)',
        seedTeacher: 'Toma Vladislav',
      },
      'motion-design-editing': {
        brief: ['Motion design și post-producție video.', 'Motion design and video post-production.', 'Моушн-дизайн и видеопостпродакшн.'],
        seoDesc: ['Motion design și post-producție — 2B Media School.', 'Motion design and post-production — 2B Media School.', 'Моушн-дизайн и постпродакшн — 2B Media School.'],
        seedDurationRo: '10 săptămâni (56 ore practică și mentorat)',
        seedTeacher: 'Ciobanu Elena',
      },
    };

    const updateCourse = db.prepare(
      `UPDATE courses SET
         brief_ro = ?, brief_en = ?, brief_ru = ?,
         full_ro = ?, full_en = ?, full_ru = ?,
         program_ro = ?, program_en = ?, program_ru = ?,
         audience_ro = ?, audience_en = ?, audience_ru = ?,
         format_ro = ?, format_en = ?, format_ru = ?,
         duration_ro = ?, duration_en = ?, duration_ru = ?,
         seo_desc_ro = ?, seo_desc_en = ?, seo_desc_ru = ?,
         teacher_name = '', teacher_role_ro = '', teacher_role_en = '', teacher_role_ru = '', teacher_photo_url = '',
         updated_at = ?
       WHERE slug = ? AND duration_ro = ? AND teacher_name = ?`
    );
    for (const [slug, data] of Object.entries(courseBriefs)) {
      updateCourse.run(
        ...data.brief, ...genericFull, ...genericProgram, ...genericAudience,
        ...genericFormat, ...genericDuration, ...data.seoDesc, now, slug, data.seedDurationRo, data.seedTeacher
      );
    }

    const newsPlaceholders = SEEDED_NEWS_SLUGS.map(() => '?').join(', ');
    db.prepare(`UPDATE news SET status = 'draft', updated_at = ? WHERE slug IN (${newsPlaceholders})`).run(now, ...SEEDED_NEWS_SLUGS);

    const faqAnswers: Array<[string, string, string, string, string]> = [
      ['Am nevoie de experiență anterioară sau echipament propriu pentru a începe?', 'Disponibilitatea echipamentelor și necesitatea experienței anterioare se confirmă la înscriere.', 'Equipment availability and any experience prerequisites are confirmed on enrollment.', 'Доступность оборудования и требования к опыту уточняются при записи.', 'Nu este necesară experiență prealabilă pentru grupele de bază. Studioul 2B Media School pune la dispoziție camere, lumini, microfoane și stații de montaj pe durata orelor practice.'],
      ['În ce limbi se desfășoară cursurile și materialele de studiu?', 'Limbile de desfășurare se confirmă la înscriere.', 'Teaching languages are confirmed on enrollment.', 'Языки обучения уточняются при записи.', 'Grupele sunt organizate în limbile română și rusă, iar materialele de suport și ghidurile tehnice sunt disponibile și în engleză.'],
      ['Care este formatul și programul orelor practice?', 'Programul și formatul se confirmă la înscriere.', 'Schedule and format are confirmed on enrollment.', 'Расписание и формат уточняются при записи.', 'Cursurile au loc de două ori pe săptămână, seara (18:30–21:00) sau în weekend, combinând ateliere în studioul din Chișinău cu sesiuni online de feedback.'],
      ['Câți studenți sunt într-o grupă?', 'Mărimea grupelor se confirmă la înscriere.', 'Cohort size is confirmed on enrollment.', 'Размер групп уточняется при записи.', 'Lucrăm în grupe restrânse, astfel încât fiecare student să lucreze direct cu echipamentele și să primească feedback individual de la mentor.'],
      ['Ce conține portofoliul la finalizarea cursului?', 'Conținutul proiectelor practice se prezintă la începutul programului.', 'Practical project details are presented at the start of the programme.', 'Детали практических проектов представляются в начале программы.', 'Fiecare program se încheie cu 1–2 proiecte reale realizate de la brief până la livrare finală.'],
      ['Pot participa persoane sub 18 ani?', 'Participarea minorilor se realizează conform vârstei minime aplicabile programului, confirmată la înscriere, cu acordul reprezentantului legal.', 'Minors may participate subject to the programme minimum age, confirmed on enrollment, with legal-representative consent.', 'Участие несовершеннолетних — при достижении минимального возраста программы, подтверждаемого при записи, с согласия законного представителя.', 'Participanții cu vârsta între 15 și 17 ani se pot înscrie cu acordul scris al părintelui sau tutorelui legal, conform Politicii privind minorii.'],
      ['Cum se desfășoară procesul de înscriere după trimiterea formularului?', 'Un reprezentant 2B Media School vă contactează după înscriere pentru a confirma direcția aleasă și detaliile programului.', 'A 2B Media School representative will contact you after enrollment to confirm your chosen track and programme details.', 'Представитель 2B Media School свяжется с вами после регистрации для подтверждения выбранного направления и деталей программы.', 'Un reprezentant 2B Media School vă contactează în cel mai scurt timp după înscriere pentru a confirma direcția aleasă și programul.'],
      ['Cum sunt protejate datele mele personale la înscriere?', 'Datele sunt prelucrate conform Politicii de confidențialitate publicate pe site și pot fi șterse la cerere.', 'Data is processed under the Privacy Policy published on this site and can be deleted upon request.', 'Данные обрабатываются согласно Политике конфиденциальности на этом сайте и могут быть удалены по запросу.', 'Datele sunt prelucrate exclusiv de Rubinden Group SRL în conformitate cu GDPR și legislația Republicii Moldova, cu stocare securizată și posibilitate de ștergere la cerere.'],
    ];
    // Guarded by the exact seeded RO answer: admin-edited answers stay untouched.
    const updateFaq = db.prepare('UPDATE faqs SET answer_ro = ?, answer_en = ?, answer_ru = ?, updated_at = ? WHERE question_ro = ? AND answer_ro = ?');
    for (const [q, ro, en, ru, seedAnswerRo] of faqAnswers) {
      updateFaq.run(ro, en, ru, now, q, seedAnswerRo);
    }

    // Clear only the exact placeholder contacts seeded by older builds.
    db.prepare("UPDATE app_settings SET value = '', updated_at = ? WHERE key = 'site_contact_phone' AND value = '+373 60 000 202'").run(now);
    db.prepare("UPDATE app_settings SET value = '', updated_at = ? WHERE key = 'site_contact_email' AND value = 'admissions@2bmediaschool.md'").run(now);
    // Legacy single-string hero/cta keys are superseded by site_texts_* JSON.
    const legacyKeys = [
      'hero_title_ro', 'hero_title_en', 'hero_title_ru',
      'hero_subtitle_ro', 'hero_subtitle_en', 'hero_subtitle_ru',
      'cta_primary_ro', 'cta_primary_en', 'cta_primary_ru',
      'cta_secondary_ro', 'cta_secondary_en', 'cta_secondary_ru',
    ];
    db.prepare(`DELETE FROM app_settings WHERE key IN (${legacyKeys.map(() => '?').join(', ')})`).run(...legacyKeys);

    // Scrub/repair DB-held dictionaries and legal docs.
    const textMarkers = ['Alex M.', 'Maria D.', 'Vlad T.', '60 000 202', 'have completed practical training', 'прошли программы практической подготовки', 'Elena Moraru', '18:30–21:00', 'Chișinău', 'Chisinau', 'Кишинёв', 'Кишинев'];
    const legalMarkers = ['București 68', 'Bucuresti', 'privacy@2bmediaschool', '15–17', '15 și 17', '(GA4)', 'sub îndrumarea mentorului', 'under mentor supervision', 'под руководством ментора', 'Chișinău', 'Chisinau', 'Кишинёв', 'Кишинев'];
    const upsertSetting = db.prepare(
      'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
    );
    for (const lang of ['ro', 'en', 'ru'] as const) {
      const textKey = `site_texts_${lang}`;
      const textRow = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(textKey) as { value: string } | undefined;
      if (textRow) {
        if (textMarkers.some((m) => textRow.value.includes(m))) {
          upsertSetting.run(textKey, JSON.stringify(NEUTRAL_DICTIONARY[lang]), now);
        } else {
          try {
            const parsed = JSON.parse(textRow.value) as Record<string, unknown>;
            const before = JSON.stringify(parsed);
            fillMissingKeys(parsed, NEUTRAL_DICTIONARY[lang] as unknown as Record<string, unknown>);
            const after = JSON.stringify(parsed);
            if (after !== before) upsertSetting.run(textKey, after, now);
          } catch { /* keep row as-is */ }
        }
      }
      const legalKey = `legal_docs_${lang}`;
      const legalRow = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(legalKey) as { value: string } | undefined;
      if (legalRow && legalMarkers.some((m) => legalRow.value.includes(m))) {
        upsertSetting.run(legalKey, JSON.stringify(NEUTRAL_LEGAL[lang]), now);
      } else if (legalRow) {
        // Fill only missing documents/keys; existing admin content always wins.
        try {
          const parsed = JSON.parse(legalRow.value) as Record<string, unknown>;
          const before = JSON.stringify(parsed);
          for (const [docSlug, neutralDoc] of Object.entries(NEUTRAL_LEGAL[lang])) {
            if (parsed[docSlug] === undefined) {
              parsed[docSlug] = neutralDoc;
            } else if (parsed[docSlug] !== null && typeof parsed[docSlug] === 'object' && !Array.isArray(parsed[docSlug])) {
              fillMissingKeys(parsed[docSlug] as Record<string, unknown>, neutralDoc as unknown as Record<string, unknown>);
            }
          }
          const after = JSON.stringify(parsed);
          if (after !== before) upsertSetting.run(legalKey, after, now);
        } catch { /* keep row as-is */ }
      }
    }

    // Drop stale SEO overrides containing unverified claims; neutral values are
    // re-seeded right after this migration via INSERT OR IGNORE.
    const seoRows = db.prepare("SELECT key, value FROM app_settings WHERE key LIKE 'seo_home_%' OR key LIKE 'seo_og_%'").all() as Array<{ key: string; value: string }>;
    const seoMarkers = ['mentori din industrie', 'industry mentors', 'наставниками-практиками', '(Rubinden Group SRL)'];
    for (const row of seoRows) {
      if (seoMarkers.some((m) => row.value.includes(m))) {
        db.prepare('DELETE FROM app_settings WHERE key = ?').run(row.key);
      }
    }

    db.prepare('INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)').run(NEUTRAL_FLAG_KEY, '1', now);
    db.exec('COMMIT');
  } catch {
    try { db.exec('ROLLBACK'); } catch { /* no active transaction */ }
    // Neutralisation is best-effort at startup; never block server boot.
  }
}

const CONTENT_V2_FLAG = 'content_updated_v2';

// Exact-match label fixes in already-seeded site_texts_* rows: first-name-only
// field and a phone placeholder that no longer duplicates the dial code shown
// by the country selector. Admin-customised values are preserved.
function applyContentV2(now: string): void {
  try {
    const flag = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(CONTENT_V2_FLAG) as { value: string } | undefined;
    if (flag) return;

    const replacements: Array<{ lang: 'ro' | 'en' | 'ru'; path: string; from: string; to: string }> = [
      { lang: 'ro', path: 'enrollment.nameLabel', from: 'Nume și prenume', to: 'Prenume' },
      { lang: 'ro', path: 'enrollment.namePlaceholder', from: 'Nume și prenume', to: 'Prenume' },
      { lang: 'ro', path: 'enrollment.errors.name', from: 'Introduceți numele complet (minim 2 caractere).', to: 'Introduceți prenumele (minim 2 caractere).' },
      { lang: 'ro', path: 'enrollment.phonePlaceholder', from: '+373 __ ___ ___', to: '69 123 456' },
      { lang: 'en', path: 'enrollment.nameLabel', from: 'Full name', to: 'First name' },
      { lang: 'en', path: 'enrollment.namePlaceholder', from: 'Full name', to: 'First name' },
      { lang: 'en', path: 'enrollment.errors.name', from: 'Please enter your full name (at least 2 characters).', to: 'Please enter your first name (at least 2 characters).' },
      { lang: 'en', path: 'enrollment.phonePlaceholder', from: '+373 __ ___ ___', to: '69 123 456' },
      { lang: 'ru', path: 'enrollment.nameLabel', from: 'Имя и фамилия', to: 'Имя' },
      { lang: 'ru', path: 'enrollment.namePlaceholder', from: 'Имя и фамилия', to: 'Имя' },
      { lang: 'ru', path: 'enrollment.errors.name', from: 'Укажите имя и фамилию (минимум 2 символа).', to: 'Укажите имя (минимум 2 символа).' },
      { lang: 'ru', path: 'enrollment.phonePlaceholder', from: '+373 __ ___ ___', to: '69 123 456' },
    ];

    db.exec('BEGIN IMMEDIATE');
    const upsertSetting = db.prepare(
      'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
    );
    for (const lang of ['ro', 'en', 'ru'] as const) {
      const key = `site_texts_${lang}`;
      const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as { value: string } | undefined;
      if (!row) continue;
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(row.value) as Record<string, unknown>;
      } catch {
        continue;
      }
      let changed = false;
      for (const r of replacements.filter((x) => x.lang === lang)) {
        const parts = r.path.split('.');
        let target: Record<string, unknown> | undefined = parsed;
        for (const part of parts.slice(0, -1)) {
          const next: unknown = target?.[part];
          target = next !== null && typeof next === 'object' && !Array.isArray(next) ? (next as Record<string, unknown>) : undefined;
        }
        const leaf = parts[parts.length - 1];
        if (target && target[leaf] === r.from) {
          target[leaf] = r.to;
          changed = true;
        }
      }
      if (changed) upsertSetting.run(key, JSON.stringify(parsed), now);
    }
    db.prepare('INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)').run(CONTENT_V2_FLAG, '1', now);
    db.exec('COMMIT');
  } catch {
    try { db.exec('ROLLBACK'); } catch { /* no active transaction */ }
    // Best-effort at startup; never block server boot.
  }
}
