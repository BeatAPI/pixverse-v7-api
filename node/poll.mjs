/**
 * Zero-dependency BeatAPI task poller for PixVerse V7 API.
 * Usage: BEATAPI_API_KEY=sk-... node node/poll.mjs task_xxx
 */
export async function pollTask(
  taskId,
  { apiKey = process.env.BEATAPI_API_KEY, baseUrl = process.env.BEATAPI_BASE_URL || 'https://api.beatapi.io', timeoutMs = 1_800_000 } = {},
) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Set BEATAPI_API_KEY from https://beatapi.io/dashboard/apikeys');
  const root = baseUrl.replace(/\/+$/, '');
  const deadline = Date.now() + timeoutMs;

  while (true) {
    const res = await fetch(`${root}/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const body = await res.json();
    if (!res.ok) {
      throw new Error(`Poll failed HTTP ${res.status}: ${body?.error?.message || JSON.stringify(body)}`);
    }
    const task = body.data;
    if (task.status === 'succeeded' || task.status === 'failed' || task.status === 'canceled') {
      return task;
    }
    if (Date.now() >= deadline) {
      throw new Error(`Task ${taskId} still ${task.status} after ${timeoutMs}ms`);
    }
    const waitSec = Math.max(4, Math.min(15, Number(task.poll_after_seconds) || 8));
    await new Promise((r) => setTimeout(r, waitSec * 1000));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const taskId = process.argv[2];
  if (!taskId) {
    console.error('Usage: BEATAPI_API_KEY=sk-... node node/poll.mjs <task_id>');
    process.exit(1);
  }
  const done = await pollTask(taskId);
  console.log(JSON.stringify(done, null, 2));
}
