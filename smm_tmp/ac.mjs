// IG account center (logged in): open "Вход и восстановление аккаунта" -> dump enabled login methods;
// then if "Изменение пароля" available without current password (email code), set known password.
import { chromium } from 'playwright-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[ac]', ...a);
const NEWPW = (process.env.IG_P || '').trim();
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
const ctx = browser.contexts()[0];
let p = ctx.pages().find((x) => /accountscenter\.instagram\.com|instagram\.com/i.test(x.url())) || (await ctx.newPage());
await p.bringToFront();
log('TAB:', p.url().split('?')[0]);

await p.goto('https://accountscenter.instagram.com/password_and_security/', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
await sleep(9000);
let st = await p.evaluate(() => ({ url: location.href, body: document.body.innerText.slice(0, 1200).replace(/\n+/g, ' | ') }));
log('PWS:', st.url, '|', st.body.slice(0, 500));
// click "Вход и восстановление аккаунта" (if it's a section)
const lr = p.locator('div, li, a, span, button').filter({ hasText: /вход и восстановление/i }).last();
if (await lr.count()) { await lr.click({ timeout: 4000, force: true }).catch(() => log('LR_MISS')); log('LR'); await sleep(8000); }
st = await p.evaluate(() => ({ url: location.href, body: document.body.innerText.slice(0, 2000).replace(/\n+/g, ' | ') }));
log('LR:', st.url, '|', st.body.slice(0, 1200));
await p.screenshot({ path: 'smm_tmp/shots/ac-lr.png' }).catch(() => {});

// now try "Изменение пароля" -> check if it asks current password or offers email-code
await p.goto('https://accountscenter.instagram.com/password_and_security/password/change/', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
await sleep(9000);
st = await p.evaluate(() => ({ url: location.href, body: document.body.innerText.slice(0, 2000).replace(/\n+/g, ' | ') }));
log('PWCHG:', st.url, '|', st.body.slice(0, 1200));
await p.screenshot({ path: 'smm_tmp/shots/ac-pwchg.png' }).catch(() => {});
process.exit(0);
