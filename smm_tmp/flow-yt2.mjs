// YouTube: finish onboarding, then fill channel About description.
export async function flow({ page, log, shot, wait, shotP }) {
  await page.goto('https://studio.youtube.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  log('URL:', page.url());

  for (let i = 0; i < 4; i++) {
    const btns = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button'))
        .map((b) => (b.textContent || '').trim())
        .filter((t) => t && t.length < 40)
    );
    const adv = btns.find((t) => /далее|пропустить|done|skip/i.test(t));
    if (!adv) break;
    log('ONBOARDING_ADV:', adv);
    await page.getByRole('button', { name: new RegExp(adv, 'i') }).first().click({ timeout: 6000 }).catch(() => {});
    await wait(5000);
  }
  log('URL_AFTER_ADV:', page.url());
  await shot('yt2-after-adv');

  await page.goto('https://studio.youtube.com/channel/about', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  log('ABOUT_URL:', page.url());
  const probe = await page.evaluate(() => ({
    eds: Array.from(document.querySelectorAll('[contenteditable="true"]')).length,
    hasDesc: /add a description|добавьте описание/i.test(document.body.innerText),
    txt: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '),
  }));
  log('ABOUT_PROBE:', JSON.stringify(probe));
  await shot('yt2-about');

  if (probe.hasDesc) {
    const add = page.getByText(/add a description|добавьте описание/i).first();
    if (await add.count()) await add.click({ timeout: 6000 }).catch(() => {});
    await wait(2000);
  }
  if (probe.eds) {
    const desc = page.locator('[contenteditable="true"]:visible').first();
    if (await desc.count()) {
      await desc.click();
      await wait(800);
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      const text =
        '2B Media School — онлайн-школа медиапроизводства. Курсы: видеомонтаж, SMM, графический дизайн, 3D и продюсирование. Практика на реальных проектах, портфолио после обучения. Обучение онлайн, доступно всем.';
      await page.keyboard.insertText(text);
      await wait(1500);
      const save = page.getByRole('button', { name: /save|сохранить/i }).first();
      if (await save.count()) { await save.click({ timeout: 6000 }).catch(() => {}); log('DESC_SAVED'); }
      await wait(3000);
    }
  }
  const done = await page.evaluate(() => /2B Media School/.test(document.body.innerText));
  log('DESC_PRESENT:', done);
  await shot('yt2-done');
}
