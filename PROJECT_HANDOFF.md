PROJECT HANDOFF - 2B MEDIA SCHOOL (RUBINDEN GROUP SRL)
Status snapshot for engineering and AI agent continuity.
Last updated: 2026-12-18
Primary agent architecture file: AGENTS.md

STATE SNAPSHOT (2026-12-18, stray ">" fix + safe cleanup - on branch agent/fix-stray-gt-cleanup from main@c5d79c4):
Bug: a lone ">" rendered at the top of every page incl. /admin because serveIndexWithSeo in server.ts matched the built stylesheet link without the closing > (/[^>]*href="([^"]+)"/), so the inlined-CSS replacement left the trailing ">" of the <link> tag right after </style> in <head>; browsers move that stray text into <body> start. Verified on prod raw HTML: "</style>>" on / and /admin. Fix (server.ts:2460): regex now /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*\/?>/ consuming the whole tag; other html.replace regexes in that function already included >. Regex logic verified locally (old match drops >, new match consumes it, no "</style>>" after replace).
Cleanup done (safe/regenerable only): deleted local dist/ build output (gitignored) and tracked-but-unreferenced metadata.json (AI Studio artifact, zero references). NOT touched: smm_tmp/ (mostly git-tracked despite .gitignore; unique SMM drafts + flow-yt*.mjs iterations - needs owner call), smm_content/ (owner drafts), data/school.db-shm/-wal (live WAL), public/avatars/mentor-*.svg (documented defaults), src/assets/images course_*.jpg (used by server/seed.ts). No *.log/*.tmp/*.bak junk outside node_modules.
Tooling installed per-user on owner request 2026-12-18: portable Node v22.24.0 (%LOCALAPPDATA%\Programs\node-v22.24.0) and MinGit 2.56.1.2 (%LOCALAPPDATA%\Programs\mingit-2.56.1.2\cmd), both added to the User PATH (no admin, no system install). Fresh terminals pick them up; existing shells may need a PATH prepend or restart. Verification 2026-12-18 on this branch: npm run lint PASS, npm run build PASS (AdminDashboard 566kB chunk warning only, pre-existing); local production server (temp APP_STORAGE_DIR DB copy in %TEMP%\2b-fixgt-test, port 3100, stopped after test) served / /admin /en with 200, no "</style>>" anywhere, CSS still inlined (0 stylesheet links). Note: npm start script uses POSIX env syntax and fails on Windows cmd - run node node_modules/tsx/dist/cli.mjs server.ts with $env:NODE_ENV etc. set in PowerShell instead. dist/ removed again after verification (rebuild with npm run build).
Prod still runs main@58f386e and still shows the > until this fix is merged to main and deployed with owner authorization. Brand book work remains unmerged on agent/brandbook-designer-pdf (523a5a2, synced with origin); superseded local branches agent/brandbook-design-system, agent/brandbook-pdf-fix, agent/orchestration-default still exist locally.
STATE SNAPSHOT (2026-12-16, end of session — resume here):
Git: single branch main only (local and origin), HEAD 58f386e "Merge branch 'agent/perf-critical-path'" plus this docs snapshot commit on top, working tree clean, synced with origin/main. All agent/* branches are deleted after merging (owner pattern). Note: opencode.jsonc permission denies literal "git push origin main"; merges to main are pushed with owner authorization via "git push origin HEAD:refs/heads/main". Get fresh explicit authorization before pushing/merging to main again. SESSION CONTINUITY RULE lives in AGENTS.md (owner request 2026-12-16): every task ends with this snapshot updated, committed and pushed.
Production: https://2bmediaschool.com (Oracle VPS 158.178.152.124, user ubuntu, key path in DEPLOY.md) runs main@58f386e via docker compose service app (healthy) + Caddy. VPS repo ~/2bmedia_dev is on main@58f386e. DB backups in ~/backups-maint/: school-pre-6ff4a87.db, school-pre-form-leadgen.db, school-pre-main-polish.db, school-pre-phone-fix.db, school-pre-a8c56c1.db, school-pre-a80e125.db, school-pre-telegram-fix.db, school-pre-telegram-chat.db, school-pre-telegram-general.db, school-pre-bacb509.db, school-pre-4e8c7e9.db, school-pre-58f386e.db (VACUUM INTO via container node, integrity ok each time; latest pre-58f386e backup leads=10, users=1).
Site/content state: DB-only texts (no frontend defaults), unverified content neutralised (no fake contacts/teachers, generic course details, seeded news drafted, online school). Enrollment form: first name only, strict phone — display shows subscriber number without trunk 0 (dial code in selector), saved value is E.164 end-to-end (src/lib/phone.ts client resolvers on libphonenumber-js/min, loaded dynamically on blur/submit; server re-validates with full metadata and stores format('E.164')); strict email; optional fields admin-configurable OFF by default. Submit spinner only (shimmer removed); success uses src/components/SuccessCheck.tsx (MIT-adapted goodui.dev pattern: ring draw 0.5s, fill spring, check draw, pop+burst once, single smooth halo loop 2.8s opacity 0 at both ends, reduced-motion safe). Course detail: H1 above image on mobile, placeholder meta hidden, body top padding fixed. FAQ answer indent aligned.
SEO state (2026-12-16 audit+fixes, commit 61aecec/4e8c7e9): server.ts serveIndexWithSeo injects title/description/robots/canonical/hreflang/OG/Twitter into raw index.html per route from DB (seo_* settings, site_texts/legal_docs, course/news rows) and returns real HTTP statuses — 200 known routes, 404 unknown/missing course/news/legal slugs (still serves SPA shell so the client 404 page renders); X-Robots-Tag noindex on /admin. Legal pages have unique descriptions (first paragraph, word-boundary truncated 160) on server and client. Missing entities carry no canonical/hreflang/og:url and no JSON-LD. og:image falls back to /og-image.png. Sitemap includes homes/news-lists/all active courses/all published news/legal x3 langs; robots.txt disallows /admin and /api/. Prod has 0 published news articles (news section empty, sitemap has no articles until owner publishes). Images recompressed in place (hero 944->147kB 1376w, courses ~770->~90kB 1100w, news 1200w; originals backed up locally only, not in repo). Preloads: hero on homes, entity image on course/news detail, injected server-side with exact <img> URLs (static index.html preload gets Vite-hashed to a different URL — do not re-add it there).
Performance state (Lighthouse CLI local; PSI API still 429 quota on 2026-12-16, re-run psi_one.mjs after reset for prod field-style numbers): baseline prod home mobile Perf 75 / LCP 9.3s / A11y 93 -> after SEO+perf fixes localhost home mobile Perf 87-96 across runs / LCP 2.4-3.9s / CLS 0.068-0.074 / A11y 100 / BP 100 / SEO 100; course mobile Perf 73-93 -> 91-93 / LCP 3.2-3.5s / CLS 0.021. Owner PSI run on prod (pre-critical-path-fix) flagged render-blocking CSS 51.3KiB/300ms, LCP 3.1s, CLS 0.173 — fixed in 58f386e: server inlines the built stylesheet into served HTML (0 stylesheet links verified in raw prod HTML, CSS cached in-process keyed by hashed href), Onest subsets (latin/latin-ext/cyrillic) preloaded server-side, motion/react removed from the initial bundle (Hero/Enrollment CSS entrances, SuccessCheck lazy with static fallback; main bundle 620->361kB, SuccessCheck+motion lazy chunk 123kB, phone selector 31kB + resolvers 121kB on demand), hero text blocks reserve min-heights against data-population CLS, detail skeleton min-h 130vh. Detail pages intentionally NOT lazy (Suspense skeleton caused CLS, reverted). Sourcemaps enabled in vite.config. Remaining known costs: unused JS/CSS insights, SPA data-population CLS on detail pages, AdminDashboard chunk 566kB (>500kB warning, admin-only lazy chunk).
Telegram state (2026-12-16): prod container env TELEGRAM_* are ALL EMPTY — the DB app_settings is the source of truth on prod (5 telegram_* rows): telegram_bot_token (taken from local .env with owner permission, sha256 fp 8481122de8a3, len 46, never print it), telegram_enabled=true, telegram_chat_id=-1004313630284 (Rubinden Group supergroup; forum=true, plain send without thread_id lands in General — explicit thread_id=1 is rejected "message thread not found"; bot is a member there, can post), telegram_channel_id=-1005693174716 (@twobmediagroup public channel, bot is administrator) + telegram_channel_enabled=true for news posts. Lead alerts verified live (test sent to group and deleted). WARNING: lead alerts contain name/phone/email PII — destination is the internal supergroup per explicit owner instruction; do not move alerts to the public channel. Local .env has TELEGRAM_BOT_TOKEN + TELEGRAM_CHANNEL_ID/ENABLED set, TELEGRAM_CHAT_ID empty; local scripts/notify_tg_group.mjs hardcodes the supergroup id.
Local tooling: OmniRoute on http://localhost:20128. Temp verification assets in %TEMP%/opencode (diag_capture.mjs, seo_head_audit.mjs, psi_summary*.mjs, backup_db2.cjs, tg_*.mjs/cjs, success_capture*.mjs, imgtool/ with sharp; reports in %TEMP%/2b-psi, screenshots in %TEMP%/2b-ux-v9, DB copy in %TEMP%/2b-audit-db with 1 published test news). Lighthouse CLI via npx with CHROME_PATH=%LOCALAPPDATA%\ms-playwright\chromium-1259\chrome-win64\chrome.exe. Servers for tests must run with APP_STORAGE_DIR pointing at a temp DB copy (repo data/school.db untouched); stop them after use.
Open/optional next steps (owner to drive): fill real contacts, teacher cards, detailed course programmes and publish real news via Admin (prod currently: 0 published news, generic course texts, placeholder meta hidden in UI); re-run PageSpeed Insights API on prod URLs after quota reset to confirm lab scores in the field tool; AdminDashboard chunk split (tiptap lazy) only if admin load matters; smm_content/ drafts still mention placeholder mentor names (outside the website, not served).
Verification at snapshot: npm run lint + npm run build pass; ux_review PASS (40 screenshots, 0 blocking, v10); rendered head audit PASS on localhost and prod (unique titles/descs per lang, canonical/hreflang reciprocal, JSON-LD present on real pages and absent on 404s, single H1, alts complete); status matrix on prod: known routes 200, unknown/bad course/bad legal 404, /admin 200 + X-Robots-Tag noindex; raw prod HTML verified: 0 stylesheet links + 1 inline style tag, 3 font preloads, hero image preload; phone blur shows no trunk 0 and payload/DB store E.164 (diag_capture); success animation frames verified after lazy swap; garbage lead POST rejected 400 (earlier deploy check); production health ok after 58f386e deploy, real leads preserved (10 at last backup).

CURRENT PROJECT STATUS
Build status: npm run lint (tsc --noEmit) and npm run build (vite build) pass cleanly with zero errors.
E2E status: Playwright end-to-end suite passed across /, /ro, /en, /ru, /ro/courses/:slug, /ro/news/:slug, /ro/legal/:slug, 404, enrollment lead submission, and /admin (login + all 10 tabs + drag-and-drop sorting + site text/contact editing + GDPR delete) at 375x812, 768x1024, and 1440x900 with 0 console errors, 0 failed network requests, 0 broken images, and 0 horizontal overflows.

RECENT UPDATES (2026-12-15)
- Production content neutralisation + DB-only texts: frontend code no longer contains any public text/contact/legal/SEO defaults (src/lib/i18n.ts and src/lib/legalDocs.ts are structure-only skeletons; App.tsx/index.html/server.ts fallbacks removed). All public texts are served exclusively from app_settings (site_texts_{ro,en,ru}, legal_docs_{ro,en,ru}, seo_*, site_contact_*) and edited via Admin tabs. server/neutralContent.ts and server/neutralLegal.ts hold the initial neutral content seeded once with INSERT OR IGNORE on first run. Unverified seeded content (fake phone/email, teacher names/photos, course durations/formats/programmes, 15 seeded AI news articles, specific FAQ schedule, street address, Chisinau mentions — the school is online) was neutralised in seed and by a one-time flag-guarded migration (content_neutralized_v1) in server/seed.ts that also drafts seeded news and fills missing dictionary keys. Page blocks are preserved; empty contacts/socials are hidden in the UI.
- Enrollment form simplification: submit button gained a spinner + aria-busy + double-submit guard, first validation error receives focus, generic server errors state that entered data was preserved, lead time-trap lowered 1800ms to 900ms, success state uses an animated drawn check (motion/react, reduced-motion aware), fake studio-preview player and placeholder student avatars removed from the form section. Optional fields (message, preferred contact time, marketing checkbox) are admin-configurable via app_settings form_show_message/form_show_contact_time/form_show_marketing (Admin -> Content -> Enrollment toggles, all OFF by default for a short lead-gen form; required name/course/phone/email/consent always enforced client+server). Email validation hardened identically on client and server (single @, dot rules, valid domain labels, TLD >= 2 letters, length limits); phone uses InternationalPhoneField + libphonenumber E.164 normalization with server re-validation, input sanitisation (letters/stray + stripped live), on-blur validation with national-format display and country sync, and pattern rejection of implausible numbers (all-same-digit, <3 distinct digits, or fully sequential national numbers) enforced identically in resolvePhoneDetails (client) and the leads endpoint (server). Name field asks for first name only (RO Prenume / EN First name / RU Имя; DB texts, one-time exact-match migration content_updated_v2); phone placeholder carries no dial code (country selector shows it). Success state has a particle burst and no repeat-request button.
- Final Performance & Quality Polish: LCP and image loading optimized (fetchpriority="high" on Hero image, loading="lazy" and decoding="async" on all lists/cards); strict usage of the variable font Onest verified across public pages; motion/react integrated for smooth scroll-reveal animations.
- Production Deployment (Oracle VPS): Successfully deployed latest changes to 2bmediaschool.md via SSH (IP 158.178.152.124) using private key `C:\Users\i_mav\ssh-key-2026-12-15.key`, pulling from origin/main, building, and restarting Docker Compose (`docker-compose.prod.yml`).
- Telegram Notification Policy: Updated rules so notifications are sent strictly manually and only upon explicit user confirmation.

RECENT UPDATES (2026-12-10)
STATE SNAPSHOT (paused 2026-12-10, resume here):
  Browse extension paired and working: extension 0.3.1 lives in Chromium (NOT Google Chrome) at C:\Users\i_mav\AppData\Local\Chromium\Application\chrome.exe, paired as browser id "chromium-this-computer", relay http://127.0.0.1:19988, MCP server "browse" in global opencode config. Chromium was restarted with --remote-debugging-port=9223 (direct CDP; old smm_tmp scripts expect port 9333 and will fail until Chromium is relaunched with that flag).
  Login states verified via browse in the SMM Chromium profile: YouTube @2bmediaschool LOGGED IN as owner (YouTube Studio link in account menu), TikTok @2bmediaschool LOGGED IN (Edit profile visible), Instagram 2bmediaschool LOGGED IN (verified 2026-12-10 by user authorization; owner UI "Редактировать профиль"/"Параметры" present, sessionid/csrftoken/ds_user_id cookies valid). All three social sessions are now ready for browser publishing.
  Temp helper scripts (outside repo, OS temp dir): %TEMP%/opencode/cdp.mjs (dump/fill/eval over CDP 9223), cdp-dump.mjs (quick page dump), ig-login.mjs (IG login attempt loop reading .env secrets without printing them), tg-check.mjs (Bot API getMe/getChat/getUpdates).
  SMM content/bios for IG/TikTok/YouTube NOT yet drafted (next step after login issue resolved).
Telegram SMM Phase 1 (channel auto-posting and lead alerts):
  Verified bot @twobmediagroup_bot (id 9150532024) and channel @twobmediagroup (-1005693174716) via Bot API (getMe/getChat, no webhook; getUpdates returns 0).
  Enabled channel auto-posting: TELEGRAM_CHANNEL_ENABLED=true written to .env (env-based; Admin -> Telegram tab can override via app_settings telegram_channel_enabled / telegram_channel_id).
  Live-tested sendTelegramNewsPost from server/notifications.ts: latest published article posted to the channel successfully (result sent=true).
  Auto-posting is wired in server.ts on news creation (POST /api/admin/news) and publish update (PUT /api/admin/news/:id), plus the manual POST /api/admin/news/:id/telegram endpoint used by AdminNewsTab.
  OPEN: lead alerts disabled because TELEGRAM_CHAT_ID is empty in .env and app_settings has no telegram_* rows. PII (name/phone/email) must not be posted to the public channel, so the alert chat is the owner's private chat. To finish: send /start to @twobmediagroup_bot, read the chat id from getUpdates, then put it in .env TELEGRAM_CHAT_ID or Admin -> Telegram (telegram_chat_id + telegram_enabled).
  SMM strategy note (from SMM_PLAN.txt, user decision 2026-12-10): API-key publishing for Instagram/TikTok/YouTube is deferred; content and bios are prepared by the agent and published through logged-in browser sessions via browse (Chrome extension pairing still pending on user side); Telegram channel posts remain Bot-API automated.
Browser control (browse 0.4.0) is installed globally; pairing the Chrome Web Store extension is the only remaining manual step before browser SMM publishing.

RECENT UPDATES (2026-12-09)
Admin UX and Responsive Layouts:
  Renamed CRM tab from Лиды Mini-CRM to Заявки across navigation, summaries, empty states, drawer, and Telegram settings.
  Fixed Flexbox overflow in AdminDashboard.tsx (min-w-0 w-full overflow-x-hidden) and responsive filter grids across tabs so scrollWidth equals innerWidth at 375px, 768px, and 1440px.
  Implemented dual responsive views across all list sections (Заявки, Новости, Курсы, FAQ, Пользователи, Журнал аудита): semantic HTML tables on desktop/tablet (md+) and adaptive card blocks on mobile (< md).
Multilingual Admin Display (RU Primary):
  Added MultilangTitleCell.tsx rendering RU title primarily alongside compact RO and EN lines in Courses, News, and FAQ lists.
  Defaulted language selectors and editor tabs across Courses, News, FAQ, SEO, Content, and CRM course lookups to Russian first.
Drag-and-Drop Reordering:
  Added order_index to news table (server/db.ts) and transactional PUT /api/admin/{courses,news,faqs}/reorder endpoints in server.ts.
  Created useDragReorder.ts hook providing HTML5 row/card drag-and-drop sorting plus accessible Up/Down step controls in AdminCoursesTab, AdminNewsTab, and AdminFaqTab, syncing order immediately to public endpoints.
Full Website Text, Contacts, and Legal Editor:
  Expanded GET/PUT /api/public/content and /api/admin/settings/content to store sanitized site_texts_{ro,en,ru}, legal_docs_{ro,en,ru}, site_contact_phone, site_contact_email, and site_brand_subline.
  Created src/lib/siteContentContext.tsx and wired all public sections and pages (App.tsx, BrandMark, Header, Hero, AboutSection, CoursesSection, TeachersSection, NewsSection, EnrollmentSection, FaqSection, Footer, SubPages, MobileCtaBar, CookieConsentBanner) to dynamic overrides.
  Rebuilt AdminContentTab.tsx into 8 structured sections covering every visible string, phone/email/subline, and all 6 legal documents across RU, RO, and EN with live refresh on return to site.
Cloud Run and AI Studio Publish Compatibility:
  Fixed production container startup crash in server/bootstrap-env.ts when SESSION_SECRET or ADMIN_SETUP_TOKEN env vars are unset in Cloud Run (now falls back to a cryptographically generated secret persisted in SQLite app_settings).
  Moved tsx into runtime dependencies in package.json, lazy-loaded Vite only in development in server.ts, added JSON 404 fallback for unknown /api routes, and updated Dockerfile runtime CMD to ./node_modules/.bin/tsx with dynamic PORT healthcheck.
Public UX, SEO Breadcrumbs, Phone Input, and First-Run Admin Setup:
  Updated switchLang and page route transitions in App.tsx to strip section hashes, unlock mobile drawer overflow first in Header.tsx, and immediately scroll to top (behavior: instant) without smooth-scrolling upward.
  Placed id="form" with scroll-mt-2 directly on the enrollment form card container inside EnrollmentSection.tsx and removed premature focus interruption in handleSelectCourseForForm so desktop and mobile CTAs land cleanly at 84px right below the 64px header.
  Extracted reusable EnrollmentForm and added EnrollmentModal so CTA buttons across internal pages and CourseDetailPage open the exact enrollment form in a modal without leaving the page.
  Added visible Breadcrumbs navigation to CourseDetailPage, NewsDetailPage, and LegalPage matching the Schema.org BreadcrumbList JSON-LD levels.
  Restricted MobileCtaBar to the home page only and revealed it strictly when scrolled below the #hero section.
  Replaced hardcoded 6-country list with InternationalPhoneField.tsx built on react-international-phone (218 countries, searchable selector, Unicode emoji flags) + libphonenumber-js E.164 normalization.
  Disabled pinch/double-tap and mobile input auto-zoom across public site and admin in index.html and src/index.css.
  Simplified first-run /admin setup (/api/admin/auth/setup + AdminAuth.tsx): tokenless atomic first-admin creation when users count is zero (enforces ADMIN_SETUP_TOKEN only if explicitly set >= 32 chars).

EARLIER MILESTONES (2026-12-08)
Admin auth CSRF fix in server.ts and safe JSON helpers in src/lib/adminApi.ts.
Direct Romanian landing at / without redirect to /ro; full SEO meta/OG/Twitter/robots/sitemap/JSON-LD + AdminSeoTab.
Repository cleanup of unused assets, reports, and packages; modularization of AdminCmsTabs into separate files.

CLEAN STATE SNAPSHOT FOR HANDOFF
Active files audited: 52 source and config files verified active with zero unreferenced components and zero unused npm dependencies.
Seeded database state (data/school.db): 0 users (ready for first-run admin setup), 4 active courses, 15 news articles, 10 FAQs, 0 test leads.
Environment variables (.env.example): 31 keys documented; only PORT=3000 is required to run in Cloud Run / AI Studio (all integration, analytics, SMTP, Telegram, Turnstile, and token overrides are optional).

PENDING INFRASTRUCTURE ITEMS (REQUIRE EXTERNAL CREDENTIALS)
Production VPS deployment: Oracle Cloud VPS / Docker Compose + Caddy stack is ready in docker-compose.prod.yml and scripts/deploy-oracle.mjs; requires target domain DNS A record, SSH access, and .env secrets.
Optional integrations: Turnstile CAPTCHA keys, SMTP server credentials, GA4 / Google Ads / Meta Pixel IDs. Telegram channel auto-posting is enabled in .env; only the lead-alert private chat ID (TELEGRAM_CHAT_ID) is still missing.

CORE USER FLOWS AND NAVIGATION ORDER
Public home sections (synced across Header, Footer, and IntersectionObserver in App.tsx):
1. Hero (top)
2. #about (AboutSection)
3. #courses (CoursesSection)
4. #teachers (TeachersSection)
5. #news (NewsSection)
6. #form (EnrollmentSection)
7. #faq (FaqSection)
8. #contacts (Footer)

Admin tabs (/admin, Role-gated UI, Russian primary):
1. crm - Заявки (AdminCrmTab - all authenticated roles; GDPR delete restricted to admin)
2. news - Новости (AdminNewsTab - admin, editor; desktop table / mobile cards + DnD)
3. courses - Курсы (AdminCoursesTab - admin, editor; desktop table / mobile cards + DnD)
4. faq - FAQ (AdminFaqTab - admin, editor; desktop table / mobile cards + DnD)
5. seo - SEO настройки (AdminSeoTab - admin, editor)
6. socials - Соцсети (AdminSocialsTab - write access admin only)
7. telegram - Telegram (AdminTelegramTab - write access admin only)
8. users - Пользователи (AdminUsersTab - admin only; desktop table / mobile cards)
9. content - Тексты сайта (AdminContentTab - admin, editor; full UI/contacts/legal editor)
10. audit - Журнал аудита (AdminAuditTab - read-only log; desktop table / mobile cards)

VERIFICATION COMMANDS
npm run lint
npm run build
node scripts/ux_review.mjs
bash scripts/seed.sh

TELEGRAM PROJECT STATUS UPDATES
Chat: "Rubinden Group 👾" supergroup, ID -1004313630284
Bot: @twobmediagroup_bot (id 9150532024), token in .env TELEGRAM_BOT_TOKEN
Tool: node scripts/notify_tg_group.mjs "эмодзи + текст"
Rule: после завершения каждой задачи отправить краткий апдейт. Простой язык, без хэшей и путей.
Emojis: ✅ готово, 🔄 делаем, ⚠️ блок, 🚀 публикация, 🔧 фикс, ✨ фича, 📋 сводка
