// YouTube v8: scroll-into-view focus for description editor, then publish.
export async function flow({ page, log, wait, shot }) {
  const base = 'https://studio.youtube.com/channel/UCQcPF6sMY8e-8yLRZafjx6A/editing/profile';
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(11000);

  const ed = page.locator('[contenteditable="true"]:visible').first();
  await ed.scrollIntoViewIfNeeded().catch(() => {});
  await wait(1500);
  let focusOk = false;
  for (let i = 0; i < 3 && !focusOk; i++) {
    try {
      await ed.click({ timeout: 6000 });
      focusOk = await page.evaluate(() => {
        const a = document.activeElement;
        return !!(a && a.isContentEditable);
      });
      log('CLICK', i, 'FOCUS:', focusOk);
    } catch { log('CLICK_ERR', i); }
    await wait(1000);
  }
  if (!focusOk) {
    // force focus via JS
    focusOk = await page.evaluate(() => {
      const eds = document.querySelectorAll('[contenteditable="true"]');
      if (!eds.length) return false;
      eds[0].focus();
      return document.activeElement === eds[0];
    });
    log('JS_FOCUS:', focusOk);
  }
  await wait(800);
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(
    '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
  );
  await wait(2000);
  const cur = (await ed.innerText().catch(() => '')) || '';
  log('ED_TEXT:', cur.slice(0, 90));

  if (cur.length > 10) {
    const pub = page.locator('button').filter({ hasText: /опубликовать|publish/i }).first();
    await pub.scrollIntoViewIfNeeded().catch(() => {});
    await wait(500);
    const dis = await pub.isDisabled().catch(() => false);
    log('PUB_DISABLED:', dis);
    if (!dis) {
      await pub.click({ timeout: 8000 }).catch(async () => {
        log('PUB_FORCE');
        await pub.dispatchEvent('click').catch(() => {});
      });
      await wait(4000);
    }
    const pub2 = await page.evaluate(() => /опубликовано|published|изменения/i.test(document.body.innerText.slice(0, 2000)));
    log('PUB_CONFIRM:', pub2);
  }
  await page.goto('https://www.youtube.com/@2bmediaschool', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(9000);
  const desc = await page.evaluate(() => /2B Media School — школа/i.test(document.body.innerText));
  log('DESC_ON_PUBLIC:', desc);
  await shot('yt8-verify');
}
