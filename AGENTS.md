AGENTS - 2B MEDIA SCHOOL
AI coding agent onboarding and architecture specification for 2B Media School (Rubinden Group SRL).
Last updated: 2026-12-09

PROJECT SUMMARY
Multilingual online media production school web application (operator Rubinden Group SRL, Moldova; public languages: ro default at /, en at /en, ru at /ru; /ro also resolves). All public texts, contacts, legal docs and SEO are served exclusively from the database (Admin panel); frontend code contains no text defaults. Includes public landing sections, course/news/legal detail pages, GDPR-compliant lead capture form, applications CRM (Заявки), CMS, SEO manager, full website text/contacts/legal editor, and Telegram/SMTP notifications.

TECH STACK AND RUNTIME
Runtime: Node.js >= 22.x (uses built-in node:sqlite DatabaseSync in WAL mode with foreign_keys = ON).
Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4 (@tailwindcss/vite), lucide-react, motion/react, libphonenumber-js, react-international-phone, @tiptap/react, dompurify, @fontsource-variable/onest.
Backend: Single Express entry point (server.ts, default port 3000). Uses vite.middlewares in dev and serves dist/ in production.
Database file: data/school.db (or APP_STORAGE_DIR/data/school.db).
Uploads directory: public/uploads/ (or APP_STORAGE_DIR/public/uploads/), served at /uploads/*.
Rule: Preserve this stack. Do not migrate to Prisma, Postgres, or CSS-in-JS unless explicitly instructed.

COMMANDS
npm run dev: Start dev server (tsx server.ts, port 3000).
npm run lint: Run TypeScript typecheck (tsc --noEmit).
npm run build: Build production frontend bundle to dist/ (vite build).
npm start: Run production server (NODE_ENV=production tsx server.ts).
npm run clean: Delete dist/ and server.js.
bash scripts/seed.sh: Initialize schema and run idempotent seed.
node scripts/ux_review.mjs: Run Playwright layout and behavior audit (writes temp output to OS tmp dir unless UX_REVIEW_DIR is set).
node scripts/opencode-runner.mjs: Auto-resume runner wrapping `opencode run`. Retries the same session with the next model in the fallback chain (omniroute/opencode-smart -> opencode/muse-ember-1.1-free -> opencode/deepseek-v4.1-flash-free -> opencode/nemotron-3.5-super-vl-free -> opencode/big-pickle), restarts a fresh session on repeated context-too-large errors, kills hung process trees on a 240s per-attempt timeout, and persists state to .opencode-runner/state.json so `--continue` resumes where a crashed process stopped. With --verify-cmd it runs the check after success and sends failures back into the session for auto-fix rounds. PowerShell wrapper: scripts/run-opencode.ps1.
node scripts/deploy-oracle.mjs: Deploy Docker + Caddy stack on Oracle Cloud VPS.
Requirement: Always run npm run lint and npm run build before finishing changes.

DIRECTORY AND FILE MAP
server.ts: Express server, public and admin APIs, /uploads, /robots.txt, /sitemap.xml, Vite/dist SPA fallback.
server/bootstrap-env.ts: dotenv loader, CSPRNG runtime/persisted fallback for SESSION_SECRET when unset in Cloud Run/container, and preview mode isolation checks.
server/db.ts: SQLite schema creation, idempotent ALTER migrations (including news.order_index), purgeExpiredLeads() retention job (24 months).
server/seed.ts: Idempotent initial seed for 4 courses, 3 news articles, 10 FAQs, sample leads, social links.
server/security.ts: scrypt password hashing, HMAC-SHA256 bearer tokens, rate limiter, plain-text and Tiptap HTML sanitizers.
server/notifications.ts: Telegram Bot API notifications, Telegram channel auto-posting, Nodemailer SMTP password reset.

src/App.tsx: Client router (/ for RO, /ro, /en, /ru, courses, news, legal, /admin, 404), loads public datasets into SiteContentProvider, manages dynamic meta/OG/Twitter/robots/canonical/hreflang/JSON-LD.
src/index.css: Tailwind v4 dark-first theme tokens (#0A0A0A canvas, #E43232 brand red), glass-card, hero animations, Tiptap prose rules.
src/types.ts: Shared TypeScript interfaces (Course, NewsArticle, FaqItem, Lead, LeadComment, LeadHistoryEntry, AdminUser, SocialLinkItem, SeoSettings, SiteContacts, SiteContentPayload, LegalDocSlug).
src/lib/i18n.ts: Default RO/EN/RU UiDictionary, getHomePath(), pickLocalized().
src/lib/legalDocs.ts: Default 6 multilingual legal/GDPR documents.
src/lib/siteContentContext.tsx: SiteContentProvider, buildEffectiveDictionary(), buildEffectiveLegalDoc(), useUiDictionary(), useSiteContacts(), useEffectiveLegalDoc() merging DB text/contact/legal overrides onto defaults.
src/lib/tracking.ts: Consent Mode v2, UTM/gclid/fbclid attribution, GA4/Google Ads/Meta Pixel gated helpers.
src/lib/adminApi.ts: Shared parseJsonSafe() and adminFetchJson() helpers for safe error handling across admin tabs.

src/components/BrandMark.tsx: BrandSquareSvg (locked 1066x1066 1:1 SVG), BrandLogo (supports dynamic title/subline), SocialIcon, DEFAULT_SOCIAL_LINKS.
src/components/Header.tsx: Sticky navigation, active section indicator, social links, language dropdown, mobile focus-trapped drawer.
src/components/Hero.tsx: 4 white Lucide icons -> BrandSquareSvg entrance -> 3D pointer tilt; #hero anchor; uses dynamic siteContentContext texts.
src/components/AboutSection.tsx: Methodology and school metrics (#about).
src/components/CoursesSection.tsx: Course cards and InstructorAvatar (#courses, strictly no prices).
src/components/TeachersSection.tsx: Instructors grid synced with active courses (#teachers).
src/components/NewsSection.tsx: Published studio news cards (#news).
src/components/InternationalPhoneField.tsx: Worldwide searchable country selector (200+ countries from react-international-phone, Unicode flag emoji, auto-detection) + libphonenumber-js E.164 normalization.
src/components/EnrollmentSection.tsx: Exported EnrollmentForm, EnrollmentModal (for internal pages), and EnrollmentSection (#form directly on the form card container) with GDPR checkboxes and optional Turnstile.
src/components/FaqSection.tsx: Accordion FAQ (#faq).
src/components/Footer.tsx: Contacts (phone/email/subline from siteContentContext), social links, legal links, cookie settings trigger (#contacts), adaptive bottom spacing matching MobileCtaBar visibility.
src/components/SubPages.tsx: CourseDetailPage, NewsDetailPage, LegalPage with visible SEO Breadcrumbs matching Schema.org BreadcrumbList and modal signup trigger on CourseDetailPage.
src/components/MobileCtaBar.tsx: Fixed mobile bottom CTA rendered strictly on home page and revealed only after scrolling past #hero.
src/components/CookieConsentBanner.tsx: Cookie consent dialog posting to /api/public/consent.

src/components/admin/AdminDashboard.tsx: Lazy-loaded /admin shell (localStorage token, session check, 10 navigation tabs starting with Заявки, overflow-x-hidden flex layout).
src/components/admin/AdminAuth.tsx: First-run admin setup, email/password login, SMTP password reset.
src/components/admin/MultilangTitleCell.tsx: Compact 3-language list cell (RU primary badge + RO/EN below).
src/components/admin/useDragReorder.ts: Reusable HTML5 drag-and-drop and Up/Down reorder hook synced to PUT /api/admin/*/reorder.
src/components/admin/AdminCrmTab.tsx: Заявки CRM (desktop table + mobile adaptive cards, RU course names, filters, detail drawer, threaded comments, history, GDPR hard delete, formula-safe CSV export).
src/components/admin/AdminNewsTab.tsx: News CRUD with Tiptap editor, cover upload, per-language SEO fields, RU primary editor tab, desktop table + mobile adaptive cards, 3-language titles, drag-and-drop reordering.
src/components/admin/AdminCoursesTab.tsx: Courses CRUD (no prices), instructor fields, photo upload, duplicate, per-language SEO fields, RU primary editor tab, desktop table + mobile adaptive cards, 3-language titles, drag-and-drop reordering.
src/components/admin/AdminFaqTab.tsx: Multilingual FAQ CRUD (RU first), desktop table + mobile adaptive cards, 3-language titles, drag-and-drop reordering.
src/components/admin/AdminSeoTab.tsx: Global SEO configuration (RU primary language selector).
src/components/admin/AdminSocialsTab.tsx: Header and footer social URLs (yt, tiktok, tg, ig).
src/components/admin/AdminTelegramTab.tsx: Telegram application alerts, test message sender, and news channel auto-posting settings.
src/components/admin/AdminUsersTab.tsx: Admin user management and role assignment (desktop table + mobile adaptive cards, admin role only).
src/components/admin/AdminContentTab.tsx: Full structured editor across RU (default), RO, EN for all UI texts, contacts (phone, email, brand subline), and all 6 legal documents.
src/components/admin/AdminAuditTab.tsx: Read-only security and action audit log viewer (desktop table + mobile adaptive cards).
src/components/admin/TiptapEditor.tsx: Sanitized WYSIWYG Tiptap wrapper with inline link editing.

