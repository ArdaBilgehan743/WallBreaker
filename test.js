// test.js — Automated tester for Anti-Adblock Killer extension
// Launches Chrome with the extension loaded, visits known anti-adblock sites,
// and reports whether walls are visible or successfully removed.
//
// Run: node test.js

const { chromium } = require('playwright');
const path = require('path');

const EXTENSION_PATH = path.resolve(__dirname);

// Sites known for anti-adblock walls + what text/selector indicates the wall
const TEST_SITES = [
  // ─── International ─────────────────────────────────────────────────────────
  {
    name: 'Forbes',
    url: 'https://www.forbes.com/sites/digital-assets/2025/03/16/why-bitcoin-could-break-100k-again/',
    wallIndicators: [
      { type: 'text', value: 'we see you\'re using an ad blocker' },
      { type: 'selector', value: '[class*="zeph-ad-block"]' },
    ],
  },
  {
    name: 'Wired',
    url: 'https://www.wired.com/story/how-to-use-signal-encrypted-messaging/',
    wallIndicators: [
      { type: 'text', value: 'ad blocker' },
      { type: 'selector', value: '[class*="paywall"]' },
    ],
  },
  {
    name: 'Business Insider',
    url: 'https://www.businessinsider.com',
    wallIndicators: [
      { type: 'text', value: 'ad blocker' },
      { type: 'selector', value: '[class*="piano-"]' },
      { type: 'selector', value: '[class*="tp-modal"]' },
    ],
  },
  {
    name: 'The Atlantic',
    url: 'https://www.theatlantic.com/technology/',
    wallIndicators: [
      { type: 'text', value: 'ad blocker' },
      { type: 'selector', value: '[class*="paywall"]' },
    ],
  },
  {
    name: 'Tom\'s Guide',
    url: 'https://www.tomsguide.com',
    wallIndicators: [
      { type: 'text', value: 'ad blocker' },
      { type: 'selector', value: '[class*="adblock"]' },
    ],
  },

  // ─── Turkish news ──────────────────────────────────────────────────────────
  {
    name: 'HaberTürk',
    url: 'https://www.haberturk.com/son-dakika',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
    ],
  },
  {
    name: 'Sözcü',
    url: 'https://www.sozcu.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'selector', value: '[class*="adblock"]' },
    ],
  },
  {
    name: 'Milliyet',
    url: 'https://www.milliyet.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
    ],
  },
  {
    name: 'Hürriyet',
    url: 'https://www.hurriyet.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
      { type: 'selector', value: '[class*="adblock"]' },
    ],
  },
  {
    name: 'Sabah',
    url: 'https://www.sabah.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
    ],
  },
  {
    name: 'Akşam',
    url: 'https://www.aksam.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
    ],
  },
  {
    name: 'Posta',
    url: 'https://www.posta.com.tr',
    wallIndicators: [
      { type: 'text', value: 'reklam engelleyici' },
      { type: 'text', value: 'adblock' },
    ],
  },
];

// ─── Check if a wall is visible on the page ──────────────────────────────────
async function checkForWall(page, indicators) {
  for (const indicator of indicators) {
    if (indicator.type === 'selector') {
      try {
        const el = await page.$(indicator.selector);
        if (el) {
          const visible = await el.isVisible();
          if (visible) return { found: true, matched: indicator.value };
        }
      } catch (_) {}
    }

    if (indicator.type === 'text') {
      try {
        const bodyText = await page.evaluate(() =>
          document.body.innerText.toLowerCase()
        );
        if (bodyText.includes(indicator.value.toLowerCase())) {
          // Make sure the text is inside a visible overlay (fixed/absolute positioned)
          const hasOverlay = await page.evaluate((phrase) => {
            const els = [...document.querySelectorAll('div, section, aside')];
            return els.some((el) => {
              const text = (el.textContent || '').toLowerCase();
              if (!text.includes(phrase)) return false;
              const s = getComputedStyle(el);
              const z = parseInt(s.zIndex, 10);
              return (s.position === 'fixed' || s.position === 'absolute') && z > 100;
            });
          }, indicator.value);

          if (hasOverlay) return { found: true, matched: indicator.value };
        }
      } catch (_) {}
    }
  }
  return { found: false };
}

// ─── Main ────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n🔍 Anti-Adblock Killer — Automated Test\n');
  console.log(`Extension: ${EXTENSION_PATH}`);
  console.log(`Sites to test: ${TEST_SITES.length}\n`);
  console.log('─'.repeat(60));

  // Launch Chrome with our extension loaded (headed mode — extensions require it)
  const context = await chromium.launchPersistentContext('', {
    headless: false,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
      '--no-first-run',
      '--no-default-browser-check',
    ],
    viewport: { width: 1280, height: 800 },
  });

  const results = [];

  for (const site of TEST_SITES) {
    process.stdout.write(`Testing ${site.name} (${site.url}) ... `);
    const page = await context.newPage();

    try {
      await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      // Wait a bit for dynamic walls to appear and our extension to react
      await page.waitForTimeout(4000);

      const wallCheck = await checkForWall(page, site.wallIndicators);

      if (wallCheck.found) {
        console.log(`FAIL — wall still visible (matched: "${wallCheck.matched}")`);
        results.push({ site: site.name, status: 'FAIL', reason: wallCheck.matched });
      } else {
        console.log(`PASS — no wall detected`);
        results.push({ site: site.name, status: 'PASS' });
      }

      // Take a screenshot for review
      await page.screenshot({
        path: `test-${site.name.toLowerCase().replace(/[^a-z]/g, '-')}.png`,
        fullPage: false,
      });

    } catch (err) {
      console.log(`ERROR — ${err.message.split('\n')[0]}`);
      results.push({ site: site.name, status: 'ERROR', reason: err.message });
    }

    await page.close();
  }

  await context.close();

  // ─── Summary ────────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(60));
  console.log('RESULTS:\n');
  const pass = results.filter((r) => r.status === 'PASS').length;
  const fail = results.filter((r) => r.status === 'FAIL').length;
  const error = results.filter((r) => r.status === 'ERROR').length;

  results.forEach((r) => {
    const icon = r.status === 'PASS' ? '✓' : r.status === 'FAIL' ? '✗' : '!';
    const detail = r.reason ? ` (${r.reason})` : '';
    console.log(`  ${icon} ${r.site}: ${r.status}${detail}`);
  });

  console.log(`\nTotal: ${pass} passed, ${fail} failed, ${error} errors`);
  console.log('Screenshots saved for each site.\n');

  process.exit(fail > 0 || error > 0 ? 1 : 0);
})();
