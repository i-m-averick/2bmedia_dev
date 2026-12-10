// YouTube: fill channel description via new Studio "Настройка канала".
export async function flow({ page, log, shot, wait }) {
  await page.goto('https://studio.youtube.com/channel/customization', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  log('URL:', page.url());
  const nav = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a,button')).map((a) => (a.textContent || '').trim()).filter((t) => /настройка|customize|about|о канале/i.test(t)).slice(0, 10)
  );
  log('NAV_CANDIDATES:', JSON.stringify(nav));
  // Click "Настройка канала" if present
  const navBtn = page.getByRole('link', { name: /настройка канала|channel customization/i }).first();
  if (await navBtn.count()) { await navBtn.click({ timeout: 8000 }).catch(() => {}); await wait(6000); }
  log('URL2:', page.url());
  const probe = await page.evaluate(() => ({
    eds: Array.from(document.querySelectorAll('[contenteditable="true"]')).map((el) => (el.closest('div[class*="style-scope"]')?.textContent || '').slice(0, 60).replace(/\s+/g, ' ')),
    inputs: Array.from(document.querySelectorAll('input[type="text"], input:not([type])')).map((i) => i.placeholder || i.name || '').filter(Boolean).slice(0, 15),
    body: document.body.innerText.slice(0, 600).replace(/\n+/g, ' | '),
  }));
  log('PROBE:', JSON.stringify(probe));
  await shot('yt3-custom');

  // Try to find a description field by nearby label
  const filled = await page.evaluate(() => {
    const labels = Array.from(document.querySelectorAll('*')).filter((el) => el.children.length === 0 && /описание|description/i.test((el.textContent || '').trim()));
    return labels.length;
  });
  log('DESC_LABELS:', filled);

  const ed = page.locator('[contenteditable="true"]:visible').first();
  if (await ed.count()) {
    await ed.click();
    await wait(1000);
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(
      '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
    );
    log('DESC_TYPED');
    await wait(1500);
    const save = page.getByRole('button', { name: /save|сохранить/i }).first();
    if (await save.count()) { await save.click({ timeout: 6000 }).catch(() => {}); log('SAVED'); }
    await wait(3000);
  } else {
    log('NO_EDITABLE');
  }
  const res = await page.evaluate(() => document.body.innerText.includes('2B Media School —'));
  log('DESC_ON_PAGE:', res);
  await shot('yt3-done');
}
