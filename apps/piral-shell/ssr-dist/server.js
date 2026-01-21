"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = tslib_1.__importDefault(require("express"));
const path_1 = tslib_1.__importDefault(require("path"));
const fs_1 = tslib_1.__importDefault(require("fs"));
const React = tslib_1.__importStar(require("react"));
const server_1 = require("react-dom/server");
const SsrShell_1 = require("./SsrShell");
const PORT = Number(process.env.PORT || 1234);
const DIST_BASE_DIR = path_1.default.resolve(__dirname, '..', 'dist');
const RELEASE_DIR = path_1.default.join(DIST_BASE_DIR, 'release');
const DIST_DIR = fs_1.default.existsSync(RELEASE_DIR) ? RELEASE_DIR : DIST_BASE_DIR;
const INDEX_HTML = path_1.default.join(DIST_DIR, 'index.html');
const PILET_FEED_URL = process.env.PILET_FEED_URL ||
    process.env.PIRAL_FEED_URL ||
    'http://localhost:9000/api/v1/pilet';
function readIndexHtml() {
    return fs_1.default.readFileSync(INDEX_HTML, 'utf8');
}
function injectAppHtml(indexHtml, appHtml) {
    // dist/index.html contains: <div id="app"></div>
    return indexHtml.replace('<div id="app"></div>', `<div id="app">${appHtml}</div>`);
}
function injectFeedUrl(indexHtml, feedUrl) {
    const safe = JSON.stringify(String(feedUrl || ''));
    const snippet = `<script>window.__PILET_FEED_URL__=${safe};</script>`;
    if (indexHtml.includes('<head>')) {
        return indexHtml.replace('<head>', `<head>${snippet}`);
    }
    return indexHtml.replace('</head>', `${snippet}</head>`);
}
const app = (0, express_1.default)();
// Serve the Piral shell build assets (js/css/maps), but do NOT serve index.html here
// (we want all HTML requests to go through SSR so we can inject markup + feed URL).
app.use(express_1.default.static(DIST_DIR, { fallthrough: true, index: false }));
// SSR for any route, then client-side Piral takes over after JS loads
app.get('*', (req, res) => {
    try {
        const indexHtml = injectFeedUrl(readIndexHtml(), PILET_FEED_URL);
        const appHtml = (0, server_1.renderToString)(React.createElement(SsrShell_1.SsrShell, { path: req.originalUrl }));
        const html = injectAppHtml(indexHtml, appHtml);
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        res.status(200).send(html);
    }
    catch (e) {
        res.status(500).send(`SSR error: ${String((e === null || e === void 0 ? void 0 : e.message) || e)}`);
    }
});
app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[piral-shell-ssr] listening on http://localhost:${PORT}`);
});
//# sourceMappingURL=server.js.map