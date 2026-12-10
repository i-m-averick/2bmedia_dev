// YouTube: open "Настройка канала", find description field, fill it.
export async function flow({ page, log, shot, wait }) {
  await page.goto('https://studio.youtube.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  const navLink = page.getByRole('link', { name: /настройка канала|channel customization/i }).first();
  if (await navLink.count()) { await navLink.click({ timeout: 10000 }); await wait(8000); }
  else {
    const alt = page.locator('button, a').filter({ hasText: /настройка канала/i }).first();
    if (await alt.count()) { await alt.click({ timeout: 10000 }); await wait(8000); }
  }
  log('URL:', page.url());
  const probe = await page.evaluate(() => ({
    eds: Array.from(document.querySelectorAll('[contenteditable="true"]')).map((el) => ({ near: (el.closest('form, section, div[class*="style-scope"]')?.textContent || '').slice(0, 70).replace(/\s+/g, ' ').trim(), len: el.textContent.trim().length })),
    inputs: Array.from(document.querySelectorAll('input[type="text"]')).map((i) => i.placeholder || i.getAttribute('aria-label') || '').filter(Boolean).slice(0, 20),
    body: document.body.innerText.slice(0, 700).replace(/\n+/g, ' | '),
  }));
  log('PROBE:', JSON.stringify(probe));
  await shot('yt3-nav');

  // Description may be on "О канале" sub-section; search body for "Описание"
  if (/описание|description/i.test(probe.body)) {
    const ed = page.locator('[contenteditable="true"]:visible').first();
    if (await ed.count()) {
      await ed.click();
      await wait(1000);
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      await page.keyboard.insertText('2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.');
      log('DESC_TYPED');
      await wait(1500);
      const save = page.getByRole('button', { name: /save|сохранить/i }).first();
      if (await save.count()) { await save.click({ timeout: 8000 }).catch(() => {}); log('SAVED'); }
      await wait(3000);
    }
  } else {
    log('NO_DESC_SECTION_VISIBLE');
  }
  const fin = await page.evaluate(() => document.body.innerText.slice(0, 500).replace(/\n+/g, ' | '));
  log('FIN:', fin);
  await shot('yt3-fin');
}
