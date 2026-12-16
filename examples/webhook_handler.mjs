/**
 * Minimal production-style webhook receiver for BeatAPI callback_url notifications.
 * Pass callback_url: "https://your-domain.com/webhooks/beatapi" when calling POST /v1/videos/tasks
 * to receive terminal task.succeeded / task.failed events without holding an open polling loop.
 *
 * Run locally: PORT=8787 node examples/webhook_handler.mjs
 */
import http from 'node:http';

const PORT = Number(process.env.PORT || 8787);

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/webhooks/beatapi') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const event = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const task = event.data ?? event;
      console.log(`[BeatAPI Webhook] task=${task.id} status=${task.status} url=${task.output?.url ?? 'n/a'}`);
      if (task.status === 'failed') {
        console.warn(`[BeatAPI Webhook] Task failed (auto-refunded): ${task.error?.message ?? 'unknown'}`);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: true }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
    }
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`BeatAPI webhook listener running on http://localhost:${PORT}/webhooks/beatapi`);
});
