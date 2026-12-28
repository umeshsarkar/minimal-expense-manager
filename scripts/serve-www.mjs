#!/usr/bin/env node
/**
 * Tiny static server for the production build in www/ (with SPA fallback to
 * index.html). Used by the screenshot script and the end-to-end tests.
 *
 *   node scripts/serve-www.mjs [port]     # serve until stopped
 *
 * Or import { startServer } to run it inside another script.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
export const WEB_DIR = join(ROOT, 'www');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Starts the server on `port` (0 = any free port). */
export async function startServer(port = 0) {
  try {
    await stat(join(WEB_DIR, 'index.html'));
  } catch {
    throw new Error(`No build found in ${WEB_DIR}. Run "npm run build" first.`);
  }

  const server = createServer(async (req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(WEB_DIR, urlPath));
    if (!file.startsWith(WEB_DIR)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    } catch {
      file = join(WEB_DIR, 'index.html');
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });

  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', ok);
  });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

// Run directly: serve until stopped.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer(Number(process.argv[2] ?? 4300))
    .then(({ baseUrl }) => console.log(`Serving www/ at ${baseUrl}`))
    .catch(err => {
      console.error(err.message);
      process.exit(1);
    });
}
