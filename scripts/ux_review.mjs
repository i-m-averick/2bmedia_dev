import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const CHROMIUM_PATH =
  process.env.CHROMIUM_PATH ||
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
const REVIEWS_DIR = path.resolve(process.env.UX_REVIEW_DIR || path.join(os.tmpdir(), '2b-ux-review'));
const SHOTS_DIR = path.join(REVIEWS_DIR, 'screenshots');

fs.mkdirSync(SHOTS_DIR, { recursive: true });

const ROUTES = [
  { key: 'home_ro_root', path: '/' },
  { key: 'home_en', path: '/en' },
  { key: 'home_ru', path: '/ru' },
  { key: 'course_detail', path: '/ro/courses/video-production-directing' },
  { key: 'news_list', path: '/ro/news' },
  { key: 'news_detail', path: '/ro/news/openai-gpt-5-announcement-multimodal-reasoning' },
  { key: 'legal_privacy', path: '/ro/legal/privacy-policy' },
  { key: 'admin', path: '/admin' },
];

const VIEWPORTS = [
  { name: 'mobile_375', width: 375, height: 812 },
  { name: 'tablet_768', width: 768, height: 1024 },
  { name: 'desktop_1440', width: 1440, height: 900 },
];

const behaviorLog = [];
const blockingIssues = [];
let screenshotsCount = 0;

