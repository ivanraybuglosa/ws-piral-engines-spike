import express from 'express';
import path from 'path';
import fs from 'fs';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { SsrShell } from './SsrShell';

const PORT = Number(process.env.PORT || 1234);
const DIST_BASE_DIR = path.resolve(__dirname, '..', 'dist');
const RELEASE_DIR = path.join(DIST_BASE_DIR, 'release');
const DIST_DIR = fs.existsSync(RELEASE_DIR) ? RELEASE_DIR : DIST_BASE_DIR;
const INDEX_HTML = path.join(DIST_DIR, 'index.html');
const PILET_FEED_URL =
  process.env.PILET_FEED_URL ||
  process.env.PIRAL_FEED_URL ||
  'http://localhost:9000/api/v1/pilet';

function readIndexHtml() {
  return fs.readFileSync(INDEX_HTML, 'utf8');
}

function injectAppHtml(indexHtml: string, appHtml: string) {
  // dist/index.html contains: <div id="app"></div>
  return indexHtml.replace('<div id="app"></div>', `<div id="app">${appHtml}</div>`);
}

function injectFeedUrl(indexHtml: string, feedUrl: string) {
  const safe = JSON.stringify(String(feedUrl || ''));
  const snippet = `<script>window.__PILET_FEED_URL__=${safe};</script>`;
  if (indexHtml.includes('<head>')) {
    return indexHtml.replace('<head>', `<head>${snippet}`);
  }
  return indexHtml.replace('</head>', `${snippet}</head>`);
}

const app = express();

// Serve the Piral shell build assets (js/css/maps), but do NOT serve index.html here
// (we want all HTML requests to go through SSR so we can inject markup + feed URL).
app.use(express.static(DIST_DIR, { fallthrough: true, index: false }));

// SSR for any route, then client-side Piral takes over after JS loads
app.get('*', (req, res) => {
  try {
    const indexHtml = injectFeedUrl(readIndexHtml(), PILET_FEED_URL);
    const appHtml = renderToString(React.createElement(SsrShell, { path: req.originalUrl }));
    const html = injectAppHtml(indexHtml, appHtml);

    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.status(200).send(html);
  } catch (e: any) {
    res.status(500).send(`SSR error: ${String(e?.message || e)}`);
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[piral-shell-ssr] listening on http://localhost:${PORT}`);
});

