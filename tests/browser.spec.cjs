const { test, expect } = require('@playwright/test');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
let server;
let baseURL;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8'
};

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const requested = pathname === '/' ? '/index.html' : pathname;
    const file = path.resolve(root, '.' + requested);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseURL = 'http://127.0.0.1:' + server.address().port;
});

test.afterAll(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
});

test('navigation, SIGNAL demo analysis, PHENOMENA dossier and EXOPLANETS search work in Chromium', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://api.spaceflightnewsapi.net/**', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ count: 2, results: [
      { title: 'Mission test: spacecraft reaches orbit', summary: 'Résumé de test.', url: 'https://example.com/article', image_url: '', news_site: 'Test Space', published_at: '2026-12-25T10:00:00Z' },
      { title: 'Second space story', summary: 'Deuxième résumé.', url: 'https://example.com/second', image_url: '', news_site: 'Test News', published_at: '2026-12-25T09:00:00Z' }
    ] })
  }));
  await page.goto(baseURL);

  await page.getByRole('button', { name: 'EXPLORE', exact: true }).click();
  await expect(page.locator('#explore')).toHaveClass(/active/);
  await expect(page.locator('#planet-selector button')).toHaveCount(9);
  await page.locator('#planet-selector button[data-body="mars"]').click();
  await expect(page.locator('#celestial-name')).toContainText('Mars');

  await page.getByRole('button', { name: 'TRACK', exact: true }).click();
  await expect(page.locator('#track')).toHaveClass(/active/);
  await expect(page.locator('#track')).toContainText('Voyager');

  await page.getByRole('button', { name: 'NEWS', exact: true }).click();
  await expect(page.locator('#news')).toHaveClass(/active/);
  await expect(page.locator('#news-featured')).toContainText('Mission test');
  await expect(page.locator('#news-list')).toContainText('Second space story');

  await page.getByRole('button', { name: 'PHENOMENA' }).click();
  await expect(page.locator('#phenomena')).toHaveClass(/active/);
  await page.locator('#phenomena-title').fill('Lumière observée');
  await page.locator('#phenomena-facts').fill('Une lumière blanche a été observée pendant plusieurs secondes.');
  await page.locator('#phenomena-assess').click();
  await expect(page.locator('#phenomena-report')).toContainText('Fiche créée');
  await expect(page.locator('#phenomena-export')).toBeEnabled();

  await page.getByRole('button', { name: 'EXOPLANETS' }).click();
  await page.route('https://exoplanetarchive.ipac.caltech.edu/**', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([{ pl_name: 'TRAPPIST-1 b', hostname: 'TRAPPIST-1', pl_orbper: 1.51, pl_rade: 1.1, disc_year: 2017 }])
  }));
  await page.locator('#exo-query').fill('TRAPPIST-1');
  await page.locator('#exo-search').click();
  await expect(page.locator('#exo-results')).toContainText('TRAPPIST-1 b');

  await page.getByRole('button', { name: 'SIGNAL' }).click();
  await page.locator('#demo-button').click();
  await expect(page.locator('#analyze-button')).toBeEnabled();
  await page.locator('#analyze-button').click();
  await expect(page.locator('#results')).toBeVisible();
  await expect(page.locator('#analysis-state')).toContainText('ANALYSE TERMINÉE');
  await expect(page.locator('#investigation-dossier')).toBeVisible();

  expect(pageErrors).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
