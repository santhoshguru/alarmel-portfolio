import { test, expect } from '@playwright/test';
import tracks from '../src/tracks.json' with { type: 'json' };

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole page is readable, and the contact details stay hidden', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Alarmel Mangai, Tamil voice artist');
    const text = await page.locator('#root').textContent();
    for (const t of tracks) expect(text).toContain(t.title);
    expect(text).toContain('Indian banking');
    expect(text).toContain('Direction and correspondence can be in English or Tamil');

    const html = await (await request.get('/')).text();
    expect(html).not.toContain('@gmail.com');
    expect(html).not.toContain('wa.me');
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
  });
});

test('the browser takes over the built HTML without errors', async ({ page }) => {
  const problems = [];
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', e => problems.push(e.message));
  page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('#contact a[href^="mailto:"]')).toBeVisible();
  await page.locator('.saree-play').click();
  await expect(page.locator('.saree-play')).toHaveAttribute('aria-label', /^Pause/);
  expect(problems).toEqual([]);
});
