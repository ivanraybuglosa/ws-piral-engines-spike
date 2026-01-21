#!/usr/bin/env node
/**
 * Kills processes listening on given TCP ports (macOS/Linux via lsof).
 *
 * Usage:
 *   node services/dev/kill-ports.js 1234 3000 4000 9000
 */

const { execSync } = require('node:child_process');

const ports = process.argv.slice(2).map((p) => Number(p)).filter((p) => Number.isFinite(p) && p > 0);

if (ports.length === 0) {
  console.log('[kill-ports] no ports provided; nothing to do');
  process.exit(0);
}

function sh(cmd) {
  return execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim();
}

function getPids(port) {
  try {
    const out = sh(`lsof -nP -tiTCP:${port} -sTCP:LISTEN || true`);
    return out
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean)
      .filter((x) => /^\d+$/.test(x));
  } catch {
    return [];
  }
}

let killed = 0;

for (const port of ports) {
  const pids = getPids(port);
  if (pids.length === 0) {
    console.log(`[kill-ports] :${port} free`);
    continue;
  }

  console.log(`[kill-ports] killing ${pids.join(', ')} on :${port}`);
  for (const pid of pids) {
    try {
      sh(`kill -9 ${pid} || true`);
      killed += 1;
    } catch {
      // ignore
    }
  }
}

console.log(`[kill-ports] done (killed ${killed})`);
