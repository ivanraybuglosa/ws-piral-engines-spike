#!/usr/bin/env node
/**
 * Publishes a single pilet to a Piral Cloud feed using the pilet's local piral-cli.
 *
 * Usage:
 *   node services/dev/piral-cloud-publish.js <piletDir>
 *
 * Env:
 *   PIRAL_FEED_URL      - Piral Cloud feed publish URL (or set PILET_FEED_URL for the runtime fetch URL)
 *   PIRAL_FEED_API_KEY  - Piral Cloud API key (keep this secret; do not commit)
 */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const piletDirArg = process.argv[2];
if (!piletDirArg || piletDirArg === '-h' || piletDirArg === '--help') {
  console.log('Usage: node services/dev/piral-cloud-publish.js <piletDir>');
  console.log('Example: node services/dev/piral-cloud-publish.js apps/pilets/rehires');
  process.exit(piletDirArg ? 0 : 1);
}

const ROOT = path.resolve(__dirname, '..', '..');
const piletDir = path.resolve(ROOT, piletDirArg);

if (!fs.existsSync(piletDir) || !fs.statSync(piletDir).isDirectory()) {
  console.error(`[publish] piletDir does not exist or is not a directory: ${piletDir}`);
  process.exit(1);
}

const feedUrl = process.env.PIRAL_FEED_URL;
const apiKey = process.env.PIRAL_FEED_API_KEY;

if (!feedUrl) {
  console.error('[publish] Missing env var PIRAL_FEED_URL (your Piral Cloud feed publish endpoint).');
  process.exit(1);
}

if (!apiKey) {
  console.error('[publish] Missing env var PIRAL_FEED_API_KEY (your Piral Cloud API key).');
  process.exit(1);
}

// Use the pilet's local piral-cli (installed in that pilet folder) via npm exec.
// Important: run with cwd=piletDir so the CLI can resolve pilet.json / package.json correctly.
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const args = ['exec', '--', 'pilet', 'publish', '--fresh', '--url', feedUrl, '--api-key', apiKey];

const res = spawnSync(npmCmd, args, { stdio: 'inherit', cwd: piletDir });
process.exit(res.status ?? 1);