public/avatars/mentor-1.svg .. mentor-4.svg: Default instructor avatars.
public/favicon.svg: Square brand favicon.
public/og-image.png: Default 1200x630 OpenGraph preview card.
Caddyfile, Dockerfile, docker-compose.yml, docker-compose.prod.yml, docker-compose.preview.yml: Deployment manifests.

DATABASE TABLES (server/db.ts)
users: id, email, name, role (admin|editor|manager), password_hash, totp_secret, totp_enabled, created_at.
password_resets: id, user_id, token_hash, expires_at, used, created_at.
leads: id, name, phone, email, course_slug, language, status, assigned_to, source_form_id, consent_privacy_*, subscribe_marketing_*, double_optin_confirmed, utm_*, gclid, fbclid, referrer, landing_page, ip, user_agent, session_id, message, preferred_contact_time, created_at, updated_at.
lead_comments, lead_history: foreign keys with ON DELETE CASCADE referencing leads.id.
courses: slug, order_index, active, image_url, localized name/brief/full/program/audience/format/duration/seo_title/seo_desc, teacher_name, teacher_role_{ro,en,ru}, teacher_photo_url.
news: slug, order_index, status, cover_url, published_at, localized title/brief/body/seo_title/seo_desc.
faqs: order_index, active, localized question/answer.
cookie_consents, audit_logs, uploaded_media.
app_settings: key-value settings for social_*, telegram_*, hero_*, cta_*, seo_*, site_contact_phone, site_contact_email, site_brand_subline, site_texts_{ro,en,ru}, legal_docs_{ro,en,ru}.

