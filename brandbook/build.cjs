/* 2B Media School brand book: HTML -> Chromium -> JPEG pages -> pdf-lib PDF.
   Self-contained build script. Usage: node brandbook/build.cjs */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { PDFDocument, rgb } = require('pdf-lib');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pages');
const HTML = path.join(__dirname, 'brandbook.html');
const PDF_OUT = path.join(__dirname, '2B_Media_School_Brand_Book.pdf');

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 820, height: 1160 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('file:///' + HTML.split(path.sep).join('/'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  const pages = await page.$$('.bb-page');
  const counts = await page.evaluate(() => ({
    svg: document.querySelectorAll('svg').length,
    imgs: [...document.images].filter((i) => i.naturalWidth > 0).length,
    totalImgs: document.images.length,
  }));
  console.log('page elements:', pages.length, '| svg:', counts.svg, '| images:', counts.imgs + '/' + counts.totalImgs);
  if (errors.length) console.log('console errors:', errors);

  for (let i = 0; i < pages.length; i++) {
    const out = path.join(OUT_DIR, `p${String(i + 1).padStart(2, '0')}.jpg`);
    await pages[i].screenshot({ path: out, type: 'jpeg', quality: 92 });
    console.log('shot', out, fs.statSync(out).size, 'bytes');
  }
  await browser.close();

  const doc = await PDFDocument.create();
  for (let i = 1; i <= pages.length; i++) {
    const file = path.join(OUT_DIR, `p${String(i).padStart(2, '0')}.jpg`);
    if (!fs.existsSync(file)) {
      console.error('missing page file', file);
      process.exit(1);
    }
    const jpg = await doc.embedJpg(fs.readFileSync(file));
    const p = doc.addPage([595.28, 841.89]);
    p.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(0.039, 0.039, 0.039) });
    const scale = Math.min(595.28 / jpg.width, 841.89 / jpg.height);
    const w = jpg.width * scale;
    const h = jpg.height * scale;
    p.drawImage(jpg, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
  }
  doc.setTitle('2B Media School — Brand Book');
  const bytes = await doc.save({ useObjectStreams: false });
  fs.writeFileSync(PDF_OUT, bytes);
  console.log('PDF:', PDF_OUT, bytes.length, 'bytes,', pages.length, 'pages');

  if (errors.length || counts.totalImgs !== counts.imgs) {
    console.error('VERIFICATION FAILED');
    process.exit(1);
  }
  console.log('OK: all checks passed');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
