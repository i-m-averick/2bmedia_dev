// YouTube v6: fill home-tab description on customization page, press Опубликовать.
export async function flow({ page, log, shot, wait }) {
  const base = 'https://studio.youtube.com/channel/UCQcPF6sMY8e-8yLRZafjx6A/editing/profile';
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(9000);
  const ed = page.locator('[contenteditable="true"]:visible').first();
  log('ED_COUNT:', await ed.count());
  if (await ed.count()) {
    await ed.click({ timeout: 8000 }).catch(() => log('ED_CLICK_MISS'));
    await wait(1200);
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(
      '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
    );
    log('DESC_TYPED');
    await wait(2000);
    const pub = page.locator('button').filter({ hasText: /опубликовать|publish/i }).first();
    log('PUB_COUNT:', await pub.count());
    if (await pub.count()) {
      await pub.click({ timeout: 8000 }).catch(() => log('PUB_CLICK_MISS'));
      log('PUB_CLICKED');
      await wait(4000);
    }
  }
  const fin = await page.evaluate(() => document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '));
  log('FIN:', fin);
  await shot('yt6-fin');
}
