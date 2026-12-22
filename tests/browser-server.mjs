// Local-only UI test harness; never imported by the production server.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import handleRequest from '../server.js';

export function createBrowserTestApp() {
  return http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/__qa.js') {
      res.setHeader('Content-Type', 'text/javascript');
      res.end(await readFile(new URL('./browser-ui-check.mjs', import.meta.url)));return;
    }
    if (path === '/__qa') {
      const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
      const coarse=new URL(req.url,'http://localhost').searchParams.has('coarse');
      res.setHeader('Content-Type', 'text/html');
      // Headless Chrome's virtual-time budget does not advance native RAF. Only
      // this test page uses timer frames; gameplay timing is tested separately.
      res.end(html.replace('<script type="module" src="/game.js"></script>',
        `<script>document.hasFocus=()=>true;requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),16);${coarse?"const nativeMatchMedia=matchMedia;matchMedia=query=>query==='(pointer: coarse)'?{matches:true}:nativeMatchMedia(query);":""}</script><script type="module" src="/game.js"></script>`)
        .replace('</body>', '<script type="module" src="/__qa.js"></script></body>'));return;
    }
    return handleRequest(req, res);
  });
}
if (typeof process !== 'undefined' && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port=Number(process.env.UI_TEST_PORT||3001);
  createBrowserTestApp().listen(port,'127.0.0.1',()=>console.log(`Browser UI checks: http://localhost:${port}/__qa?stage=complete`));
}
