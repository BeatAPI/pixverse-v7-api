# Contributing to BeatAPI/pixverse-v7-api

Thank you for helping improve **BeatAPI/pixverse-v7-api**!

## Development Guidelines

1. **Follow the live BeatAPI OpenAPI contract:** all generation routes target `https://api.beatapi.io/v1/videos/tasks` with `Authorization: Bearer <BEATAPI_API_KEY>` and `Idempotency-Key` headers on `POST` requests. See [PixVerse V7 API Reference](https://beatapi.io/docs/api-reference/video-api/pixverse-v7).
2. **Enforce reference-driven rules:** PixVerse V7 requires at least one of `reference_images` (1–30), `reference_videos` (1–5), or `reference_audios` (1–5), and rejects `images`, `seed`, and `task_type`.
3. **Never commit secrets or real API keys:** use `.env` (gitignored) or environment variables for live testing.
4. **Keep zero runtime dependencies:** avoid adding heavy third-party HTTP libraries when stdlib `fetch` or `urllib.request` works cleanly.
5. **Run the full test suite before opening a PR:** every pull request runs `.github/workflows/ci.yml` automatically.

## Reporting Issues

Open an issue at [github.com/BeatAPI/pixverse-v7-api/issues](https://github.com/BeatAPI/pixverse-v7-api/issues) with:
- Your runtime version (Node.js / Python)
- Redacted request payload (never include your API key)
- The BeatAPI `task_id` or HTTP status code returned
