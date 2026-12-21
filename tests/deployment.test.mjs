import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import handler from '../api/index.js';
import rootHandler from '../server.js';

test('Vercel adapter serves the existing page, worker and binary assets', async () => {
  assert.equal(handler, rootHandler);
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [path, file] of [
      ['/', 'index.html'],
      ['/chunk-worker.mjs', 'chunk-worker.mjs'],
      ['/assets/flappy/official-v1.3.png', 'assets/flappy/official-v1.3.png']
    ]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()),
        await readFile(new URL(`../public/${file}`, import.meta.url)));
    }
    assert.equal((await fetch(base + '/.env')).status, 404);
    assert.equal((await fetch(base + '/api/register', { method: 'POST' })).status, 405);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
