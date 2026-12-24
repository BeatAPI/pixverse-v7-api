<p align="center">
  <a href="https://beatapi.io/docs/api-reference/video-api/pixverse-v7">
    <img src="assets/banner.svg" alt="PixVerse V7 API Starter Kit by BeatAPI" width="100%" />
  </a>
</p>

# PixVerse V7 API — Python, Node.js, TypeScript & cURL Client (by BeatAPI)

[![CI](https://github.com/BeatAPI/pixverse-v7-api/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/pixverse-v7-api/actions/workflows/ci.yml)
[![Powered by BeatAPI](https://img.shields.io/badge/Powered%20by-BeatAPI-f97316?style=flat-square)](https://beatapi.io/docs/api-reference/video-api/pixverse-v7)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-22c55e?style=flat-square)](https://github.com/BeatAPI/pixverse-v7-api)
[![Try on RapidAPI](https://img.shields.io/badge/Try%20on-RapidAPI-0055DA?style=flat-square)](https://rapidapi.com/kh844257437/api/pixverse-v7-api-reference-to-video-ai-generator-2k)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**[PixVerse V7 API Reference](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) ([中文文档](https://beatapi.io/zh/docs/api-reference/video-api/pixverse-v7)) · [Live Pricing](https://beatapi.io/pricing) · [Get API Key](https://beatapi.io/dashboard/apikeys) · [Hosted MCP](https://beatapi.io/mcp) · [MCP Server](https://github.com/BeatAPI/pixverse-v7-mcp) · [ComfyUI Nodes](https://github.com/BeatAPI/pixverse-v7-comfyui) · [n8n Node](https://github.com/BeatAPI/n8n-nodes-pixverse-v7)**

**PixVerse V7 API** zero-dependency **Python 3**, **Node.js 20+**, **TypeScript**, and **cURL** starter kit for calling **`pixverse-v7`** through BeatAPI's unified REST gateway (`POST https://api.beatapi.io/v1/videos/tasks`) at **5% off official list rates**.

- **Reference-Driven Multimodal Video (`pixverse-v7`):** Generate **4–60 second** videos with synchronized sound (`generate_audio: true` by default) at **`480p`**, **`720p`**, **`1080p`**, or **`2K`** across **7 aspect ratios** (`16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `3:2`, `2:3`).
- **Rich Multi-Reference Inputs:** Combine up to **30 `reference_images`** (free), **5 `reference_videos`** (MP4/MOV, total length ≤ `duration` and ≤ 60s), and **5 `reference_audios`** (free; audio alone is valid). Every request requires **at least one reference** (no text-only video and no first/last frame `images` field).
- **Transparent Billing & Automatic Refunds:** **5% off official list** — see live per-second rates on the [PixVerse V7 API Reference](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) & [beatapi.io/pricing](https://beatapi.io/pricing). Billed seconds equal `duration + ceil(sum(reference_video_seconds))`; reference images, reference audio, aspect ratio, and synced audio add no extra seconds. Failed or moderated tasks are **100% automatically refunded**.
- **Get a BeatAPI API Key:** [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys)

## Architecture

```mermaid
flowchart LR
  A["Python / Node.js / TypeScript / cURL App"] --> B["BeatAPI PixVerse V7 Client"]
  B -->|"Optional local images, MP4/MOV, or audio"| C["POST /v1/files"]
  C -->|"Public HTTPS URL"| B
  B -->|"model=pixverse-v7 + >=1 reference + Idempotency-Key"| D["POST /v1/videos/tasks"]
  D -->|"201 queued (task_id)"| E["Poll GET /v1/tasks/{id} or callback_url"]
  E -->|"succeeded"| F["MP4 Video URL + Usage Receipt"]
  E -->|"failed / moderated"| G["100% Automatic Refund"]
```

## Included Files & Examples

- [`python/client.py`](python/client.py) — Zero-dependency Python 3 client (`validate_pixverse_v7_payload`, `calculate_billable_seconds`, `upload_file`, `create_task`, `get_task`, `wait_for_task`).
- [`examples/image_reference.py`](examples/image_reference.py) — Single or multi-image product/character reference to 720p video.
- [`examples/image_and_audio_reference.py`](examples/image_and_audio_reference.py) — Combine a character `reference_images` input with a music `reference_audios` clip (`9:16`, `1080p`).
- [`examples/video_reference.py`](examples/video_reference.py) — Camera and pacing transfer from `reference_videos` with billable-seconds calculation.
- [`examples/upload_and_generate.py`](examples/upload_and_generate.py) — Upload a local file via `POST /v1/files` and feed `data.url` into `reference_images`.
- [`node/quickstart.mjs`](node/quickstart.mjs) & [`node/poll.mjs`](node/poll.mjs) — Zero-dependency Node.js 20+ ESM scripts.
- [`typescript/client.ts`](typescript/client.ts) — Strictly typed zero-dependency TypeScript client (`BeatApiPixVerseV7Client`) for Next.js, Express, Bun, Deno, and Workers.
- [`examples/webhook_handler.mjs`](examples/webhook_handler.mjs) — Production webhook receiver for `callback_url` async delivery.
- [`curl/examples.sh`](curl/examples.sh) — Direct REST cURL examples for image, image+audio, reference video, `/v1/files` upload, and task polling.
- [`scripts/estimate-cost.mjs`](scripts/estimate-cost.mjs) — Zero-key billable-seconds calculator (`duration + ceil(sum(reference_video_seconds))`) with optional custom per-second rate input from live `/v1/pricing`.

## Quick Start

```bash
git clone https://github.com/BeatAPI/pixverse-v7-api.git
cd pixverse-v7-api
cp .env.example .env
export BEATAPI_API_KEY=sk-your-beatapi-key

# 1. Calculate billable seconds locally (zero API key needed)
# Example: 10s 1080p output + two reference videos (1.2s + 1.3s -> ceil 3s) = 13 billable seconds
node scripts/estimate-cost.mjs 10 1080p 1.2,1.3

# 2. Run zero-dependency Node.js 20+ quickstart
node node/quickstart.mjs

# 3. Or run zero-dependency Python 3 examples
python3 examples/image_reference.py
python3 examples/image_and_audio_reference.py
python3 examples/video_reference.py
```

## Inline Examples

### Python 3 — Image + Audio Reference (Zero Dependencies)

```python
from python.client import create_task, wait_for_task

task = create_task({
    "model": "pixverse-v7",
    "prompt": "The singer from the reference image performs on a neon stage in time with the music, warm spotlights, slow orbiting camera.",
    "reference_images": ["https://cdn.beatapi.io/samples/neon-singer.png"],
    "reference_audios": ["https://cdn.beatapi.io/samples/neon-singer-preview.mp3"],
    "duration": 8,
    "aspect_ratio": "9:16",
    "resolution": "1080p",
    "generate_audio": True,
})

result = wait_for_task(task["id"])
print("Video URL:", result["output"]["url"])
```

### TypeScript (`BeatApiPixVerseV7Client`)

```ts
import { BeatApiPixVerseV7Client } from './typescript/client';

const client = new BeatApiPixVerseV7Client(); // reads BEATAPI_API_KEY

const task = await client.createTask({
  prompt: 'The glass bottle from the reference image turns slowly on a stone pedestal, soft studio light, orbiting camera.',
  reference_images: ['https://cdn.beatapi.io/samples/smart-bottle.png'],
  duration: 5,
  aspect_ratio: '16:9',
  resolution: '720p',
  generate_audio: true,
});

const result = await client.waitForTask(task.id);
console.log(result.output?.url);
```

### cURL (Create & Poll)

```bash
# Submit PixVerse V7 task
curl -sS -X POST "https://api.beatapi.io/v1/videos/tasks" \
  -H "Authorization: Bearer $BEATAPI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "model": "pixverse-v7",
    "prompt": "The glass bottle from the reference image turns slowly on a stone pedestal, soft studio light, the camera orbits it",
    "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
    "duration": 5,
    "aspect_ratio": "16:9",
    "resolution": "720p",
    "generate_audio": true
  }'

# Poll result
curl -sS "https://api.beatapi.io/v1/tasks/TASK_ID" \
  -H "Authorization: Bearer $BEATAPI_API_KEY"
```

## PixVerse V7 API Request Contract

Official OpenAPI reference: [docs.beatapi.io/api-reference/video-api/pixverse-v7](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) ([中文文档](https://beatapi.io/zh/docs/api-reference/video-api/pixverse-v7))

| Parameter | Type | Allowed Values / Range | Notes |
| --- | --- | --- | --- |
| `model` | `string` (required) | `pixverse-v7` | Fixed BeatAPI model ID for PixVerse V7. |
| `prompt` | `string` (required) | 1–5,000 characters | Describe subject, action, camera, style, sound, and role of each reference. |
| `reference_images` | `string[]` (optional*) | 1–30 public `https://` URLs | Free; does not add billed seconds. Upload local files via `POST /v1/files`. |
| `reference_videos` | `string[]` (optional*) | 1–5 public `https://` MP4/MOV URLs | Combined length must be ≤ `duration` and ≤ 60s; combined seconds rounded up are billed. |
| `reference_audios` | `string[]` (optional*) | 1–5 public `https://` URLs | Free; audio alone is sufficient to satisfy the reference requirement. |
| `duration` | `integer` | `4`–`60` (default `5`) | Whole output seconds; must be `>=` combined length of `reference_videos`. |
| `aspect_ratio` | `string` | `16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `3:2`, `2:3` | Default `16:9`. No `adaptive` or `auto` mode. |
| `resolution` | `string` | `480p`, `720p`, `1080p`, `2K` | Default `720p` (`2k` is accepted as `2K`). |
| `generate_audio` | `boolean` | `true` / `false` (default `true`) | Synced soundtrack; same rate whether `true` or `false`. |
| `callback_url` | `string` | Public `https://` URL (≤ 2048 chars) | Signed webhook callback (`x-beatapi-signature`) for `task.succeeded` / `task.failed`. |

> \* **Reference-Driven Rule:** At least one of `reference_images`, `reference_videos`, or `reference_audios` is required. Text-only requests and legacy fields (`images`, `seed`, `task_type`) are rejected with `400 bad_request` before anything is charged.

## Billing Formula & Live Pricing

- **5% off official list** — check live per-second rates for `480p`, `720p`, `1080p`, and `2K` on [docs.beatapi.io/api-reference/video-api/pixverse-v7](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) and [beatapi.io/pricing](https://beatapi.io/pricing) (or programmatically via `GET https://api.beatapi.io/v1/pricing`).
- **Billable Seconds Formula:** `billable_seconds = duration + ceil(sum(reference_video_seconds))`
  - Example A: 5s output with `reference_images` → `5` billable seconds.
  - Example B: 5s output with two `reference_videos` of `1.2s` and `1.3s` (`2.5s` combined → rounds up once to `3s`) → `5 + 3 = 8` billable seconds.
  - Example C: 10s output with one `10s` reference video → `10 + 10 = 20` billable seconds.
- **Automatic Refund:** Any failed or moderated task is refunded 100% automatically (`data.usage.credits_charged = 0`).

## Running Tests

```bash
python3 -m py_compile python/__init__.py python/client.py examples/*.py tests/test_client.py
python3 -m unittest discover -s tests -v
node --check node/quickstart.mjs node/poll.mjs scripts/estimate-cost.mjs examples/webhook_handler.mjs
node --test tests/test_estimator.mjs
bash -n curl/examples.sh
```

## Related BeatAPI Projects & Resources

- **PixVerse V7 API Reference:** [docs.beatapi.io/api-reference/video-api/pixverse-v7](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) · [中文文档](https://beatapi.io/zh/docs/api-reference/video-api/pixverse-v7)
- **Live Pricing:** [beatapi.io/pricing](https://beatapi.io/pricing) · **API Keys:** [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys)
- **Hosted MCP Endpoint:** [beatapi.io/mcp](https://beatapi.io/mcp)
- **PixVerse V7 MCP Server (Claude / Cursor / Glama):** [BeatAPI/pixverse-v7-mcp](https://github.com/BeatAPI/pixverse-v7-mcp)
- **PixVerse V7 ComfyUI Custom Nodes:** [BeatAPI/pixverse-v7-comfyui](https://github.com/BeatAPI/pixverse-v7-comfyui)
- **PixVerse V7 n8n Community Node:** [BeatAPI/n8n-nodes-pixverse-v7](https://github.com/BeatAPI/n8n-nodes-pixverse-v7)

## Also Available On

[![Try on RapidAPI](https://img.shields.io/badge/Try%20on-RapidAPI-0055DA?style=flat-square)](https://rapidapi.com/kh844257437/api/pixverse-v7-api-reference-to-video-ai-generator-2k)

- **RapidAPI Hub:** [PixVerse V7 API on RapidAPI](https://rapidapi.com/kh844257437/api/pixverse-v7-api-reference-to-video-ai-generator-2k) — official BeatAPI access channel on RapidAPI Hub

## License

MIT — see [LICENSE](LICENSE).
