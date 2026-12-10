PROJECT HANDOFF - 2B MEDIA SCHOOL (RUBINDEN GROUP SRL)
Status snapshot for engineering and AI agent continuity.
Last updated: 2026-12-10
Primary agent architecture file: AGENTS.md

CURRENT PROJECT STATUS
Build status: npm run lint (tsc --noEmit) and npm run build (vite build) pass cleanly with zero errors.
E2E status: Playwright end-to-end suite passed across /, /ro, /en, /ru, /ro/courses/:slug, /ro/news/:slug, /ro/legal/:slug, 404, enrollment lead submission, and /admin (login + all 10 tabs + drag-and-drop sorting + site text/contact editing + GDPR delete) at 375x812, 768x1024, and 1440x900 with 0 console errors, 0 failed network requests, 0 broken images, and 0 horizontal overflows.

RECENT UPDATES (2026-12-10)
OpenCode Auto-Resume Runner and OmniRoute Combo Repair:
  Diagnosed recurring opencode crashes from ~/.local/share/opencode/log/opencode.log: "Invalid omniroute/chat-completions stream event" (delta.content not string|null), "OpenAI Chat tool call delta is missing id or name", HTTP 413 TPM rejections (Groq on-demand limit 8000 TPM vs 10k-50k token requests), HTTP 402 credits exhausted (kiro, bazaarlink, baseten, ollamacloud, gemini prepay), and groq/allam-2-7b with 4096 context poisoning computed_context_length so compaction failed too.
  Repaired the opencode-smart combo via OmniRoute admin API: trimmed 64 models (strategy auto) to 11 probe-verified entries (strategy reset-aware) ordered agy/antigravity Gemini Lite, KiloCode Claude Sonnet/Opus/Haiku, NVIDIA Nemotron, Agnes 2.5/3.0, gemini-2.5-flash, then Groq gpt-oss-120b/qwen3.8-27b at the tail. computed_context_length is now 131072. Pre-repair backup saved outside Git at %TEMP%/opencode/combo-backup-2026-12-10.json.
  Global ~/.config/opencode/opencode.json: model omniroute/opencode-smart, provider limits context/input 131072 output 32768, title/summary/compaction agents on native opencode/muse-ember-1.1-free, compaction keep 30000 tokens. Backup: opencode.json.bak-2026-12-10.
  Created scripts/opencode-runner.mjs (+ scripts/run-opencode.ps1 wrapper): wraps `opencode run --standalone --agent build`, retries the same session across the fallback chain omniroute/opencode-smart -> opencode/muse-ember-1.1-free -> opencode/deepseek-v4.1-flash-free -> opencode/nemotron-3.5-super-vl-free -> opencode/big-pickle with exponential backoff, drops to a fresh session after repeated context-too-large failures, kills hung process trees after a per-attempt timeout (default 240s), refuses to nest inside a live session (OPENCODE_RUNNER_CHILD guard), and persists .opencode-runner/state.json (git-ignored). Resume with --continue. --verify-cmd runs a check after success and sends failures back into the session for auto-fix rounds (verified end-to-end 2026-12-10: fresh run, same-session resume, and verify+auto-fix all pass).
  Critical runner finding: the child MUST be spawned with stdin ignored (stdio ['ignore','pipe','pipe']). With an inherited pipe stdin, `opencode run --standalone` from inside an opencode session hangs forever with zero output (standalone server handshake waits for EOF). Direct exe spawn (no cmd wrapper) plus ignored stdin works in seconds.
  Excluded smm_tmp/ and .opencode-runner/ from tsconfig so `npm run lint` no longer type-checks scratch SMM driver scripts.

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
Dev Tunnel Public Access:
  Vite dev server accepts public preview through a Cloudflare quick tunnel (verified live at a trycloudflare.com URL serving the dev app). vite.config.ts server.allowedHosts defaults to true because quick-tunnel hostnames are ephemeral (the previously hardcoded hostname would break on the next tunnel restart); set VITE_ALLOWED_HOSTS=host1,host2 in .env to restrict. Dev-server only: production serves dist/ via Express and ignores this block.
