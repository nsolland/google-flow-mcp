import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectView } from '../src/tools/inspect-view.js';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZkAAAAASUVORK5CYII=', 'base64');
const flow = 'https://labs.google/fx/tools/flow/project/example';
test('returns native MCP image and explicitly unverified attainment', async () => {
  const r = await inspectView({ url: () => flow, screenshot: async opts => {
    assert.deepEqual(opts, { type: 'png', fullPage: false }); return png;
  } });
  assert.deepEqual(r.content[1], { type: 'image', mimeType: 'image/png', data: png.toString('base64') });
  assert.equal(JSON.parse(r.content[0].text).attainment_verified, false);
});
test('rejects unrelated origins before capturing', async () => {
  await assert.rejects(inspectView({ url: () => 'https://example.com/', screenshot: () => assert.fail('captured unrelated page') }), /FLOW_VIEW_UNAVAILABLE/);
});
test('rejects navigation during capture', async () => {
  let url = flow;
  await assert.rejects(inspectView({ url: () => url, screenshot: async () => { url = 'https://example.com/'; return png; } }), /FLOW_VIEW_CHANGED/);
});
test('rejects non-PNG screenshot', async () => {
  await assert.rejects(inspectView({ url: () => flow, screenshot: async () => Buffer.from('invalid') }), /FLOW_VIEW_INVALID/);
});
test('propagates screenshot failure', async () => {
  await assert.rejects(inspectView({ url: () => flow, screenshot: async () => { throw new Error('capture failed'); } }), /capture failed/);
});
