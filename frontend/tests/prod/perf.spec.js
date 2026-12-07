import { expect, test } from '@playwright/test';

// Mid-tier mobile: a 4x slower CPU and a "Fast 4G" connection. Desktop: no throttling.
const PROFILES = {
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    cpu: 4,
    network: {
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    },
  },
  desktop: { viewport: { width: 1280, height: 800 }, isMobile: false, cpu: 1, network: null },
};

async function measure(browser, { profile, scheme }) {
  const settings = PROFILES[profile];
  const context = await browser.newContext({
    viewport: settings.viewport,
    isMobile: settings.isMobile,
    hasTouch: settings.isMobile,
    colorScheme: scheme,
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.localStorage.setItem('km-lang', 'en');
    window.__perf = { lcp: 0, lcpTag: '', cls: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__perf.lcp = entry.startTime;
        window.__perf.lcpTag = entry.element?.tagName ?? '';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.__perf.cls += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const cdp = await context.newCDPSession(page);
  if (settings.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: settings.cpu });
  if (settings.network) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, ...settings.network });
  }
  await page.goto('/', { waitUntil: 'load' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForTimeout(5000);
  const atLoad = await page.evaluate(() => ({ ...window.__perf }));
  // Scroll the whole page, as a reader would, so shifts caused by lazy content are counted too.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1000);
  const afterScroll = await page.evaluate(() => ({ ...window.__perf }));
  await context.close();
  return { lcp: atLoad.lcp, lcpTag: atLoad.lcpTag, clsLoad: atLoad.cls, cls: afterScroll.cls };
}

/** Largest Contentful Paint budget in ms. See decisions.md. */
const LCP_BUDGET_MS = 2500;
const RUNS = 3;
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

for (const profile of Object.keys(PROFILES)) {
  for (const scheme of ['light', 'dark']) {
    test(`landing ${profile} ${scheme}: median LCP of ${RUNS} runs within budget, CLS at most 0.1`, async ({
      browser,
    }, testInfo) => {
      test.setTimeout(240_000);
      const results = [];
      for (let run = 0; run < RUNS; run += 1)
        results.push(await measure(browser, { profile, scheme }));
      const lcps = results.map((r) => r.lcp);
      const cls = Math.max(...results.map((r) => r.cls));
      const line = `PERF ${profile} ${scheme}: median LCP ${(median(lcps) / 1000).toFixed(2)} s (runs ${lcps.map((v) => (v / 1000).toFixed(2)).join(', ')}), worst CLS ${cls.toFixed(4)}`;
      console.log(line);
      testInfo.annotations.push({ type: 'perf', description: line });
      expect(cls).toBeLessThanOrEqual(0.1);
      expect(median(lcps)).toBeGreaterThan(0);
      expect(median(lcps)).toBeLessThanOrEqual(LCP_BUDGET_MS);
    });
  }
}