OpenCode Model Routing Fix (final state: fully through OmniRoute):
  Root cause of "Invalid omniroute/chat-completions stream event" session deaths was the old opencode-smart combo (strategy auto, 55 models): some upstream providers intermittently stream choices[0].delta.content as an array of parts instead of a string, and OpenCode V2 rejects the chunk (SchemaError at delta.content). OpenCode config has no native cross-provider fallback chain, so the chain lives in OmniRoute. The single opencode-smart combo was rebuilt in place (REST PUT /api/combos, backup of the 55-model version saved outside the repo) with strategy reset-aware and resilience profile aggressive, ordered free-first over 10 probe-verified models: openrouter/kilocode meta/muse-ember-1.1:free, groq gpt-oss-120b/qwen3.8-27b/gpt-oss-20b, agy and antigravity gemini-3.1-flash-lite, bazaarlink auto:free, nvidia nemotron-3.5-super-vl-120b-a12b, kiro qwen3-coder-next last (credits exhausted 2026-12-09, skipped until refill). Verified empirically: reset-aware falls through on 402 quota exhaustion, priority does not. Excluded after probing: baseten/ollama-cloud (402), cloudflare qwen (429 in-stream), paid kilocode muse (402), deepseek direct (404). Temporary test combos were deleted; omni-vision combo untouched.
  OpenCode side: project opencode.jsonc and the user global config (model plus hidden title/summary/compaction agents, previously stuck on quota-exhausted opencode/big-pickle) all point to omniroute/opencode-smart; all six .opencode/agents/*.md files pin no model and inherit the session model, so combo fallback covers the whole team including subagents and compaction. Plugin @omniroute/opencode-plugin-v2 updated globally to 0.1.2 and its OpenCode npm cache cleared for refetch on next server start. project-orchestrator instructions forbid ending a turn on commentary/plan/subagent-launch while criteria are unmet and treat stream/quota/compaction failures as resume points (re-check git state, continue from last verified step).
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
Environment variables (.env.example): 32 keys documented; only PORT=3000 is required to run in Cloud Run / AI Studio (all integration, analytics, SMTP, Telegram, Turnstile, and token overrides are optional).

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

SMM ACCOUNTS (added 2026-12-09, status: in progress)
- Official project email / Google account for all social profiles: 2bmediagroupteam@gmail.com
  (fixed in .env as SMM_WORK_EMAIL). Google login is used for: YouTube channel, TikTok sign-in,
  Instagram sign-in/verification; Gmail is read from the same browser to fetch verification codes.
- YouTube channel created: handle @2bmediaschool, channel ID UCQcPF6sMY8e-8yLRZafjx6A
  (value in .env as YT_CHANNEL_ID). Channel description published and verified on the public page.
- TikTok: account creation in progress (target handle @2bmediaschool), then developer app +
  Content Posting API, audit application (private-only until audit passes).
- Instagram: account created and verified (username 2bmediaschool, name "2B Media School",
  password in .env as IG_ACCOUNT_PASSWORD, Meta account = 2bmediagroupteam@gmail.com).
  Remaining: switch to Professional, Meta developer app (Business) + long-lived IG token.
- Telegram: DONE by user on 2026-12-10. Channel @twobmediagroup ("2B Media Group",
  chat id -1005693174716, stored in .env as TELEGRAM_CHANNEL_ID). Bot @twobmediagroup_bot
  ("2B Media Group Bot", bot id 9150532024) added to the channel; its token lives in .env
  as TELEGRAM_BOT_TOKEN (verified via getMe/getChat). SMM_PLAN phase 1 is unblocked:
  notifications.ts already has the Telegram foundation; wire TELEGRAM_CHANNEL_ID for
  news auto-posting and lead alerts to the channel.
- Google Cloud / YouTube Data API v3 OAuth setup is intentionally deferred by the user
  (channel exists; API access will be added in a later phase).
- Strategy pivot (2026-12-10, user decision): API-key automation (Meta/TikTok/YouTube
  developer accounts) is DEFERRED. Instead: (a) SMM agent prepares all post content and
  account settings (bios/descriptions) in the site's style, saved to smm_tmp/content/;
  (b) publishing and setting changes are done through the logged-in browser sessions
  (CDP Chromium profile smm-browser-profile) until the API route is revisited later.
  Telegram channel posting is already possible via Bot API (no browser needed).
- Full plan and per-network requirements: SMM_PLAN.txt (plain text).
- All network secrets (tokens, client keys) live ONLY in .env (git-ignored); never in chat or Git.
- Automation tooling: smm_tmp/flow.mjs runner + flow-*.mjs scripts driving a CDP Chromium
  (port 9333, dedicated profile in %TEMP%/opencode/smm-browser-profile). smm_tmp/ is scratch space
  and must stay out of Git (gitignore if not covered).
