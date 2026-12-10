// YouTube: explore customization sub-sections to find the description editor.
export async function flow({ page, log, shot, wait }) {
  const base = 'https://studio.youtube.com/channel/UCQcPF6sMY8e-8yLRZafjx6A';
  await page.goto(base + '/editing/profile', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(9000);
  // dump sub-tabs and all section headings on this page
  const tabs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[role="tab"], a[href*="editing"], button')).map((a) => (a.textContent || '').trim()).filter((t) => t && t.length < 40).slice(0, 40)
  );
  log('TABS:', JSON.stringify(tabs));
  const eds = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[contenteditable="true"]')).map((el) => ({
      near: (el.closest('div[class*="style-scope"]')?.textContent || '').slice(0, 90).replace(/\s+/g, ' ').trim(),
    }))
  );
  log('EDS:', JSON.stringify(eds));
  await shot('yt5-t0');

  // If "Дополнительные настройки"/"Advanced" tab present, open it
  for (const t of [/дополнительн/i, /advanced/i, /basic/i, /о канале/i]) {
    const tab = page.locator('[role="tab"], a, button').filter({ hasText: new RegExp(t.source, 'i') }).first();
    if (await tab.count()) {
      log('OPENING_TAB:', t.source);
      await tab.click({ timeout: 8000 }).catch(() => {});
      await wait(7000);
      const p2 = await page.evaluate(() => ({
        eds: Array.from(document.querySelectorAll('[contenteditable="true"]')).length,
        hasDesc: /описание|description/i.test(document.body.innerText),
        body: document.body.innerText.slice(0, 500).replace(/\n+/g, ' | '),
      }));
      log('TAB_STATE:', JSON.stringify(p2));
      await shot('yt5-tab-' + t.source.slice(0, 10));
      if (p2.hasDesc) {
        const ed = page.locator('[contenteditable="true"]:visible').first();
        if (await ed.count()) {
          await ed.click();
          await wait(800);
          await page.keyboard.press('Control+A');
          await page.keyboard.press('Delete');
          await page.keyboard.insertText(
            '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
          );
          log('DESC_TYPED');
          await wait(1500);
          const save = page.locator('button').filter({ hasText: /сохранить|save/i }).first();
          if (await save.count()) { await save.click({ timeout: 8000 }).catch(() => {}); log('SAVED'); }
          await wait(3000);
        }
        break;
      }
    }
  }
  const fin = await page.evaluate(() => document.body.innerText.slice(0, 400).replace(/\n+/g, ' | '));
  log('FIN:', fin);
  await shot('yt5-fin');
}
