// YouTube: direct navigation to editing sub-pages, find description field.
export async function flow({ page, log, shot, wait }) {
  const base = 'https://studio.youtube.com/channel/UCQcPF6sMY8e-8yLRZafjx6A';
  // Discover sub-route links in the drawer
  await page.goto(base + '/editing/profile', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  const links = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href*="/editing/"], a[href*="/settings"]'))
      .map((a) => ({ href: a.getAttribute('href'), txt: (a.textContent || '').trim().slice(0, 40) }))
      .filter((x) => x.href)
  );
  log('EDIT_LINKS:', JSON.stringify(links));
  await shot('yt4-links');

  const candidates = [
    '/editing/profile',
    '/editing/links',
    '/editing/advanced',
    '/editing/about',
  ];
  for (const c of candidates) {
    await page.goto(base + c, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await wait(7000);
    const probe = await page.evaluate(() => ({
      eds: Array.from(document.querySelectorAll('[contenteditable="true"]')).length,
      hasDesc: /описание|description/i.test(document.body.innerText),
      inputs: Array.from(document.querySelectorAll('input[type="text"]')).map((i) => i.placeholder || i.name || '').filter(Boolean).slice(0, 10),
      body: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '),
    }));
    log(c, '->', JSON.stringify(probe));
    if (probe.hasDesc || probe.eds > 0) {
      await shot('yt4-found-' + c.replace(/\//g, '_'));
      // Fill description if visible
      if (/описание/i.test(probe.body)) {
        const ed = page.locator('[contenteditable="true"]:visible').first();
        if (await ed.count()) {
          await ed.click();
          await wait(800);
          await page.keyboard.press('Control+A');
          await page.keyboard.press('Delete');
          await page.keyboard.insertText(
            '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
          );
          log('DESC_TYPED_AT', c);
          await wait(1500);
          const save = page.getByRole('button', { name: /save|сохранить/i }).first();
          if (await save.count()) { await save.click({ timeout: 8000 }).catch(() => {}); log('SAVED'); }
          await wait(3000);
        }
      }
      break;
    }
  }
  await shot('yt4-end');
}
