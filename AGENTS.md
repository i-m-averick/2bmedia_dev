AGENTS - 2B MEDIA SCHOOL
AI coding agent onboarding and architecture specification for 2B Media School (Rubinden Group SRL).
Last updated: 2026-12-18 (context-trimmed; full file/API map is discoverable via ls/grep, history via git log)

PROJECT SUMMARY
Multilingual online media production school (operator Rubinden Group SRL, Moldova; public languages: ro default at /, en at /en, ru at /ru; /ro also resolves). All public texts, contacts, legal docs and SEO are served exclusively from the database (Admin panel); frontend code contains no text defaults. Includes public landing sections, course/news/legal detail pages, GDPR-compliant lead capture form, applications CRM (Заявки), CMS, SEO manager, full website text/contacts/legal editor, and Telegram/SMTP notifications.

TECH STACK AND RUNTIME
Node.js >= 22.x (built-in node:sqlite DatabaseSync, WAL mode, foreign_keys = ON). Frontend: React 19, TypeScript, Vite 8, Tailwind v4 (@tailwindcss/vite), lucide-react, motion/react, libphonenumber-js, react-international-phone, @tiptap/react, dompurify, @fontsource-variable/onest. Backend: single Express entry point (server.ts, default port 3000); vite.middlewares in dev, dist/ in production. Database: data/school.db (or APP_STORAGE_DIR/data/school.db); created and seeded automatically on startup (initSchema + seedInitialData in server/db.ts, server/seed.ts; seed is idempotent INSERT OR IGNORE), so the DB file is NOT tracked in git. Uploads: public/uploads/ (or APP_STORAGE_DIR/public/uploads/), served at /uploads/*. Preserve this stack. Do not migrate to Prisma, Postgres, or CSS-in-JS unless explicitly instructed.

COMMANDS
npm run dev: dev server (tsx server.ts, port 3000). npm run lint: typecheck (tsc --noEmit). npm run build: production bundle to dist/. npm start: production server (POSIX env syntax; on Windows PowerShell set $env:NODE_ENV and run node node_modules/tsx/dist/cli.mjs server.ts). npm run clean: delete dist/ and server.js.
bash scripts/seed.sh: init schema + idempotent seed. node scripts/ux_review.mjs: Playwright layout/behavior audit (output to OS tmp unless UX_REVIEW_DIR set). node scripts/opencode-runner.mjs: auto-resume runner (retries session on fallback models, state in git-ignored .opencode-runner/state.json; --continue resumes, --verify-cmd auto-fixes). scripts/run-opencode.ps1: PowerShell wrapper. scripts/dev.sh / scripts/prod.sh: docker compose up. scripts/deploy-oracle.mjs: deploy Docker+Caddy on Oracle VPS. scripts/notify_tg_group.mjs: manual Telegram group status message (owner confirmation required, see below).
Requirement: always run npm run lint and npm run build before finishing changes.

PROJECT MAP (compact; discover details with ls/grep, do not pre-load)
server.ts: Express server, all public/admin APIs, /uploads, /robots.txt, /sitemap.xml, SPA fallback, per-route SEO injection (serveIndexWithSeo). server/bootstrap-env.ts: dotenv, SESSION_SECRET CSPRNG fallback, preview isolation. server/db.ts: schema + idempotent migrations (incl. news.order_index), purgeExpiredLeads() 24-month retention. server/seed.ts: initial seed (4 courses, draft news, FAQs, socials) + one-time neutral-content migration. server/security.ts: scrypt hashing, HMAC-SHA256 bearer tokens, rate limiter, sanitizers. server/notifications.ts: Telegram alerts/news auto-posting, SMTP password reset. server/neutralContent.ts, server/neutralLegal.ts: initial neutral DB texts/legal docs.
src/App.tsx: client router (/, /ro, /en, /ru, courses, news, legal, /admin, 404), loads public datasets, dynamic meta/OG/Twitter/robots/canonical/hreflang/JSON-LD. src/index.css: Tailwind v4 dark-first tokens (#0A0A0A canvas, #E43232 brand red). src/types.ts: shared interfaces. src/lib/: i18n.ts (structure-only dictionaries), legalDocs.ts (structure-only), siteContentContext.tsx (DB overrides merging), tracking.ts (Consent Mode v2, UTM/gclid/fbclid, gated GA4/Ads/Meta), phone.ts (libphonenumber E.164), adminApi.ts (safe admin fetch helpers).
src/components/: Header, Hero, AboutSection, CoursesSection, TeachersSection, NewsSection, EnrollmentSection (EnrollmentForm/EnrollmentModal/EnrollmentSection), FaqSection, Footer, SubPages (Course/News/Legal detail + breadcrumbs), MobileCtaBar, CookieConsentBanner, InternationalPhoneField, BrandMark, SuccessCheck. src/components/admin/: AdminDashboard (lazy /admin shell, 10 tabs), AdminAuth, AdminCrmTab (Заявки), AdminNewsTab, AdminCoursesTab, AdminFaqTab, AdminSeoTab, AdminSocialsTab, AdminTelegramTab, AdminUsersTab, AdminContentTab, AdminAuditTab, TiptapEditor, MultilangTitleCell, useDragReorder.
public/: avatars/mentor-*.svg defaults, favicon.svg, og-image.png (1200x630). Root: index.html, vite.config.ts (copies src/assets/images to dist during build), tsconfig.json, opencode.jsonc, Caddyfile, Dockerfile, docker-compose*.yml.
SMM operations material (smm_content/, smm_tmp/, SMM_PLAN.txt) was deleted from the repo on 2026-12-18 per owner decision; recoverable from git history if ever needed. SMM API env keys were also removed from .env.example (unused by code).

DATABASE TABLES (server/db.ts)
users (roles admin|editor|manager, totp_*), password_resets, leads (consent_*, double_optin_confirmed, utm_*/gclid/fbclid, referrer, landing_page, ip, user_agent, session_id, message, preferred_contact_time), lead_comments, lead_history (FK cascade), courses (slug, order_index, active, image_url, localized name/brief/full/program/audience/format/duration/seo_*, teacher_*), news (slug, order_index, status, cover_url, published_at, localized title/brief/body/seo_*), faqs (order_index, active, localized q/a), cookie_consents, audit_logs, uploaded_media, app_settings (key-value: social_*, telegram_*, hero_*, cta_*, seo_*, site_contact_*, site_brand_subline, site_texts_{ro,en,ru}, legal_docs_{ro,en,ru}, form_show_*).

