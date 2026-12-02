import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reserveGeneration } from './ai-server';
import { readRequestJson } from './read-request-json';

test('JSON request size is enforced even without a content length header', async () => {
  const request = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ value: 'x'.repeat(100) }) });
  assert.equal(request.headers.has('content-length'), false);
  assert.equal((await readRequestJson(request, 32) as Response).status, 413);
  assert.deepEqual(await readRequestJson(new Request('http://localhost', { method: 'POST', body: '{"ok":true}' }), 32), { ok: true });
});

test('generation budget is bounded by account, active requests and window', () => {
  const now = 1000;
  const active = Array.from({ length: 5 }, (_, index) => reserveGeneration(`account-${index}`, now));
  assert.ok(active.every(Boolean));
  assert.equal(reserveGeneration('another-account', now), null);
  active.forEach((release) => release?.());
  for (let index = 0; index < 12; index += 1) {
    const release = reserveGeneration('practice-account', now);
    assert.ok(release);
    release();
  }
  assert.equal(reserveGeneration('practice-account', now), null);
  const afterWindow = reserveGeneration('practice-account', now + 60_000);
  assert.ok(afterWindow);
  afterWindow();
});