API ENDPOINTS (server.ts)
Public GET: /api/health, /api/public/courses, /api/public/courses/:slug, /api/public/news, /api/public/news/:slug, /api/public/faqs, /api/public/socials, /api/public/content, /api/public/seo, /robots.txt, /sitemap.xml.
Public POST: /api/public/leads, /api/public/consent.
Admin Auth: GET /api/admin/auth/status, POST /api/admin/auth/setup, POST /api/admin/auth/login, POST /api/admin/auth/reset-request, POST /api/admin/auth/reset-confirm, GET /api/admin/me.
Admin CRM (Заявки): GET /api/admin/leads, GET /api/admin/leads/export.csv, GET|PATCH /api/admin/leads/:id, POST /api/admin/leads/:id/comments, DELETE /api/admin/leads/:id/gdpr.
Admin CMS: GET|POST /api/admin/courses, PUT /api/admin/courses/reorder, PUT|DELETE /api/admin/courses/:id, POST /api/admin/courses/:id/duplicate, GET|POST /api/admin/news, PUT /api/admin/news/reorder, PUT|DELETE /api/admin/news/:id, POST /api/admin/news/:id/telegram, GET|POST /api/admin/faqs, PUT /api/admin/faqs/reorder, PUT|DELETE /api/admin/faqs/:id.
Admin Settings and Media: GET|PUT /api/admin/settings/seo, GET|PUT /api/admin/settings/content, GET|PUT /api/admin/settings/socials, GET|PUT /api/admin/settings/telegram, POST /api/admin/settings/telegram/test, GET /api/admin/media, POST /api/admin/media/upload, GET /api/admin/audit, GET|POST /api/admin/users, DELETE /api/admin/users/:id.

