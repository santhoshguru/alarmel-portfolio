// Makes the 1200x630 picture shown when someone shares the site's link.
// It opens the built site and rearranges the real hero, so the picture always
// matches the design. Needs Google Chrome.
//
//   npm run build && node scripts/make-og.mjs
//
// If you change the picture, give OUT a new number and update index.html:
// WhatsApp, LinkedIn and others keep showing the old picture for an old address.

import { chromium } from '@playwright/test';
import { preview } from 'vite';

const OUT = 'public/assets/og-image-2.jpg';

const css = `
  nav, .saree-band, #top ~ *, footer, #top > .zari { display: none !important; }
  .saree-hero { height: 420px; padding: 0 56px; grid-template-columns: 520px 1fr; gap: 0; align-items: start; overflow: hidden; }
  .saree-words { padding: 62px 0 0; }
  .saree-words h1 .display { font-size: 116px; }
  .saree-who { display: none; }
  .saree-words p { margin-top: 30px; font-size: 32px; font-weight: 600; line-height: 1.3; }
  .saree-hero img { width: 500px; margin: 14px 62px 0 0; }
  .saree-weave { border-top: 10px solid #E9B949; }
  .saree-weave button { height: 140px; }
  .saree-weave button:nth-child(n + 25) { display: none; }
`;

const server = await preview({ preview: { port: 4190, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('http://localhost:4190/', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: css });
  await page.evaluate(async () => {
    document.querySelector('.saree-words p').innerHTML = 'Alarmel Mangai<br>Tamil voice artist, Chennai';
    await document.fonts.ready;
  });
  await page.screenshot({ path: OUT, type: 'jpeg', quality: 88 });
  console.log(`[make-og] wrote ${OUT}`);
} finally {
  await browser.close();
  await new Promise((done) => server.httpServer.close(done));
}
process.exit(0);
