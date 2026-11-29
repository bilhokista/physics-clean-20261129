import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const game = fileURLToPath(new URL('./game/', import.meta.url));
const mime: Record<string, string> = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8' };

export function createGameServer() {
  return createServer((req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const target = resolve(game, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!target.startsWith(resolve(game) + sep)) { res.writeHead(404).end(); return; }
      const stat = statSync(target);
      if (!stat.isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type':mime[extname(target)] || 'application/octet-stream', 'Content-Length':stat.size, 'Cache-Control':'no-store' });
      if (req.method === 'HEAD') { res.end(); return; }
      createReadStream(target).on('error', () => res.destroy()).pipe(res);
    } catch {
      res.writeHead(404, { 'Content-Type':'text/plain' }).end('No such workshop file.');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.argv[2] || 8080);
  createGameServer().listen(port, '127.0.0.1', () => console.log(`Knot Atlas — http://127.0.0.1:${port}`));
}
