// SMM browser driver: connect to CDP 9333, run task from CLI arg.
import { chromium } from 'playwright-core';

const TASK = process.argv[2] || 'state';
const CDP = 'http://127.0.0.1:9333';
const SHOT_DIR = process.cwd() + '/smm_tmp/shots';

const browser = await chromium.connectOverCDP(CDP);
const contexts = browser.contexts();
const ctx = contexts[0];
const existing = ctx.pages().find((p) => p.url() !== 'chrome://newtab/') ;
const page = existing || (await ctx.newPage());

import fs from 'node:fs';
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function shot(name) {
  const p = `${SHOT_DIR}/${name}.png`;
  await page.screenshot({ path: p, fullPage: false });
  console.log('SHOT:', p);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  if (TASK === 'gmail-open') {
    await page.goto('https://mail.google.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(4000);
    await shot('gmail-1');
    console.log('URL:', page.url());
    console.log('TITLE:', await page.title());
  } else if (TASK === 'gmail-state') {
    await page.goto('https://mail.google.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(3000);
    const loggedIn = await page.evaluate(() => document.querySelector('.aCo') !== null || document.querySelector('[data-tooltip-id]') !== null);
    console.log('GMAIL_LOGGED_IN:', loggedIn ? 'true' : 'false');
    console.log('URL:', page.url());
    await shot('gmail-state');
  } else if (TASK === 'gcp-projects') {
    await page.goto('https://console.cloud.google.com/projects', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(8000);
    const names = await page.evaluate(() => Array.from(document.querySelectorAll('td, .project-name, h3')).map((el) => el.textContent.trim()).filter((t) => t && t.length < 60).slice(0, 40));
    console.log('PROJECT_NAMES:', JSON.stringify(names));
    console.log('URL:', page.url());
    await shot('gcp-projects');
  } else if (TASK === 'gmail-read-latest') {
    const filter = process.argv[3] || '';
    await page.goto('https://mail.google.com/mail/u/0/#inbox' + (filter ? '/' + filter : ''), { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(8000);
    const loggedIn = await page.evaluate(() => document.querySelectorAll('[data-tooltip-id]').length > 0 || document.querySelector('.aCo') !== null);
    console.log('GMAIL_LOGGED_IN:', loggedIn ? 'true' : 'false', 'URL:', page.url());
    if (loggedIn && filter) {
      // open first matching email
      const rows = await page.evaluate(() => Array.from(document.querySelectorAll('[data-message-id]')).map((el) => el.textContent.slice(0, 160)).slice(0, 10));
      console.log('MESSAGES:', JSON.stringify(rows, null, 1));
    }
    await shot('gmail-read-' + (filter || 'inbox'));
  } else if (TASK === 'gcp-create-project') {
    await page.goto('https://console.cloud.google.com/projects', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(8000);
    const btn = page.getByText(/new project/i).first();
    await btn.click({ timeout: 15000 });
    await sleep(3000);
    // dialog: Project name field
    const nameField = page.getByLabel(/project name/i).first();
    await nameField.fill('2bmedia-smm');
    await sleep(1500);
    const doneBtn = page.getByRole('button', { name: /done|готово/i }).last();
    await doneBtn.click({ timeout: 15000 });
    await sleep(15000);
    const pid = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('*')).find((n) => /project id/i.test(n.textContent || '') && n.children.length === 0);
      return el ? el.parentElement.textContent.slice(0, 120) : 'not-found';
    });
    console.log('PROJECT_INFO:', pid);
    console.log('URL:', page.url());
    await shot('gcp-create-project');
  } else if (TASK === 'yt-create2') {
    await page.goto('https://www.youtube.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(6000);
    // open avatar menu
    let opened = false;
    for (const sel of ['button#avatar-btn', 'button[aria-label*="profile" i]', '.avatar-menu', 'button.ytd-avatar-stack-renderer']) {
      try {
        const el = page.locator(sel).first();
        if (await el.count()) { await el.click({ timeout: 5000 }); opened = true; break; }
      } catch { /* try next */ }
    }
    await sleep(3000);
    console.log('AVATAR_MENU_OPENED:', opened, 'URL:', page.url());
    await shot('yt-avatar-menu');
    const createBtn = page.getByText(/create a channel|создать канал/i).first();
    if (await createBtn.count()) {
      await createBtn.click({ timeout: 10000 });
      await sleep(5000);
      // consent
      for (const t of [/i agree/i, /приним/i, /continue/i, /продолж/i]) {
        const b = page.getByRole('button', { name: t }).first();
        if (await b.count()) { await b.click({ timeout: 5000 }).catch(() => {}); break; }
      }
      await sleep(4000);
      // form
      const nameField = page.locator('input[name="name"], #channel-name, input[placeholder*="name" i]').first();
      if (await nameField.count()) { await nameField.fill('2B Media School'); }
      await sleep(1500);
      const handleField = page.locator('input[name="handle"], #channel-handle').first();
      if (await handleField.count()) { await handleField.fill('2bmediaschool'); }
      await sleep(3000);
      const handleErr = await page.evaluate(() => document.body.innerText.match(/handle.*?(available|занят|already in use)/i)?.[0] || 'no-err-text');
      console.log('HANDLE_ERR:', handleErr);
      await shot('yt-create-form');
    } else {
      console.log('NO_CREATE_BTN_IN_MENU');
    }
  } else if (TASK === 'yt-about') {
    await page.goto('https://studio.youtube.com/channel/about', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(8000);
    console.log('URL:', page.url(), 'TITLE:', await page.title());
    const editable = await page.evaluate(() => {
      const els = [];
      document.querySelectorAll('[contenteditable="true"], textarea, input[type="text"]').forEach((el, idx) => {
        els.push({ idx, tag: el.tagName, aria: el.getAttribute('aria-label') || '', near: (el.closest('[data-test-id], .style-scope')?.textContent || '').slice(0, 60) });
      });
      return els.slice(0, 25);
    });
    console.log('FIELDS:', JSON.stringify(editable, null, 1));
    await shot('yt-about');
  }
    const all = page.locator('input');
    await all.nth(3).fill('2B Media School');
    await sleep(2000);
    await all.nth(4).fill('2bmediaschool');
    await sleep(4000);
    const bodyTxt = await page.evaluate(() => document.body.innerText.match(/.{0,80}(занят|используется|unavailable|already in use).{0,80}/i)?.[0] || 'no-availability-error');
    console.log('AVAILABILITY:', bodyTxt);
    await shot('yt-create6');
    if (!/занят|используется|unavailable|already in use/i.test(bodyTxt)) {
      const create = page.getByRole('button', { name: /создать канал/i }).first();
      if (await create.count()) { await create.click({ timeout: 10000 }); console.log('CREATE_CLICKED'); }
      await sleep(10000);
      console.log('URL:', page.url());
      await shot('yt-create6-done');
    }
  } else if (TASK === 'yt-create5') {
    const all = page.locator('input');
    const total = await all.count();
    const meta = [];
    for (let i = 0; i < total; i++) {
      const m = await all.nth(i).evaluate((el) => {
        const near = el.closest('[class*="style-scope"]')?.textContent?.slice(0, 80) || '';
        return { visible: !!el.offsetParent, near, aria: el.getAttribute('aria-label'), type: el.type };
      });
      if (m.visible) meta.push({ i, ...m });
    }
    console.log('INPUTS:', JSON.stringify(meta, null, 1));
    // fill by context: name field near "Имя", handle near "Псевдоним"/"@"
    for (const { i, near } of meta) {
      if (/имя/i.test(near) && !/псевдоним/i.test(near)) {
        await all.nth(i).fill('2B Media School');
        console.log('NAME filled at', i);
      } else if (/псевдоним|@/i.test(near)) {
        await all.nth(i).fill('2bmediaschool');
        console.log('HANDLE filled at', i);
      }
      await sleep(2000);
    }
    const bodyTxt = await page.evaluate(() => document.body.innerText.slice(0, 2500));
    console.log('BODY:', bodyTxt.replace(/\n+/g, ' | ').slice(0, 1200));
    await shot('yt-create5');
  } else if (TASK === 'yt-create4') {
    // skip photo step if shown
    const skip = page.getByRole('button', { name: /пропустить/i }).first();
    if (await skip.count()) { await skip.click({ timeout: 5000 }).catch(() => {}); await sleep(3000); }
    const texts = page.locator('input[type="text"]:visible');
    const n = await texts.count();
    console.log('TEXT_INPUTS:', n);
    for (let i = 0; i < n; i++) {
      const ph = await texts.nth(i).getAttribute('placeholder') || '';
      const aria = await texts.nth(i).getAttribute('aria-label') || '';
      if (/поиск/i.test(ph + aria)) continue;
      if (i === 1) { await texts.nth(i).fill('2B Media School'); }
      else { await texts.nth(i).fill('2bmediaschool'); }
      await sleep(2500);
    }
    const bodyTxt = await page.evaluate(() => document.body.innerText.slice(0, 2500));
    console.log('BODY:', bodyTxt.replace(/\n+/g, ' | ').slice(0, 1500));
    await shot('yt-create4-filled');
  } else if (TASK === 'yt-create3') {
    await sleep(2000);
    const state = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input')).map((i) => ({
        aria: i.getAttribute('aria-label') || i.placeholder || '',
        type: i.type,
        visible: !!(i.offsetParent),
        name: i.name || '',
      }));
      const btns = Array.from(document.querySelectorAll('button')).map((b) => b.textContent.trim()).filter((t) => t && t.length < 40).slice(0, 30);
      return { inputs: inputs.filter((i) => i.aria || i.visible), btns, url: location.href };
    });
    console.log('STATE:', JSON.stringify(state, null, 1));
    await shot('yt-create3-state');
    // fill visible name input
    const nameInput = page.locator('input[type="text"]:visible').filter({ hasNot: page.locator(':scope') }).first();
    const inputs2 = page.locator('input:visible');
    const n = await inputs2.count();
    console.log('VISIBLE_INPUTS:', n);
    for (let i = 0; i < n; i++) {
      const lbl = await inputs2.nth(i).getAttribute('aria-label');
      console.log(`INPUT[${i}] aria=${lbl} ph=${await inputs2.nth(i).getAttribute('placeholder')}`);
    }
  } else if (TASK === 'yt-studio') {
    await page.goto('https://studio.youtube.com/channel', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(8000);
    const info = await page.evaluate(() => {
      const out = {};
      out.h1 = document.querySelector('h1')?.textContent?.trim() || '';
      const m = document.body.innerText.match(/@([a-zA-Z0-9._]+)/);
      out.firstHandle = m ? m[0] : '';
      out.needsCreate = /create a channel|создать канал/i.test(document.body.innerText);
      return out;
    });
    console.log('STUDIO:', JSON.stringify(info));
    console.log('URL:', page.url());
    await shot('yt-studio');
  } else if (TASK === 'goto') {
    const url = process.argv[3];
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(3000);
    console.log('URL:', page.url(), 'TITLE:', await page.title());
    await shot('goto-' + (url.match(/[^/]+\.|^https?:\/\//g) || ['x'])[0].replace(/[^a-z0-9.]/gi, '').slice(0, 30));
  } else if (TASK === 'yt-channel') {
    await page.goto('https://www.youtube.com/feed', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(6000);
    const createBtn = page.getByText(/create a channel|создать канал/i).first();
    if (await createBtn.count()) {
      await createBtn.click({ timeout: 15000 });
      await sleep(4000);
      const cont = page.getByText(/continue|продолжить/i).first();
      if (await cont.count()) await cont.click({ timeout: 10000 }).catch(() => {});
      await sleep(4000);
      console.log('YT_URL:', page.url(), 'TITLE:', await page.title());
      await shot('yt-create-step1');
    } else {
      const existing = await page.evaluate(() => document.querySelector('#channel-name, .yt-spec-channel-name, [aria-label*="Channel"]')?.textContent || 'no-channel-el');
      console.log('NO_CREATE_BTN channel:', existing, 'URL:', page.url());
      await shot('yt-no-create');
    }
  }
} catch (e) {
  console.log('TASK_ERROR:', e.message);
}
// Keep the tab and browser alive between driver runs.
process.exit(0);
