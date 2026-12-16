#!/usr/bin/env bash
set -euo pipefail

# PixVerse V7 API cURL examples via BeatAPI
# Docs: https://docs.beatapi.io/api-reference/video-api/pixverse-v7
# Create key: https://beatapi.io/dashboard/apikeys

API_BASE="${BEATAPI_BASE_URL:-https://api.beatapi.io}"
: "${BEATAPI_API_KEY:?Set BEATAPI_API_KEY before running}"

# 1. Image reference (720p, 5s, 16:9)
curl -sS -X POST "${API_BASE}/v1/videos/tasks" \
  -H "Authorization: Bearer ${BEATAPI_API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen 2>/dev/null || echo "pixverse-v7-img-$(date +%s)")" \
  -d '{
    "model": "pixverse-v7",
    "prompt": "The glass bottle from the reference image turns slowly on a stone pedestal, soft studio light, the camera orbits it",
    "reference_images": [
      "https://cdn.beatapi.io/samples/smart-bottle.png"
    ],
    "duration": 5,
    "aspect_ratio": "16:9",
    "resolution": "720p",
    "generate_audio": true
  }'

# 2. Image + audio reference (1080p, 8s, 9:16)
# curl -sS -X POST "${API_BASE}/v1/videos/tasks" \
#   -H "Authorization: Bearer ${BEATAPI_API_KEY}" \
#   -H "Content-Type: application/json" \
#   -H "Idempotency-Key: $(uuidgen)" \
#   -d '{
#     "model": "pixverse-v7",
#     "prompt": "The singer from the reference image performs on a neon stage in time with the music, warm spotlights, slow orbiting camera",
#     "reference_images": ["https://cdn.beatapi.io/samples/neon-singer.png"],
#     "reference_audios": ["https://cdn.beatapi.io/samples/neon-singer-preview.mp3"],
#     "duration": 8,
#     "aspect_ratio": "9:16",
#     "resolution": "1080p"
#   }'

# 3. Reference video (720p, 10s output + 10s reference video = 20 billable seconds)
# curl -sS -X POST "${API_BASE}/v1/videos/tasks" \
#   -H "Authorization: Bearer ${BEATAPI_API_KEY}" \
#   -H "Content-Type: application/json" \
#   -H "Idempotency-Key: $(uuidgen)" \
#   -d '{
#     "model": "pixverse-v7",
#     "prompt": "Follow the camera movement and pacing of the reference video, but set the scene in a snowy mountain village at dawn",
#     "reference_videos": ["https://cdn.beatapi.io/samples/trailer.mp4"],
#     "duration": 10,
#     "aspect_ratio": "16:9",
#     "resolution": "720p"
#   }'

# 4. Upload a local file to obtain a public HTTPS URL for reference_images / reference_videos / reference_audios
# curl -sS -X POST "${API_BASE}/v1/files" \
#   -H "Authorization: Bearer ${BEATAPI_API_KEY}" \
#   -H "Content-Type: image/png" \
#   --data-binary "@./local-reference.png"

# 5. Poll task status
# curl -sS "${API_BASE}/v1/tasks/TASK_ID" \
#   -H "Authorization: Bearer ${BEATAPI_API_KEY}"
