import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSET_FILES } from './public/assets.mjs';
import { SOUND_FILES } from './public/audio.mjs';

const root = dirname(fileURLToPath(import.meta.url));

const files = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/game.js': 'game.js', '/engine.mjs': 'engine.mjs', '/assets.mjs': 'assets.mjs', '/transitions.mjs': 'transitions.mjs', '/bird-presentation.mjs': 'bird-presentation.mjs' };
for (const asset of ASSET_FILES) files[`/assets/flappy/${asset}`] = `assets/flappy/${asset}`;
files['/audio.mjs'] = 'audio.mjs'; files['/medal-presentation.mjs'] = 'medal-presentation.mjs';
files['/difficulty.mjs'] = 'difficulty.mjs';
files['/level3-chunks.mjs'] = 'level3-chunks.mjs';
files['/pipe-safety.mjs'] = 'pipe-safety.mjs';
files['/chunk-prefetch.mjs'] = 'chunk-prefetch.mjs'; files['/chunk-worker.mjs'] = 'chunk-worker.mjs';
for(const file of ['game-ui.mjs','session-demo.mjs','ui-art.mjs'])files['/'+file]=file;
files['/assets/ui/custom-sprites.png']='assets/ui/custom-sprites.png';
files['/manifest.webmanifest'] = 'manifest.webmanifest';
for (const size of [180,192,512]) files[`/assets/app/icon-${size}.png`] = `assets/app/icon-${size}.png`;
files['/assets/app/favicon-yellow.png'] = 'assets/app/favicon-yellow.png';
for (const file of Object.values(SOUND_FILES)) files[`/assets/audio/${file}`] = `assets/audio/${file}`;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };

export default async function handleRequest(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!Object.hasOwn(files, path)) { res.writeHead(404); res.end(); return; }
  try {
    const file = files[path], content = await readFile(resolve(root, 'public', file));
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache', 'Content-Length': content.length });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) { console.error(error); res.writeHead(500); res.end(); }
}

export async function createApp() {
  const server = http.createServer(handleRequest);
  return { server, close: () => new Promise(resolve => server.close(resolve)) };
}

if (typeof process !== 'undefined' && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000), app = await createApp();
  app.server.listen(port, '127.0.0.1', () => console.log(`Flappy Bird is ready at http://localhost:${port}`));
  app.server.on('error', error => { console.error(error.message); process.exitCode = 1; });
}