API ENDPOINTS (server.ts)
Public GET: /api/health, /api/public/courses[/:slug], /api/public/news[/:slug], /api/public/faqs, /api/public/socials, /api/public/content, /api/public/seo, /robots.txt, /sitemap.xml. Public POST: /api/public/leads, /api/public/consent.
Admin Auth: GET /api/admin/auth/status, POST /api/admin/auth/setup, /api/admin/auth/login, /api/admin/auth/reset-request, /api/admin/auth/reset-confirm, GET /api/admin/me.
Admin CRM (Заявки): GET /api/admin/leads, GET /api/admin/leads/export.csv, GET|PATCH /api/admin/leads/:id, POST /api/admin/leads/:id/comments, DELETE /api/admin/leads/:id/gdpr.
Admin CMS: GET|POST /api/admin/courses, PUT /api/admin/courses/reorder, PUT|DELETE /api/admin/courses/:id, POST /api/admin/courses/:id/duplicate; same pattern for /api/admin/news (+ POST /api/admin/news/:id/telegram) and /api/admin/faqs.
Admin Settings/Media: GET|PUT /api/admin/settings/{seo,content,socials,telegram}, POST /api/admin/settings/telegram/test, GET /api/admin/media, POST /api/admin/media/upload, GET /api/admin/audit, GET|POST /api/admin/users, DELETE /api/admin/users/:id.