function shotPath(pageKey, viewport, state) {
  const dir = path.join(SHOTS_DIR, pageKey);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${viewport}__${state}.png`);
}

async function run() {
  // Resolve the news-detail fixture slug from the live API: seeded news may
  // all be drafts (neutralised content), in which case the previously
  // hardcoded slug silently rendered the 404 page and tested nothing.
  try {
    const res = await fetch(`${BASE_URL}/api/public/news`);
    const data = await res.json();
    const slug = data.news?.[0]?.slug;
    const idx = ROUTES.findIndex((r) => r.key === 'news_detail');
    if (idx >= 0) {
      if (slug) {
        ROUTES[idx] = { ...ROUTES[idx], path: `/ro/news/${slug}` };
      } else {
        ROUTES.splice(idx, 1);
      }
    }
  } catch {
    // Keep the static fixture when the API is unreachable.
  }

  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROMIUM_PATH) ? CHROMIUM_PATH : undefined,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    // 1. Capture all routes across all 3 viewports + bounding-box clip check + mobile menu states
    for (const route of ROUTES) {
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        const page = await context.newPage();
        const consoleErrors = [];
        const networkErrors = [];

        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => consoleErrors.push(err.message));
        page.on('response', (res) => {
          if (res.status() >= 400 && !res.url().includes('/api/public/leads')) {
            networkErrors.push(`${res.status()} ${res.url()}`);
          }
        });

        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle' });

        // Verify root "/" does not redirect to "/ro"
        if (route.key === 'home_ro_root') {
          const finalPath = new URL(page.url()).pathname;
          if (finalPath !== '/') {
            blockingIssues.push(`Expected root "/" to stay at "/" without redirect, got "${finalPath}"`);
          }
        }

        // For home routes, allow the 2.3s white-icon sequence to complete so logo entrance settles cleanly
        if (route.key.startsWith('home_')) {
          await page.waitForTimeout(3000);
        } else {
          await page.waitForTimeout(250);
        }

        const defaultShot = shotPath(route.key, vp.name, 'default');
        await page.screenshot({ path: defaultShot });
        screenshotsCount++;

        const layoutCheck = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const docOverflow = document.documentElement.scrollWidth > vw;
          const clippedElements = [];
          const nodes = document.querySelectorAll('h1, h2, h3, p, a, button, label');
          for (const el of nodes) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.right > vw + 1.5 || rect.left < -1.5) {
              clippedElements.push({
                tag: el.tagName,
                text: (el.textContent || '').trim().slice(0, 45),
                left: Math.round(rect.left),
                right: Math.round(rect.right),
                vw,
              });
            }
            if (el.tagName === 'H1' || el.tagName === 'H2') {
              if (el.scrollWidth > el.clientWidth + 2) {
                clippedElements.push({
                  tag: el.tagName,
                  text: (el.textContent || '').trim().slice(0, 45),
                  scrollW: el.scrollWidth,
                  clientW: el.clientWidth,
                });
              }
            }
          }
          return { docOverflow, clippedElements };
        });

        if (layoutCheck.docOverflow) {
          blockingIssues.push(`Horizontal overflow detected on ${route.key} (${vp.name})`);
        }
        if (layoutCheck.clippedElements.length > 0) {
          blockingIssues.push(
            `Bounding-box overflow on ${route.key} (${vp.name}): ${JSON.stringify(layoutCheck.clippedElements.slice(0, 3))}`
          );
        }

        if (route.key !== 'admin') {
          const headerMetrics = await page.evaluate(() => {
            const headerLogo = document.querySelector('header svg[viewBox="0 0 1066 1066"]');
            const headerSocials = document.querySelectorAll('header div[aria-label="Social media"] a');
            const footerSocials = document.querySelectorAll('footer a[aria-label]');
            return {
              hasLogo: Boolean(headerLogo && headerLogo.getBoundingClientRect().width > 20),
              headerSocialCount: headerSocials.length,
              footerSocialCount: footerSocials.length,
            };
          });
          if (!headerMetrics.hasLogo) {
            blockingIssues.push(`Header SVG logo missing or collapsed on ${route.key} (${vp.name})`);
          }
          if (vp.name !== 'mobile_375' && headerMetrics.headerSocialCount < 4) {
            blockingIssues.push(`Expected 4 social links in header (${vp.name}), got ${headerMetrics.headerSocialCount}`);
          }
          if (headerMetrics.footerSocialCount < 4) {
            blockingIssues.push(`Expected social links in footer (${vp.name}), got ${headerMetrics.footerSocialCount}`);
          }
        }

        if (consoleErrors.length > 0) {
          blockingIssues.push(`Console errors on ${route.key} (${vp.name}): ${consoleErrors.join('; ')}`);
        }
        if (networkErrors.length > 0) {
          blockingIssues.push(`Network 4xx/5xx on ${route.key} (${vp.name}): ${networkErrors.join('; ')}`);
        }

        behaviorLog.push({
          action: 'visit_route_default',
          page: route.key,
          viewport: vp.name,
          result:
            layoutCheck.docOverflow ||
            layoutCheck.clippedElements.length ||
            consoleErrors.length ||
            networkErrors.length
              ? 'fail'
              : 'pass',
          screenshot_ref: defaultShot,
          console_errors: consoleErrors,
          network_errors: networkErrors,
        });

        if (vp.name === 'mobile_375' && route.key !== 'admin') {
          const openBtn = page.locator('header button[aria-controls="mobile-nav-drawer"]');
          if ((await openBtn.count()) > 0) {
            await openBtn.click();
            await page.waitForTimeout(200);
            const openShot = shotPath(route.key, vp.name, 'menu_open');
            await page.screenshot({ path: openShot });
            screenshotsCount++;

            await page.keyboard.press('Tab');
            const insideDrawer = await page.evaluate(() =>
              Boolean(document.getElementById('mobile-nav-drawer')?.contains(document.activeElement))
            );
            await page.keyboard.press('Escape');
            await page.waitForTimeout(200);

            const closedShot = shotPath(route.key, vp.name, 'menu_closed');
            await page.screenshot({ path: closedShot });
            screenshotsCount++;

            behaviorLog.push({
              action: 'mobile_menu_open_close_focus_trap',
              page: route.key,
              viewport: vp.name,
              result: insideDrawer ? 'pass' : 'fail',
              screenshot_ref: openShot,
              console_errors: [],
              network_errors: [],
            });
            if (!insideDrawer) {
              blockingIssues.push(`Mobile focus trap failed on ${route.key}`);
            }
          }
        }

        await context.close();
      }
    }

    // 2. Deep interactive behavior simulation on Mobile & Desktop (/)
    for (const vp of [VIEWPORTS[0], VIEWPORTS[2]]) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

      const cookieBannerShot = shotPath('home_ro_root', vp.name, 'cookie_banner');
      await page.screenshot({ path: cookieBannerShot });
      screenshotsCount++;

      const rejectBtn = page.locator('div[role="dialog"] button', { hasText: /Doar necesare/i });
      await rejectBtn.click();
      await page.waitForTimeout(200);
      behaviorLog.push({
        action: 'cookie_banner_reject',
        page: 'home_ro_root',
        viewport: vp.name,
        result: 'pass',
        screenshot_ref: cookieBannerShot,
        console_errors: [],
        network_errors: [],
      });

      await page.locator('#courses').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const brokenAvatars = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('#courses img, #teachers img'));
        return imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'));
      });
      if (brokenAvatars.length > 0) {
        blockingIssues.push(`Broken course/teacher images (${vp.name}): ${brokenAvatars.join(', ')}`);
      }

      const faqBtn = page.locator('#faq button[aria-expanded]').nth(1);
      await faqBtn.scrollIntoViewIfNeeded();
      await faqBtn.click();
      await page.waitForTimeout(150);
      await faqBtn.click();
      await page.waitForTimeout(150);

      const formEl = page.locator('#form form');
      await formEl.scrollIntoViewIfNeeded();
      await formEl.locator('button[type="submit"]').click();
      await page.waitForTimeout(200);
      const errCount = await formEl.locator('[aria-invalid="true"]').count();
      if (errCount < 4) {
        blockingIssues.push(`Expected >= 4 invalid required fields on empty submit (${vp.name}), got ${errCount}`);
      }

      await page.goto(`${BASE_URL}/ro/courses/video-production-directing`, { waitUntil: 'networkidle' });
      if (vp.name === 'desktop_1440') {
        await page.locator('header button[aria-label^="Language switcher"]').click();
        await page.waitForTimeout(150);
        await page.locator('header [role="listbox"] button', { hasText: /English/i }).click();
        await page.waitForTimeout(250);
        const preserved = page.url().includes('/en/courses/video-production-directing');
        if (!preserved) {
          blockingIssues.push(`Language dropdown switch failed to preserve course detail route: ${page.url()}`);
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  const verdict = {
    pass: blockingIssues.length === 0,
    blocking_issues: blockingIssues,
    screenshots_count: screenshotsCount,
    behavior_actions_count: behaviorLog.length,
    output_dir: REVIEWS_DIR,
    verified_at: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(REVIEWS_DIR, 'behavior-log.json'), JSON.stringify(behaviorLog, null, 2));
  fs.writeFileSync(path.join(REVIEWS_DIR, 'verdict.json'), JSON.stringify(verdict, null, 2));
  console.log(JSON.stringify(verdict, null, 2));

  if (!verdict.pass) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
