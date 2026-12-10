// TikTok v8: check login state after Google OAuth popup closed; finish profile setup.
export async function flow({ page, log, wait, shotP }) {
  const p = page;
  await p.goto('https://www.tiktok.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await wait(8000);
  const st = await p.evaluate(() => ({
    url: location.href,
    hasLogin: /Войти/.test(document.body.innerText),
    body: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '),
  }));
  log('STATE:', JSON.stringify(st));
  await shotP(p, 'tk8-t0');

  if (st.hasLogin) {
    // Repeat Google (consent already granted, should pass fast)
    const g = p.getByText(/Продолжить с Google|Continue with Google/i).first();
    if (await g.count()) {
      log('RETRY_GOOGLE');
      const pop = p.context().waitForEvent('page', { timeout: 3000 }).catch(() => null);
      await g.click({ timeout: 8000 }).catch(() => {});
      const np = await pop;
      if (np) {
        try {
          await np.waitForLoadState('domcontentloaded', { timeout: 20000 });
          await np.waitForTimeout(8000);
          const acct = np.locator('text=2bmediagroupteam@gmail.com').first();
          if (await acct.count()) { await acct.click({ timeout: 8000 }).catch(() => {}); await np.waitForTimeout(9000); }
          const cont = np.getByRole('button', { name: /продолжить|continue/i }).first();
          if (await cont.count()) { await cont.click({ timeout: 6000 }).catch(() => {}); await np.waitForTimeout(9000); }
        } catch { log('POPUP_CLOSED (expected after form_post)'); }
      }
      await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await wait(8000);
    }
    log('STILL_NOT_LOGGED_IN');
    await shotP(p, 'tk8-fail');
    return;
  }

  // Logged in: username / onboarding steps may follow
  const bodyNow = await p.evaluate(() => document.body.innerText.slice(0, 500).replace(/\n+/g, ' | '));
  log('AFTER_LOGIN:', bodyNow);

  // Handle / profile setup via profile page
  await p.goto('https://www.tiktok.com/@2bmediaschool', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await wait(6000);
  const st2 = await p.evaluate(() => ({
    url: location.href,
    notFound: /не найден|not found|does not exist/i.test(document.body.innerText.slice(0, 400)),
    body: document.body.innerText.slice(0, 400).replace(/\n+/g, ' | '),
  }));
  log('PROFILE:', JSON.stringify(st2));
  await shotP(p, 'tk8-profile');

  if (!st2.notFound) {
    // Set display name + bio via Edit profile
    const edit = p.locator('button').filter({ hasText: /edit profile|редактировать|изменить/i }).first();
    if (await edit.count()) {
      await edit.click({ timeout: 6000 }).catch(() => {});
      await wait(3000);
      const nameInp = p.locator('input[type="text"]:visible').first();
      if (await nameInp.count()) {
        const ph = (await nameInp.getAttribute('placeholder')) || '';
        if (/имя|name/i.test(ph)) { await nameInp.fill('2B Media School'); log('NAME_SET'); }
      }
      const bio = p.locator('textarea:visible').first();
      if (await bio.count()) {
        await bio.fill('Онлайн-школа медиапроизводства: видеомонтаж, SMM, дизайн, 3D. Практика на реальных проектах. Доступно всем, онлайн.').catch(() => {});
        log('BIO_SET');
      }
      await wait(1500);
      const save = p.locator('button').filter({ hasText: /сохранить|save/i }).first();
      if (await save.count()) { await save.click({ timeout: 6000 }).catch(() => {}); log('PROFILE_SAVED'); await wait(4000); }
    }
  }

  // Professional mode switch via settings (web)
  await p.goto('https://www.tiktok.com/settings', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await wait(5000);
  const st3 = await p.evaluate(() => ({ url: location.href, body: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | ') }));
  log('SETTINGS:', JSON.stringify(st3));
  await shotP(p, 'tk8-settings');
}
