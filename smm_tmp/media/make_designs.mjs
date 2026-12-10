// Renders brand SMM designs to PNG via CDP browser (port 9333).
// Usage: node smm_tmp/media/make_designs.mjs [id1 id2 ...]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMG_DIR = path.join(__dirname, 'img');
const FONT = 'C:/Users/i_mav/2bmedia_dev/node_modules/@fontsource-variable/onest/files/';

fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(path.join(__dirname, 'html'), { recursive: true });

const LOGO_SVG = fs.readFileSync(new URL('../../public/favicon.svg', import.meta.url), 'utf8');

function css(w, h) {
  return `
  @font-face { font-family: Onest; src: url('file:///${FONT}onest-latin-wght-normal.woff2') format('woff2-variations'), url('file:///${FONT}onest-cyrillic-wght-normal.woff2') format('woff2-variations'); font-weight: 100 900; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${w}px; height: ${h}px; overflow: hidden; font-family: Onest, sans-serif; background: #0A0A0C; color: #fff; }
  .wrap { position: relative; width: ${w}px; height: ${h}px; background: #0A0A0C; }
  .logo { position: absolute; }
  .red { color: #E43232; }
  .dim { color: #9a9a9f; }
  .bar { position: absolute; background: #E43232; }
  .glow { position: absolute; border-radius: 50%; filter: blur(${Math.round(w / 18)}px); }
  .card { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; padding: ${Math.round(w * 0.09)}px; }
  .num { font-size: ${Math.round(w * 0.075)}px; font-weight: 500; color: #E43232; letter-spacing: 0.06em; margin-bottom: ${Math.round(w * 0.015)}px; }
  .t { font-size: ${Math.round(w * 0.11)}px; font-weight: 700; line-height: 1.08; }
  .sub { font-size: ${Math.round(w * 0.05)}px; font-weight: 400; color: #9a9a9f; margin-top: ${Math.round(w * 0.02)}px; line-height: 1.4; }
  .cta { position: absolute; bottom: ${Math.round(h * 0.06)}px; left: 50%; transform: translateX(-50%); font-size: ${Math.round(w * 0.042)}px; color: #E43232; font-weight: 600; letter-spacing: 0.04em; }
`;
}

