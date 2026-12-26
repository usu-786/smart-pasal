import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 8091;
const HOST = '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const BLOCKED = new Set(['serve.mjs', 'server.mjs', 'start-smartpasal.cmd', 'package.json', 'package-lock.json', 'schema.sql', 'README.md', 'render.yaml', '.env.example', '.gitignore']);
const BLOCKED_DIRS = new Set(['lib', 'supabase', 'node_modules', '.git', '.github']);

function send(res, status, type, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    ...extra
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'text/plain; charset=utf-8', 'Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
    return;
  }

  if (pathname.endsWith('/')) pathname += 'index.html';

  const filePath = resolve(join(ROOT, pathname));
  if (filePath !== ROOT && !filePath.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    return;
  }

  const relative = filePath.slice(ROOT.length).split(sep);
  if (relative.some(part => part.startsWith('.')))
    { send(res, 404, 'text/plain; charset=utf-8', 'Not found'); return; }
  if (BLOCKED.has(relative.join('/')) || BLOCKED_DIRS.has(relative[0]) || BLOCKED.has(relative[0])) {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    return;
  }

  const type = TYPES[extname(filePath).toLowerCase()];
  if (!type) {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    return;
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('not a file');
    const body = await readFile(filePath);
    send(res, 200, type, body, {
      'Content-Length': info.size,
      'Cache-Control': 'no-cache'
    });
  } catch {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
  }
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`SajiloBiz running at http://${HOST}:${PORT}/\n`);
});
