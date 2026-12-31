// Runs after `vite build`. Writes the whole page into dist/index.html, so search
// engines and AI assistants that don't run JavaScript can read it. The browser
// then picks up the same HTML and makes it interactive (see src/main.jsx).
//
// Anything behind useMounted() is left out on purpose: the email address and
// phone number (to avoid scrapers) and the testimonials.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const PAGE = 'dist/index.html';
const SITE = 'https://alarmel.stream/';
const PERSON = { '@id': `${SITE}#person` };

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
const { TRACKS } = await vite.ssrLoadModule('/src/data.jsx');
const { FAQS } = await vite.ssrLoadModule('/src/faqs.js');
const body = renderToString(createElement(App));
await vite.close();

const isoDuration = (d) => {
  const [m, s] = d.split(':').map(Number);
  return `PT${m}M${s}S`;
};

const data = [
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${SITE}#recordings`,
    name: 'Tamil voice recordings by Alarmel Mangai',
    numberOfItems: TRACKS.length,
    itemListElement: TRACKS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'AudioObject',
        name: t.title,
        description: t.description,
        genre: t.category,
        inLanguage: 'ta',
        contentUrl: SITE + t.audioUrl,
        encodingFormat: 'audio/mpeg',
        ...(t.duration && { duration: isoDuration(t.duration) }),
        contributor: PERSON,
      },
    })),
  },
];

// The two typefaces at the top of the page, fetched before the stylesheet asks for them.
const fonts = readdirSync('dist/assets').filter(f => /^(rozha-one-latin-400|hind-madurai-latin-500)-normal-.*\.woff2$/.test(f));
if (fonts.length !== 2) throw new Error(`[prerender] expected 2 fonts to preload, found ${fonts.length}`);

const head = [
  ...fonts.map(f => `<link rel="preload" as="font" type="font/woff2" href="./assets/${f}" crossorigin>`),
  ...data.map(d => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`),
].join('\n');

// The stylesheet is small, so it goes into the page: phones can draw it one request sooner.
const inlineCss = (_, file) => {
  const css = readFileSync(`dist/assets/${file}`, 'utf8').replace(/url\((?:\.\/)?(?!data:|["'])/g, 'url(./assets/');
  return `<style>${css}</style>`;
};
const linkTag = /<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+\.css)">/;

const html = readFileSync(PAGE, 'utf8');
if (!linkTag.test(html)) throw new Error(`[prerender] stylesheet link not found in ${PAGE}`);
const slot = '<div id="root"></div>';
if (!html.includes(slot)) throw new Error(`[prerender] ${slot} not found in ${PAGE}`);
writeFileSync(PAGE, html.replace(linkTag, inlineCss).replace('</head>', () => `${head}\n</head>`).replace(slot, () => `<div id="root">${body}</div>`));
console.log(`[prerender] wrote the page and ${TRACKS.length} recordings into ${PAGE}`);
