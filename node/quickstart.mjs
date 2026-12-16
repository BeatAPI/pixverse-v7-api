/**
 * Zero-dependency Node.js 20+ quickstart for PixVerse V7 API via BeatAPI.
 * Usage: BEATAPI_API_KEY=sk-... node node/quickstart.mjs
 */
import crypto from 'node:crypto';
import { pollTask } from './poll.mjs';

const BASE_URL = (process.env.BEATAPI_BASE_URL || 'https://api.beatapi.io').replace(/\/+$/, '');
const API_KEY = (process.env.BEATAPI_API_KEY || '').trim();

if (!API_KEY) {
  console.error('Missing BEATAPI_API_KEY. Create one at https://beatapi.io/dashboard/apikeys');
  process.exit(1);
}

const payload = {
  model: process.env.BEATAPI_MODEL || 'pixverse-v7',
  prompt:
    process.env.BEATAPI_PROMPT ||
    'The glass bottle from the reference image turns slowly on a stone pedestal, soft studio light, the camera orbits it.',
  reference_images: [process.env.BEATAPI_REFERENCE_IMAGE || 'https://cdn.beatapi.io/samples/smart-bottle.png'],
  duration: Number(process.env.BEATAPI_DURATION || 5),
  aspect_ratio: process.env.BEATAPI_ASPECT_RATIO || '16:9',
  resolution: process.env.BEATAPI_RESOLUTION || '720p',
  generate_audio: process.env.BEATAPI_GENERATE_AUDIO !== 'false',
};

const res = await fetch(`${BASE_URL}/v1/videos/tasks`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': crypto.randomUUID(),
  },
  body: JSON.stringify(payload),
});

const body = await res.json();
if (!res.ok) {
  console.error('Create failed:', res.status, JSON.stringify(body, null, 2));
  process.exit(1);
}

console.log('Task accepted:', body.data.id, 'status:', body.data.status);
const result = await pollTask(body.data.id, { apiKey: API_KEY, baseUrl: BASE_URL });
console.log(JSON.stringify(result, null, 2));
