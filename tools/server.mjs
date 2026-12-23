// Tiny static dev server (dev tool only; the shipped app is plain static files).
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || process.argv[2] || 5173);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.csv': 'text/csv; charset=utf-8', '.gz': 'application/octet-stream',
  '.wasm': 'application/wasm', '.ico': 'image/x-icon',
};
const BLOCKED_TOP = new Set(['node_modules', 'test_pdfs', 'tests', 'tools', 'docs', 'firebase.json', 'firestore.rules', 'firestore.indexes.json', 'package.json', 'package-lock.json', 'playwright.config.mjs', 'start.bat']);

function isBlocked(filePath) {
  const rel = relative(root, filePath);
  if (!rel || rel.startsWith('..') || rel.includes(`..${sep}`)) return false;
  const parts = rel.split(sep);
  if (parts.some((p) => p.startsWith('.'))) return true; // block .git, .env, .firebaserc, .firebase, etc.
  if (BLOCKED_TOP.has(parts[0])) return true;
  if (/\.(log|bak|pem|key|p12)$/i.test(filePath)) return true;
  return false;
}

export function start(p = port) {
  const server = http.createServer(async (req, res) => {
    const secHeaders = {
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'cache-control': 'no-cache',
    };
    try {
      const reqPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = normalize(join(root, reqPath));
      if (file !== root && !file.startsWith(root + sep)) {
        res.writeHead(403, secHeaders); return res.end('Forbidden');
      }
      if (file !== root && isBlocked(file)) {
        res.writeHead(404, secHeaders); return res.end('Not found');
      }
      let s = await stat(file).catch(() => null);
      if (s && s.isDirectory()) { file = join(file, 'index.html'); s = await stat(file).catch(() => null); }
      if (!s || isBlocked(file)) { res.writeHead(404, { ...secHeaders, 'content-type': 'text/plain' }); return res.end('Not found'); }
      const body = await readFile(file);
      res.writeHead(200, { ...secHeaders, 'content-type': types[extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(500, { ...secHeaders, 'content-type': 'text/plain' }); res.end('Internal server error');
    }
  });
  return new Promise((ok) => server.listen(p, '127.0.0.1', () => ok(server)));
}
if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  start().then(() => console.log(`CarbonLedger running at http://localhost:${port}/`));
}