function page(w, h, body, transparent = false) {
  const bg = transparent ? 'transparent' : '#0A0A0C';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css(w, h)}body{background:${bg}}.wrap{background:${bg}}</style></head>
  <body><div class="wrap">${body}</div></body></html>`;
}

function logoAt(size, x, y) {
  return `<img class="logo" src="data:image/svg+xml,${encodeURIComponent(LOGO_SVG)}" width="${size}" height="${size}" style="position:absolute;left:${x}px;top:${y}px" />`;
}

const W = 3840, H = 2160, P = Math.round(W * 0.12);
const V = 1080, VH = 1920;

const DESIGNS = [
  { id: 'avatar_1024', w: 1024, h: 1024, body: `
    ${logoAt(700, 162, 162)}` },
  { id: 'banner_yt_2560x1440', w: 2560, h: 1440, body: `
    <div class="glow" style="left:1600px;top:-300px;width:1400px;height:1400px;background:radial-gradient(circle,rgba(228,50,50,.32),transparent 65%)"></div>
    ${logoAt(340, 170, 260)}
    <div style="position:absolute;left:170px;top:660px">
      <div style="font-size:110px;font-weight:800">2B Media School</div>
      <div style="font-size:56px;font-weight:500;color:#E43232;margin-top:14px">Create The Next</div>
      <div style="font-size:44px;color:#9a9a9f;margin-top:26px">Онлайн-школа медиа • 2B Media School</div>
    </div>
    <div style="position:absolute;left:170px;top:1060px;font-size:40px;color:#d6d6d8;font-weight:600;line-height:1.7">
      Видеопроизводство • SMM и короткие видео • Подкастинг • Моушн-дизайн
    </div>
    <div style="position:absolute;right:170px;bottom:150px;text-align:right">
      <div style="font-size:54px;font-weight:700;color:#E43232">Запись открыта</div>
      <div style="font-size:40px;color:#9a9a9f;margin-top:10px">+373 60 000 202 • admissions@2bmediaschool.md</div>
    </div>
    <div class="bar" style="left:0;top:0;width:100%;height:14px"></div>` },
  // ---- 4K ad cards (transparent) ----
  { id: 'ad4k_01_intro', w: W, h: H, transparent: true, body: `
    ${logoAt(560, (W - 560) / 2, 380)}
    <div style="position:absolute;left:0;right:0;top:1050px;text-align:center;font-size:150px;font-weight:800;letter-spacing:0.04em">2B MEDIA SCHOOL</div>
    <div style="position:absolute;left:0;right:0;top:1260px;text-align:center;font-size:72px;font-weight:500;color:#E43232">Create The Next</div>
    <div style="position:absolute;left:0;right:0;top:1400px;text-align:center;font-size:58px;color:#9a9a9f">Онлайн-школа медиа • 2B Media School</div>` },
  { id: 'ad4k_02_city', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:900px;text-align:center;font-size:130px;font-weight:800">Онлайн-школа медиа • 2B Media School</div>
    <div class="bar" style="left:50%;top:1090px;width:340px;height:10px;transform:translateX(-50%)"></div>
    <div style="position:absolute;left:0;right:0;top:1160px;text-align:center;font-size:66px;color:#9a9a9f">Media production school</div>` },
  { id: 'ad4k_03_c1', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:760px;text-align:center"><span class="num" style="font-size:88px">01</span></div>
    <div style="position:absolute;left:0;right:0;top:890px;text-align:center;font-size:110px;font-weight:800">Видеопроизводство<br>и коммерческая режиссура</div>
    <div style="position:absolute;left:0;right:0;top:1210px;text-align:center;font-size:56px;color:#9a9a9f">Camera work • lighting • DaVinci Resolve</div>` },
  { id: 'ad4k_03_c2', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:760px;text-align:center"><span class="num" style="font-size:88px">02</span></div>
    <div style="position:absolute;left:0;right:0;top:890px;text-align:center;font-size:110px;font-weight:800">SMM и цифровой<br>storytelling</div>
    <div style="position:absolute;left:0;right:0;top:1210px;text-align:center;font-size:56px;color:#9a9a9f">Reels • TikTok • hooks and retention</div>` },
  { id: 'ad4k_03_c3', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:760px;text-align:center"><span class="num" style="font-size:88px">03</span></div>
    <div style="position:absolute;left:0;right:0;top:890px;text-align:center;font-size:110px;font-weight:800">Подкастинг<br>и звук</div>
    <div style="position:absolute;left:0;right:0;top:1210px;text-align:center;font-size:56px;color:#9a9a9f">Studio recording • LUFS mastering</div>` },
  { id: 'ad4k_03_c4', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:760px;text-align:center"><span class="num" style="font-size:88px">04</span></div>
    <div style="position:absolute;left:0;right:0;top:890px;text-align:center;font-size:110px;font-weight:800">Моушн-дизайн<br>и пост-продакшен</div>
    <div style="position:absolute;left:0;right:0;top:1210px;text-align:center;font-size:56px;color:#9a9a9f">Motion graphics • post-production</div>` },
  { id: 'ad4k_04_facts', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:780px;text-align:center;font-size:110px;font-weight:800">Практика в студии</div>
    <div style="position:absolute;left:0;right:0;top:960px;text-align:center;font-size:64px;color:#d6d6d8;line-height:1.7">Оборудование предоставляется<br>Менторство практикующих режиссёров<br>2 реальных проекта в портфолио</div>` },
  { id: 'ad4k_05_cta', w: W, h: H, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:640px;text-align:center;font-size:150px;font-weight:800;color:#E43232">Запись открыта</div>
    <div style="position:absolute;left:0;right:0;top:900px;text-align:center;font-size:96px;font-weight:700;line-height:1.35">+373 60 000 202<br>admissions@2bmediaschool.md</div>
    ${logoAt(300, (W - 300) / 2, 1230)}` },
  { id: 'glow4k', w: W, h: H, transparent: true, body: `
    <div class="glow" style="left:600px;top:300px;width:2600px;height:2600px;background:radial-gradient(circle,rgba(228,50,50,.55),transparent 60%);filter:blur(300px)"></div>
    <div class="glow" style="left:1600px;top:1200px;width:2200px;height:2200px;background:radial-gradient(circle,rgba(228,50,50,.35),transparent 60%);filter:blur(320px)"></div>` },
  // ---- vertical ad cards (transparent 1080x1920) ----
  { id: 'adv_01_hook', w: V, h: VH, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:520px;text-align:center;font-size:96px;font-weight:800;line-height:1.15;padding:0 80px">Снимать видео<br><span class="red">с нуля?</span></div>
    <div style="position:absolute;left:0;right:0;top:880px;text-align:center;font-size:52px;color:#9a9a9f">Без своего оборудования</div>` },
  { id: 'adv_02_courses', w: V, h: VH, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:430px;text-align:center;font-size:44px;font-weight:600;color:#E43232;letter-spacing:.08em">4 НАПРАВЛЕНИЯ</div>
    <div style="position:absolute;left:0;right:0;top:520px;text-align:center;font-size:58px;font-weight:700;line-height:1.5;padding:0 60px">Видеопроизводство<br>SMM и короткие видео<br>Подкастинг и звук<br>Моушн-дизайн</div>` },
  { id: 'adv_03_studio', w: V, h: VH, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:560px;text-align:center;font-size:70px;font-weight:800;line-height:1.25;padding:0 70px">Практика<br>в студии</div>
    <div style="position:absolute;left:0;right:0;top:860px;text-align:center;font-size:46px;color:#9a9a9f;line-height:1.6">Камеры • свет • звук<br>монтажные станции</div>` },
  { id: 'adv_04_cta', w: V, h: VH, transparent: true, body: `
    <div style="position:absolute;left:0;right:0;top:500px;text-align:center;font-size:88px;font-weight:800;color:#E43232">Запись открыта</div>
    <div style="position:absolute;left:0;right:0;top:680px;text-align:center;font-size:54px;font-weight:700;line-height:1.45">+373 60 000 202<br>admissions@2bmediaschool.md</div>
    ${logoAt(240, (V - 240) / 2, 920)}` },
  // ---- IG carousel 1080x1350 (POST 1) ----
  { id: 'ig_car_1', w: 1080, h: 1350, body: `
    ${logoAt(120, 72, 64)}
    <div class="bar" style="left:0;bottom:0;width:100%;height:10px"></div>
    <div style="position:absolute;left:72px;right:72px;top:340px">
      <div style="font-size:34px;font-weight:600;color:#E43232;letter-spacing:.1em">КУРС</div>
      <div style="font-size:88px;font-weight:800;line-height:1.1;margin-top:26px">Видеопроизводство с нуля</div>
      <div style="font-size:44px;color:#9a9a9f;margin-top:34px;line-height:1.45">От сценария до цветокоррекции — 8 недель, 48 часов практики в студии</div>
    </div>
    <div style="position:absolute;left:72px;right:72px;bottom:70px;font-size:36px;font-weight:600;color:#E43232">2B Media School • Онлайн-обучение для всех</div>` },
  { id: 'ig_car_2', w: 1080, h: 1350, body: `
    ${logoAt(96, 72, 64)}
    <div style="position:absolute;left:72px;right:72px;top:430px">
      <div style="font-size:34px;font-weight:600;color:#E43232;letter-spacing:.1em">МОДУЛЬ 01</div>
      <div style="font-size:74px;font-weight:800;line-height:1.15;margin-top:30px">Визуальное storytelling и пре-продакшен</div>
      <div style="font-size:42px;color:#9a9a9f;margin-top:40px;line-height:1.5">Сценарий, раскадровка, планирование съёмок</div>
    </div>
    <div class="bar" style="left:0;bottom:0;width:100%;height:10px"></div>
    <div style="position:absolute;left:72px;right:72px;bottom:70px;font-size:32px;color:#9a9a9f">2B Media School</div>` },
  { id: 'ig_car_3', w: 1080, h: 1350, body: `
    ${logoAt(96, 72, 64)}
    <div style="position:absolute;left:72px;right:72px;top:430px">
      <div style="font-size:34px;font-weight:600;color:#E43232;letter-spacing:.1em">МОДУЛЬ 02</div>
      <div style="font-size:74px;font-weight:800;line-height:1.15;margin-top:30px">Оптика, экспозиция, работа с камерой</div>
      <div style="font-size:42px;color:#9a9a9f;margin-top:40px;line-height:1.5">Свет в три точки и контроль кадра</div>
    </div>
    <div class="bar" style="left:0;bottom:0;width:100%;height:10px"></div>
    <div style="position:absolute;left:72px;right:72px;bottom:70px;font-size:32px;color:#9a9a9f">2B Media School</div>` },
  { id: 'ig_car_4', w: 1080, h: 1350, body: `
    ${logoAt(96, 72, 64)}
    <div style="position:absolute;left:72px;right:72px;top:430px">
      <div style="font-size:34px;font-weight:600;color:#E43232;letter-spacing:.1em">МОДУЛЬ 03</div>
      <div style="font-size:74px;font-weight:800;line-height:1.15;margin-top:30px">Студийный свет и звук на площадке</div>
      <div style="font-size:42px;color:#9a9a9f;margin-top:40px;line-height:1.5">Практика в реальных съёмочных командах</div>
    </div>
    <div class="bar" style="left:0;bottom:0;width:100%;height:10px"></div>
    <div style="position:absolute;left:72px;right:72px;bottom:70px;font-size:32px;color:#9a9a9f">2B Media School</div>` },
  { id: 'ig_car_5', w: 1080, h: 1350, body: `
    ${logoAt(96, 72, 64)}
    <div style="position:absolute;left:72px;right:72px;top:330px">
      <div style="font-size:34px;font-weight:600;color:#E43232;letter-spacing:.1em">МОДУЛЬ 04</div>
      <div style="font-size:74px;font-weight:800;line-height:1.15;margin-top:30px">Монтаж и цветокоррекция в DaVinci Resolve</div>
      <div style="font-size:42px;color:#d6d6d8;margin-top:40px;line-height:1.5">Итог: 2 коммерческих проекта в портфолио</div>
      <div style="font-size:52px;font-weight:700;margin-top:70px;color:#E43232">Запись: 2bmediaschool.md</div>
    </div>
    <div class="bar" style="left:0;bottom:0;width:100%;height:10px"></div>` },
  // ---- YouTube thumbnail 1280x720 ----
  { id: 'yt_thumb', w: 1280, h: 720, body: `
    <div class="glow" style="right:-200px;top:-200px;width:800px;height:800px;background:radial-gradient(circle,rgba(228,50,50,.35),transparent 65%)"></div>
    ${logoAt(150, 54, 50)}
    <div style="position:absolute;left:54px;right:54px;top:280px">
      <div style="font-size:30px;font-weight:600;color:#E43232;letter-spacing:.08em">2B MEDIA SCHOOL • КИШИНЁВ</div>
      <div style="font-size:96px;font-weight:800;line-height:1.05;margin-top:18px">Видеопроизводство<br>с нуля</div>
    </div>
    <div class="bar" style="left:54px;top:560px;width:120px;height:10px"></div>
    <div style="position:absolute;left:54px;top:596px;font-size:36px;color:#9a9a9f">Курс • 8 недель • оборудование предоставляется</div>` },
];

const ids = process.argv.slice(2);
const sel = ids.length ? DESIGNS.filter(d => ids.includes(d.id)) : DESIGNS;

for (const d of sel) {
  const html = page(d.w, d.h, d.body, d.transparent);
  fs.writeFileSync(path.join(__dirname, 'html', d.id + '.html'), html);
}

const browser = await chromium.connectOverCDP('http://127.0.0.1:9223');
const ctx = browser.contexts()[0];
for (const d of sel) {
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') console.log('PAGE_ERR', d.id, m.text()); });
  await p.setViewportSize({ width: d.w, height: d.h });
  const htmlFile = path.join(__dirname, 'html', d.id + '.html');
  await p.goto('file:///' + htmlFile.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 20000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const out = path.join(IMG_DIR, d.id + '.png');
  await p.screenshot({ path: out, omitBackground: !!d.transparent });
  await p.close();
  console.log('OK', d.id, d.w + 'x' + d.h);
}
process.exit(0);
