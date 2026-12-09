2B MEDIA SCHOOL (RUBINDEN GROUP SRL)
Multilingual media production school platform in Chisinau, Moldova (languages: RO default, EN, RU) with public landing site, course/news/legal pages, GDPR-compliant lead capture, applications CRM (Заявки), full-site CMS with drag-and-drop sorting, full website text/legal editor, and SEO manager.

AI agent documentation: Read AGENTS.md and PROJECT_HANDOFF.md before making code changes.

TECH STACK
Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4, Tiptap WYSIWYG, Lucide Icons, Motion, libphonenumber-js, react-international-phone, DOMPurify.
Backend: Node.js >= 22.x, Express (server.ts), built-in node:sqlite (DatabaseSync, WAL mode).
Deployment: Docker + Caddy 2 reverse proxy with automatic HTTPS (see DEPLOY.md).

LOCAL DEVELOPMENT
Install dependencies: npm install
Optional env setup: cp .env.example .env
Start dev server (port 3000): npm run dev
Typecheck: npm run lint
Production build: npm run build
Start production server: npm start

ROUTES
Public home: / (RO default without redirect), /en, /ru (/ro supported)
Course detail: /:lang/courses/:slug
News detail: /:lang/news/:slug
Legal and GDPR documents: /:lang/legal/:slug
Admin panel (Заявки & CMS): /admin
Health, content and SEO endpoints: /api/health, /api/public/content, /api/public/seo, /robots.txt, /sitemap.xml

DOCUMENTATION FILES
AGENTS.md: Architecture map, module inventory, database tables, API surface, invariants.
PROJECT_HANDOFF.md: Current project status, completed audits, pending deployment items.
DEPLOY.md: Step-by-step Docker + Caddy Oracle VPS deployment guide.
LICENSES.md: Third-party open-source dependency and asset license notices.