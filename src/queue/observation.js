// Read-only job metadata. Completed queue activity is not verified goal attainment.
function summarize(job) {
  return {
    id: job.id, type: job.type, status: job.status, progress: job.progress,
    createdAt: job.createdAt, startedAt: job.startedAt, completedAt: job.completedAt,
    outcome: typeof job.result?.status === 'string' ? job.result.status : null,
    attainment_verified: false,
  };
}

export function observeQueue(queue, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new TypeError('Expected queue observation arguments');
  if (Object.keys(args).some(key => key !== 'history_limit' && key !== 'job_id')) throw new TypeError('Unknown queue observation argument');
  const limit = args.history_limit === undefined ? 5 : args.history_limit;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new TypeError('history_limit must be a non-negative safe integer');
  if (args.job_id !== undefined && (typeof args.job_id !== 'string' || !args.job_id.trim())) throw new TypeError('job_id must be a non-empty string');
  const status = queue.getStatus();
  if (args.job_id !== undefined) {
    const job = queue.getJob(args.job_id);
    if (!job) throw new Error('FLOW_JOB_NOT_FOUND');
    return { ...status, job: summarize(job), scope: 'process_local_job_observation' };
  }
  // Map insertion order is creation order; reverse only the requested tail.
  const jobs = [...queue.jobs.values()];
  const history = limit === 0 ? [] : jobs.slice(-limit).reverse().map(summarize);
  return { ...status, history, history_total: jobs.length, history_truncated: history.length < jobs.length, scope: 'process_local_job_observation' };
}
