import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeQueue } from '../src/queue/observation.js';
const a = { id: 'a', type: 'video', status: 'completed', progress: 100, result: { status: 'ready_for_confirmation', prompt: 'private', files: ['/private'] } };
const b = { id: 'b', type: 'image', status: 'failed', progress: 0, error: { stack: 'private' } };
const jobs = new Map([[a.id, a], [b.id, b]]);
const queue = { jobs, getJob: id => jobs.get(id), getStatus: () => ({ hasActiveJob: false, currentJob: null, totalJobs: jobs.size }) };
test('returns most recent requested metadata only', () => {
  const r = observeQueue(queue, { history_limit: 1 });
  assert.deepEqual(r.history.map(j => j.id), ['b']);
  assert.equal(r.history_total, 2);
  assert.equal(r.history_truncated, true);
  assert(!JSON.stringify(r).includes('private'));
});
test('zero history is supported, not all history', () => {
  assert.deepEqual(observeQueue(queue, { history_limit: 0 }).history, []);
});
test('exact job exposes preparation separately from verified attainment', () => {
  const r = observeQueue(queue, { job_id: 'a' });
  assert.equal(r.job.outcome, 'ready_for_confirmation');
  assert.equal(r.job.attainment_verified, false);
  assert(!JSON.stringify(r).includes('private'));
});
test('invalid and unknown inputs fail explicitly', () => {
  for (const args of [{ history_limit: -1 }, { history_limit: 1.5 }, { history_limit: null }, { job_id: '' }, { extra: true }, null]) assert.throws(() => observeQueue(queue, args), TypeError);
  assert.throws(() => observeQueue(queue, { job_id: 'missing' }), /FLOW_JOB_NOT_FOUND/);
});
test('default history is most recent first and leaves queue unchanged', () => {
  assert.deepEqual(observeQueue(queue).history.map(j => j.id), ['b', 'a']);
  assert.deepEqual([...jobs.keys()], ['a', 'b']);
});
