// YouTube: fill channel About (description + link), save.
export async function flow({ page, log, shot, wait, until }) {
  await page.goto('https://studio.youtube.com/channel/about', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await until(async () => page.evaluate(() => document.readyState === 'complete') && true, { ms: 15000, what: 'studio load' });
  await wait(7000);
  log('URL:', page.url());

  const probe = await page.evaluate(() => {
    const eds = Array.from(document.querySelectorAll('[contenteditable="true"]')).map((el, i) => ({
      i,
      near: (el.closest('[class*="style-scope"], section, div[class*="card"]')?.textContent || '').slice(0, 90).replace(/\s+/g, ' ').trim(),
      len: el.textContent.trim().length,
    }));
    const btns = Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter((t) => t && t.length < 50).slice(0, 40);
    return { eds, btns, hasDesc: /add a description|добавьте описание/i.test(document.body.innerText), hasLinks: /add a link|add link|добавить ссыл/i.test(document.body.innerText) };
  });
  log('PROBE:', JSON.stringify(probe, null, 1));
  await shot('yt-about-probe');

  // Description: if "Add a description" placeholder visible, click it.
  if (probe.hasDesc) {
    const add = page.getByText(/add a description|добавьте описание/i).first();
    if (await add.count()) await add.click({ timeout: 8000 }).catch(() => {});
    await wait(2500);
  }
  const desc = page.locator('[contenteditable="true"]:visible').first();
  if (await desc.count()) {
    const cur = (await desc.innerText() || '').trim();
    if (!/2B Media School/i.test(cur)) {
      await desc.click();
      await wait(800);
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      const text =
        '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.';
      await page.keyboard.insertText(text);
      await wait(1500);
      const save = page.getByRole('button', { name: /save|сохранить/i }).first();
      if (await save.count()) {
        await save.click({ timeout: 6000 }).catch(() => {});
        log('DESC_SAVE_CLICKED');
      }
      await wait(3000);
    }
  } else {
    log('NO_DESC_EDITOR');
  }

  // Link step skipped: no public domain yet (APP_URL/DOMAIN empty) - add later.
  const done = await page.evaluate(() => document.body.innerText.match(/2B Media School\s*—/)?.[0]?.slice(0, 60) || 'desc-missing');
  log('RESULT:', done);
  await shot('yt-about-done');
}
