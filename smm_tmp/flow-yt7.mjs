// YouTube v7: robustly ensure description is set + published on customization page.
export async function flow({ page, log, wait, shot }) {
  const base = 'https://studio.youtube.com/channel/UCQcPF6sMY8e-8yLRZafjx6A/editing/profile';
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(10000);

  const ed = page.locator('[contenteditable="true"]:visible').first();
  log('ED_COUNT:', await ed.count());
  if (await ed.count()) {
    // focus robustly
    await ed.click({ timeout: 8000 }).catch(() => log('ED_CLICK_MISS'));
    await wait(1500);
    await page.keyboard.press('Control+A');
    await wait(300);
    await page.keyboard.press('Delete');
    await wait(300);
    await page.keyboard.insertText(
      '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.'
    );
    await wait(2000);
    const cur = (await ed.innerText().catch(() => '')) || '';
    log('ED_TEXT_NOW:', cur.slice(0, 80));

    // publish: try normal click, then forced dispatch
    const pub = page.locator('button').filter({ hasText: /опубликовать|publish/i }).first();
    log('PUB_COUNT:', await pub.count());
    let done = false;
    if (await pub.count()) {
      const dis = await pub.isDisabled().catch(() => false);
      log('PUB_DISABLED:', dis);
      if (!dis) {
        await pub.click({ timeout: 8000 }).then(() => { done = true; log('PUB_CLICKED'); }).catch(async () => {
          log('PUB_FORCE');
          await pub.dispatchEvent('click').catch(() => {});
          done = true;
        });
      } else {
        await pub.click({ force: true, timeout: 8000 }).catch(() => {});
        done = true;
      }
      await wait(4000);
    }
    log('PUB_DONE:', done);
  }
  // Verify on the public channel
  await page.goto('https://www.youtube.com/@2bmediaschool', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  const pub2 = await page.evaluate(() => /2B Media School — школа/i.test(document.body.innerText));
  log('DESC_ON_PUBLIC:', pub2);
  await shot('yt7-verify');
}
