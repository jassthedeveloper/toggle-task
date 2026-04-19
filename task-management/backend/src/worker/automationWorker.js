const pool = require('../config/db');

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function pickNextJob() {
  // SKIP LOCKED allows multiple workers later.
  const result = await pool.query(
    `UPDATE automation_jobs j
     SET status = 'running', updated_at = NOW()
     WHERE j.id = (
       SELECT id
       FROM automation_jobs
       WHERE status = 'queued' AND run_at <= NOW()
       ORDER BY run_at ASC, id ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED
     )
     RETURNING j.*`
  );
  return result.rows[0] || null;
}

async function setJobResult({ id, status, last_error }) {
  await pool.query(
    `UPDATE automation_jobs
     SET status = $1, last_error = $2, updated_at = NOW()
     WHERE id = $3`,
    [status, last_error || null, id]
  );
}

async function executeJob(job) {
  // V1: trivial actions only; expands later.
  // job.payload can contain { action: { type, ... }, context: {...} }
  const payload = job.payload || {};
  if (payload.action?.type === 'noop') return;
}

async function runOnce() {
  const job = await pickNextJob();
  if (!job) return false;
  try {
    await executeJob(job);
    await setJobResult({ id: job.id, status: 'succeeded' });
  } catch (err) {
    await setJobResult({ id: job.id, status: 'failed', last_error: err.message || String(err) });
  }
  return true;
}

async function startWorker({ intervalMs = 2000 } = {}) {
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const did = await runOnce();
    if (!did) await sleep(intervalMs);
  }
}

module.exports = { startWorker };