NON-NEGOTIABLE INVARIANTS
1. Root URL / renders Romanian home directly without redirecting to /ro; /ro remains supported for backwards compatibility. Public routing uses History API SPA navigation with dynamic per-route SEO meta/OG/canonical/hreflang/JSON-LD and immediate top scroll (behavior: instant) on language switch or subpage transitions.
2. Admin panel primary working language is Russian (ru first in language selectors/defaults and primary title row in lists).
3. Admin tabular sections render semantic tables on desktop/tablet (md+) and adaptive card blocks on mobile (< md) with zero horizontal overflow at 375px, 768px, and 1440px.
4. BrandSquareSvg in src/components/BrandMark.tsx keeps viewBox="0 0 1066 1066", preserveAspectRatio="xMidYMid meet", aspectRatio 1/1.
5. Hero intro plays 4 strictly white (text-white) Lucide icons before revealing BrandSquareSvg with 3D pointer tilt.
6. No course pricing, tariffs, or checkout flows anywhere on public site or admin CMS.
7. Lead required fields enforced on client and server: name, course_slug, phone, email, consent_privacy. On internal subpages, enrollment opens EnrollmentModal instead of leaving the page; on home page, #form lands directly at the form card (scroll-mt-2) and MobileCtaBar appears strictly below #hero.
8. Never use window.alert(), window.confirm(), window.prompt(), or window.open(); use inline UI status and inline confirmations.
9. Course/news images in src/assets/images/* copy to dist/src/assets via vite.config.ts plugin during vite build; uploaded admin media lives under /uploads/*.
10. Security gates: if SESSION_SECRET env var is omitted or < 32 chars, server generates and persists a CSPRNG secret in app_settings; /api/admin/auth/setup requires X-Admin-Setup-Token only when ADMIN_SETUP_TOKEN (>= 32 chars) is explicitly configured in environment, and otherwise allows atomic first-admin creation once when users table is empty (locked immediately after first user); PUBLIC_PREVIEW_MODE=true disables /admin and all mutating APIs except POST /api/public/leads; Consent Mode v2 gates tracking scripts until explicit cookie opt-in.
11. Documentation convention: keep AGENTS.md, PROJECT_HANDOFF.md, README.md, DEPLOY.md, and LICENSES.md in plain text without markdown formatting so AI coding agents can parse them cleanly.

ENVIRONMENT VARIABLES
See .env.example for full list:
PORT, NODE_ENV, APP_URL, VITE_BASE_URL, DOMAIN, DISABLE_HMR
SESSION_SECRET, ADMIN_SETUP_TOKEN, ADMIN_EMAIL, ADMIN_PASSCODE, TRUST_PROXY, TRUST_PROXY_HOPS
PUBLIC_PREVIEW_MODE, VITE_PUBLIC_PREVIEW_MODE, APP_STORAGE_DIR, PREVIEW_ACCESS_USER, PREVIEW_ACCESS_PASSWORD
TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_CHANNEL_ENABLED, TELEGRAM_CHANNEL_ID
SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM
VITE_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, VITE_GA4_MEASUREMENT_ID, VITE_GOOGLE_ADS_ID, VITE_META_PIXEL_ID

OPENCODE AGENT TEAM
Primary agent: project-orchestrator. User talks only to it; it owns discovery, delegation, integration, verification, Git and the final report.
Subagents: project-analyst (read-only analysis), implementation-agent (implementation), qa-agent (behavior and tests, no production code changes), review-agent (read-only diff review), seo-smm-agent (SEO/content/SMM, no publishing).
Agent definitions live in .opencode/agents/. Skills live in .opencode/skills/. Commands live in .opencode/commands/ (/task, /check, /seo-audit).
Project OpenCode config: opencode.jsonc. Provider credentials and management tokens live only in the user global OpenCode config outside this repository; never commit them.
Default model routing: omniroute/opencode-smart everywhere (project opencode.jsonc, user global config, and hidden title/summary/compaction agents). Project agents in .opencode/agents/ deliberately set no model and inherit the session/project model, so quota fallback inside the combo applies to the whole team at once. Validated on OpenCode v2.5.0 with OmniRoute 3.8.55. The router combos omniroute/auto/* are not used because they can break streaming mid-response in OpenCode V2; re-test them before switching. Hidden title/summary/compaction agents use a native OpenCode model outside this repository so maintenance requests never depend on OmniRoute streaming. The global OmniRoute plugin must set combosSource=models so the opencode-smart combo stays visible; the /api/combos catalog alone can be incomplete.

OmniRoute combo opencode-smart (the only agent combo): strategy reset-aware, resilience profile aggressive (faster circuit breakers/cooldowns). Ordered models, free first: openrouter meta/muse-ember-1.1:free, kilocode meta/muse-ember-1.1:free, groq openai/gpt-oss-120b, groq qwen/qwen3.8-27b, groq openai/gpt-oss-20b, agy gemini-3.1-flash-lite, antigravity gemini-3.1-flash-lite, bazaarlink auto:free, nvidia nemotron-3.5-super-vl-120b-a12b, kiro qwen3-coder-next (last; credits were exhausted on 2026-12-09 and reset-aware skips it until refill). Removed poison entries: groq/allam-2-7b (4096 context dragged computed_context_length down to 4096 while OpenCode believed 128k, breaking compaction), groq safeguard (TPM 2000) and other small-Groq entries that reject large prompts with HTTP 413, and all kiro/bazaarlink/baseten/ollamacloud entries that return HTTP 402 credits exhausted. Empirically verified: reset-aware falls through to the next model on 402 billing exhaustion, while priority does NOT fall through on 402 (returns the error immediately) — do not switch this combo back to priority or auto. Every entry was probe-verified with repeated stream:true requests (plain text AND tool_calls) to always emit choices[0].delta.content as a string. Excluded as not working on 2026-12-09: baseten and ollama-cloud (402 billing), cloudflare-ai qwen coder (429 inside stream), paid kilocode muse-ember (402), deepseek direct (404 model not found). Live chain now: agy/gemini-3.1-flash-lite, antigravity/gemini-3.1-flash-lite, kc/anthropic/claude-sonnet-5, kc/anthropic/claude-opus-5, kc/anthropic/claude-haiku-4.5, nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b, agnes/agnes-2.5-flash, agnes/agnes-3.0-flash, gemini/gemini-2.5-flash, groq/openai/gpt-oss-120b, groq/qwen/qwen3.8-27b. computed_context_length is now 131072. Global opencode.json limits for omniroute/opencode-smart set to context/input 131072, output 32768; compaction keep tokens lowered to 30000.

Root cause of the original failures: the previous opencode-smart combo (strategy auto, 55 models over every active connection) intermittently emitted delta.content as an array of content parts from some upstream provider; OpenCode V2 rejected the chunk ("Invalid omniroute/chat-completions stream event", SchemaError at choices[0].delta.content, logged in ~/.local/share/opencode/log/opencode.log) and the session died mid-task, looking like the agent stopping by itself. Never add a provider/model to the combo without repeated stream probes (text + tool_calls) proving delta.content is always a string. OmniRoute 3.8.55 is the latest version; @omniroute/opencode-plugin-v2 latest is 0.1.2 (globally installed; its OpenCode npm cache was cleared on 2026-12-09 so the next server start refetches 0.1.2). The global OmniRoute plugin must keep combosSource=models so the combo stays visible in /v1/models; the /api/combos catalog alone can be incomplete. The separate omni-vision combo is untouched and unused by project agents.

Hidden title/summary/compaction agents in the user global config point to omniroute/opencode-smart like everything else. They must not point to opencode/big-pickle (hit FreeUsageLimitError on 2026-12-09, retryAfter ~5.6h, which broke background compaction and stalled sessions) and must not be pinned to a single free model whose quota can die mid-session — the combo fallback is the continuity mechanism.

Auto-resume runner (scripts/opencode-runner.mjs): if an opencode run dies mid-task (provider 402/413/429, invalid stream event, tool-call delta errors, hung process after server restart), the runner retries the same session on the next fallback model with exponential backoff, drops to a fresh session after repeated context-too-large failures, and records every attempt in .opencode-runner/state.json (git-ignored). Resume anytime with `node scripts/opencode-runner.mjs --continue` or scripts/run-opencode.ps1 -Continue. With --verify-cmd it runs the check after success and sends failures back into the session for auto-fix rounds. Browse (Chrome control via extension) is installed globally (browse 0.4.0, MCP server "browse" in global config); it works once the user installs the Chrome Web Store extension and pairs it.

Anti-stop rule: project-orchestrator must not end a turn with commentary, a plan, or "agent launched" while task criteria are unmet; a provider stream error, quota limit or compaction failure is a resume point (re-check git status/diff, continue from the last verified step), never a silent completion.

SESSION CONTINUITY RULE (mandatory, added by owner request 2026-12-16):
At the end of EVERY task, before the final report, the orchestrator MUST leave the project in a state from which any new session can continue immediately without rediscovering anything:
1. Update the STATE SNAPSHOT at the top of PROJECT_HANDOFF.md (replace the previous snapshot, keep it compact): date, git branch + HEAD commit + sync with origin, working tree status (clean, or exact list of uncommitted files and why), what was changed and deployed (production version/commit, DB backup filenames under ~/backups-maint if a deploy happened), which checks actually ran and their results, open blockers and the exact next step. Also update any stale lines elsewhere in PROJECT_HANDOFF.md that the task contradicts (production state, verification status, open items).
2. If the task changed architecture, invariants, commands or conventions, also update AGENTS.md in the same commit.
3. Commit the documentation updates and push them (same working branch; merged/deployed state must be reflected — if docs were updated after merge, push the docs commit to the tracking branch and merge it too, or fold docs into the task commit).
4. Never end a session with half-finished uncommitted code changes whose state exists only in the conversation. If work must stop mid-task, the snapshot must say exactly what is done, what is not, and how to resume (commands to re-run).
5. Secrets never go into AGENTS.md/PROJECT_HANDOFF.md (no tokens, passwords, chat ids beyond what is already public in them); reference env var names and masked fingerprints only.

UI STANDARD
Reuse existing project components first. For new UI primitives and compositions, use shadcn/ui and the official catalog (https://ui.shadcn.com/docs/components). Do not add a second design system, do not reinitialize shadcn/ui, and do not install third-party Registry items without source, license, dependency and accessibility review. Keep the existing dark-first tokens (#0A0A0A canvas, #E43232 brand red), Tailwind v4 conventions and responsive behavior at 375, 768 and 1440 px.

GIT AND SECURITY POLICY
Work in agent/<short-task-slug> branches from main. Stage only task files, review staged diff for secrets and artifacts, run npm run lint and npm run build, then commit and push the working branch to origin. Never push directly to main, never force push, never run git reset --hard or git clean -fd. Do not ask the user for passwords or tokens in chat; use the official browser/device authorization flow.
Do not publish content, deploy to production, merge protected branches or spend money without explicit authorization.

TELEGRAM GROUP STATUS UPDATES (OPTIONAL / MANUAL)
Never send Telegram notifications automatically. Always ask the user for explicit confirmation via a prompt before sending any message to the "Rubinden Group" Telegram supergroup. If the user declines or does not confirm, do not execute the notification script.
