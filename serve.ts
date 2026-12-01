// Optional local preview; never imported by the packaging entrypoint.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const base = fileURLToPath(new URL('./game/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
createServer(async (request, response) => {
  try {
    const name = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const path = resolve(base, '.' + (name === '/' ? '/index.html' : name));
    if (!path.startsWith(resolve(base) + sep)) throw new Error('Outside game');
    const bytes = await readFile(path);
    response.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' });
    response.end(bytes);
  } catch {
    response.writeHead(404); response.end('Not found');
  }
}).listen(8080, '127.0.0.1', () => console.log('NEON DRIFT: http://127.0.0.1:8080'));
