# Changelog

## 1.0.0 — 2026-12-16

- Initial release of the **PixVerse V7 API** zero-dependency starter kit for Python 3, Node.js 20+, TypeScript, and cURL via BeatAPI (`POST https://api.beatapi.io/v1/videos/tasks`).
- Enforced strict client-side validation for PixVerse V7's reference-driven contract (`reference_images` 1–30, `reference_videos` 1–5, `reference_audios` 1–5; at least one reference required; `duration` 4–60s; 7 explicit aspect ratios; `480p`/`720p`/`1080p`/`2K`; rejects unsupported fields like `images`, `seed`, and `task_type`).
- Added local file upload helper (`POST /v1/files`), webhook receiver (`examples/webhook_handler.mjs`), and offline billable-seconds calculator (`scripts/estimate-cost.mjs`).
