const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const PILETS_DIR = path.join(ROOT, 'apps', 'pilets');
const PORT = Number(process.env.PORT || 9000);

function readPiletHeader(distIndexPath) {
  try {
    // The pilet header is in the first couple of hundred bytes, e.g.
    // //@pilet v:2(webpackChunkpr_new_hires,{})
    const head = fs.readFileSync(distIndexPath, 'utf8').slice(0, 512);
    const m = head.match(/\/\/@pilet\s+v:\d+\(([^,]+),(\{[\s\S]*?\})\)/);
    if (!m) {
      return { requireRef: undefined, dependencies: {} };
    }
    const requireRef = String(m[1] || '').trim();
    const depsRaw = m[2] || '{}';
    let dependencies = {};
    try {
      dependencies = JSON.parse(depsRaw);
    } catch {
      dependencies = {};
    }
    return { requireRef: requireRef || undefined, dependencies: dependencies || {} };
  } catch {
    return { requireRef: undefined, dependencies: {} };
  }
}

function json(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('access-control-allow-origin', '*');
  res.end(JSON.stringify(body));
}

function text(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.setHeader('access-control-allow-origin', '*');
  res.end(body);
}

function withCors(res) {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-methods', 'GET,OPTIONS');
  res.setHeader('access-control-allow-headers', '*');
}

function safeReadJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function listPilets() {
  let entries = [];
  try {
    entries = fs.readdirSync(PILETS_DIR, { withFileTypes: true });
  } catch {
    return [];
  }

  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .map((dirName) => {
      const pkg = safeReadJson(path.join(PILETS_DIR, dirName, 'package.json'));
      const distIndex = path.join(PILETS_DIR, dirName, 'dist', 'index.js');
      const hasBundle = fs.existsSync(distIndex);
      const header = hasBundle ? readPiletHeader(distIndex) : { requireRef: undefined, dependencies: {} };
      return {
        dirName,
        name: pkg?.name || dirName,
        version: pkg?.version || '0.0.0',
        hasBundle,
        requireRef: header.requireRef,
        dependencies: header.dependencies,
      };
    })
    .filter((p) => p.hasBundle);
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.js':
      return 'application/javascript; charset=utf-8';
    case '.map':
      return 'application/json; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.wasm':
      return 'application/wasm';
    default:
      return 'application/octet-stream';
  }
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return text(res, 404, 'Not found');
  }

  withCors(res);
  res.statusCode = 200;
  res.setHeader('content-type', contentTypeFor(filePath));
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  if (!req.url || !req.method) {
    return text(res, 400, 'Bad request');
  }

  if (req.method === 'OPTIONS') {
    withCors(res);
    res.statusCode = 204;
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Feed endpoint expected by apps/piral-shell/src/index.tsx
  if (req.method === 'GET' && url.pathname === '/api/v1/pilet') {
    const baseUrl = process.env.PUBLIC_URL || `http://localhost:${PORT}`;
    const items = listPilets().map((p) => {
      const basePath = `${baseUrl}/pilets/${encodeURIComponent(p.dirName)}/`;
      return {
        name: p.name,
        version: p.version,
        spec: 'v2',
        link: `${basePath}index.js`,
        basePath,
        // Optional / defaulted fields required by Piral's runtime types
        dependencies: p.dependencies || {},
        requireRef: p.requireRef,
        config: {},
      };
    });
    return json(res, 200, { items });
  }

  // Serve pilet bundles from apps/pilets/*/dist/*
  if (req.method === 'GET' && url.pathname.startsWith('/pilets/')) {
    const rel = decodeURIComponent(url.pathname.replace(/^\/pilets\//, ''));
    const [dirName, ...rest] = rel.split('/').filter(Boolean);
    const fileRel = rest.join('/');
    if (!dirName || !fileRel) {
      return text(res, 404, 'Not found');
    }

    const distPath = path.join(PILETS_DIR, dirName, 'dist', fileRel);
    const normalized = path.normalize(distPath);
    const allowedRoot = path.normalize(path.join(PILETS_DIR, dirName, 'dist') + path.sep);

    // Prevent path traversal
    if (!normalized.startsWith(allowedRoot)) {
      return text(res, 400, 'Invalid path');
    }

    return serveStaticFile(res, normalized);
  }

  return text(res, 404, 'Not found');
});

server.on('error', (err) => {
  // If the feed is already running (e.g. from a previous `npm run dev`),
  // don't fail the whole dev orchestrator.
  if (err && (err.code === 'EADDRINUSE' || err.code === 'EACCES' || err.code === 'EPERM')) {
    console.warn(`[pilet-feed] port ${PORT} is already in use; assuming another feed is running. Skipping.`);
    process.exit(0);
  }
  console.error('[pilet-feed] server error:', err);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[pilet-feed] listening on http://localhost:${PORT}`);
  console.log(`[pilet-feed] GET http://localhost:${PORT}/api/v1/pilet`);
});