NON-NEGOTIABLE INVARIANTS
1. Root URL / renders Romanian home directly without redirecting to /ro; /ro supported for backwards compatibility. History API SPA routing with dynamic per-route SEO meta/OG/canonical/hreflang/JSON-LD and immediate top scroll (behavior: instant) on language switch or subpage transitions.
2. Admin panel primary working language is Russian (ru first in selectors/defaults and primary title row in lists).
3. Admin tabular sections: semantic tables on desktop/tablet (md+) and adaptive cards on mobile (< md), zero horizontal overflow at 375px, 768px, 1440px.
4. BrandSquareSvg (src/components/BrandMark.tsx) keeps viewBox="0 0 1066 1066", preserveAspectRatio="xMidYMid meet", aspectRatio 1/1.
5. Hero intro plays 4 strictly white (text-white) Lucide icons before revealing BrandSquareSvg with 3D pointer tilt.
6. No course pricing, tariffs, or checkout flows anywhere on public site or admin CMS.
7. Lead required fields enforced on client and server: name, course_slug, phone, email, consent_privacy. On internal subpages enrollment opens EnrollmentModal; on home, #form lands directly at the form card (scroll-mt-2); MobileCtaBar only on home, below #hero.
8. Never use window.alert()/confirm()/prompt()/open(); use inline UI status and inline confirmations.
9. Course/news images in src/assets/images/* copy to dist/src/assets via vite.config.ts plugin during vite build; uploaded admin media lives under /uploads/*.
10. Security gates: SESSION_SECRET omitted or < 32 chars -> server generates/persists CSPRNG secret in app_settings. /api/admin/auth/setup requires X-Admin-Setup-Token only when ADMIN_SETUP_TOKEN (>= 32 chars) is configured, otherwise allows atomic first-admin creation once when users table is empty. PUBLIC_PREVIEW_MODE=true disables /admin and all mutating APIs except POST /api/public/leads. Consent Mode v2 gates tracking scripts until explicit cookie opt-in.
11. Documentation convention: AGENTS.md, PROJECT_HANDOFF.md, README.md, DEPLOY.md, LICENSES.md stay plain text without markdown formatting so AI agents parse them cleanly. Keep them compact: this file and PROJECT_HANDOFF.md load into every session's context, so write only current facts, not history (git log holds history).

ENVIRONMENT VARIABLES
See .env.example: PORT, NODE_ENV, APP_URL, VITE_BASE_URL, DOMAIN, DISABLE_HMR; SESSION_SECRET, ADMIN_SETUP_TOKEN, ADMIN_EMAIL, ADMIN_PASSCODE, TRUST_PROXY, TRUST_PROXY_HOPS; PUBLIC_PREVIEW_MODE, VITE_PUBLIC_PREVIEW_MODE, APP_STORAGE_DIR, PREVIEW_ACCESS_USER/PASSWORD; TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_CHANNEL_ENABLED/ID; SMTP_HOST/PORT/SECURE/USER/PASS/FROM; VITE_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, VITE_GA4_MEASUREMENT_ID, VITE_GOOGLE_ADS_ID, VITE_META_PIXEL_ID. Never commit secrets (no LiteLLM/provider blocks in project config; the only provider is omniroute via global config).

OPENCODE AGENT TEAM
Primary agent: project-orchestrator (user talks only to it; owns discovery, delegation, integration, verification, Git, final report). Subagents in .opencode/agents/ deliberately set no model and inherit the session/project model: project-analyst (read-only), implementation-agent, qa-agent (no production code changes), review-agent (read-only diff review), seo-smm-agent (no publishing). Skills in .opencode/skills/; commands in .opencode/commands/ (/task, /check, /seo-audit). Provider credentials live only in the user global OpenCode config outside this repository; never commit them.
Context hygiene: .gitignore + .opencodeignore exclude node_modules/, dist/, data/ from agent search/indexing. server.ts is ~100KB: grep targeted sections, never pre-load whole files (server.ts, AdminContentTab.tsx, seed/neutralContent) unless the task needs them.

MODEL ROUTING / OMNIROUTE (short version; details in global config, not repo)
Default model everywhere: omniroute/opencode-smart (project opencode.jsonc, global config, hidden title/summary/compaction agents). Combo strategy MUST stay reset-aware with aggressive resilience: it falls through 402/429 quota exhaustion to the next model; priority does NOT fall through on 402, auto broke streaming. Root cause of past session deaths: some upstream providers emit choices[0].delta.content as an array of parts instead of a string; OpenCode V2 rejects the chunk ("Invalid omniroute/chat-completions stream event") and the session dies. Never add a provider/model to the combo without repeated stream probes (text + tool_calls) proving delta.content is always a string. If the stream error recurs: find the offending provider in OmniRoute metrics/logs, remove or demote it last, only then change the session model. Do not pin hidden agents to big-pickle or a single free model. Auto-resume runner: scripts/opencode-runner.mjs (fallback chain, --continue, --verify-cmd), scripts/run-opencode.ps1.
Anti-stop rule: never end a turn with commentary/plan/"agent launched" while criteria are unmet; provider/quota/compaction failures are resume points (re-check git status/diff, continue from last verified step).

SESSION CONTINUITY RULE (mandatory)
At the end of EVERY task, before the final report:
1. Update the STATE SNAPSHOT at the top of PROJECT_HANDOFF.md (replace previous, keep compact): date, branch + HEAD + sync with origin, working tree status, what changed/deployed (prod version/commit, DB backup filenames under ~/backups-maint if deployed), checks actually run with results, open blockers, exact next step. Also fix any stale lines elsewhere in PROJECT_HANDOFF.md the task contradicts.
2. If architecture, invariants, commands or conventions changed, update AGENTS.md in the same commit.
3. Commit docs updates and push (same working branch; reflect merged/deployed state).
4. Never end with half-finished uncommitted changes known only from conversation; if stopping mid-task, snapshot must say what is done/not done and how to resume.
5. No secrets in AGENTS.md/PROJECT_HANDOFF.md: env var names and masked fingerprints only.

UI STANDARD
Reuse existing project components first. For new UI primitives use shadcn/ui and the official catalog (https://ui.shadcn.com/docs/components). No second design system, no shadcn reinit, no third-party Registry items without source/license/dependency/a11y review. Keep dark-first tokens (#0A0A0A, #E43232), Tailwind v4 conventions, responsive behavior at 375/768/1440px.

GIT AND SECURITY POLICY
Work in agent/<short-task-slug> branches from main. Stage only task files, review staged diff for secrets and artifacts, run npm run lint + npm run build, commit, push working branch. Never push directly to main, never force push, never git reset --hard or git clean -fd. Do not ask for passwords/tokens in chat; use official browser/device auth. Do not publish, deploy to production, merge protected branches, or spend money without explicit authorization. Note: opencode.jsonc permission denies literal "git push origin main"; merges to main are pushed only with fresh owner authorization via "git push origin HEAD:refs/heads/main".

TELEGRAM GROUP STATUS UPDATES (OPTIONAL / MANUAL)
Never send Telegram notifications automatically. Always ask the user for explicit confirmation via a prompt before sending any message to the "Rubinden Group" Telegram supergroup (scripts/notify_tg_group.mjs). If declined, do not execute.
