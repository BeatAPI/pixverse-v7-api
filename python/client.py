"""Zero-dependency Python 3 client for PixVerse V7 API via BeatAPI."""
from __future__ import annotations

import json
import math
import os
import pathlib
import time
import urllib.error
import urllib.request
import uuid
from typing import Any, Dict, Sequence

BASE_URL = os.environ.get("BEATAPI_BASE_URL", "https://api.beatapi.io").rstrip("/")
DEFAULT_MODEL = os.environ.get("BEATAPI_MODEL", "pixverse-v7")
ENDPOINT = "/v1/videos/tasks"

PIXVERSE_V7_MODEL = "pixverse-v7"
PIXVERSE_V7_ASPECT_RATIOS = ("16:9", "9:16", "1:1", "4:3", "3:4", "3:2", "2:3")
PIXVERSE_V7_RESOLUTIONS = ("480p", "720p", "1080p", "2K")
PIXVERSE_V7_FORBIDDEN_FIELDS = ("images", "seed", "task_type")

MAX_REFERENCE_IMAGES = 30
MAX_REFERENCE_VIDEOS = 5
MAX_REFERENCE_AUDIOS = 5

MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".mp4": "video/mp4",
    ".mov": "video/quicktime",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".aac": "audio/aac",
    ".m4a": "audio/mp4",
}


def _headers(api_key: str, idempotency: bool = False, idempotency_key: str | None = None) -> Dict[str, str]:
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": "beatapi-pixverse-v7-python/1.0.0",
    }
    if idempotency:
        headers["Idempotency-Key"] = idempotency_key or str(uuid.uuid4())
    return headers


def _validate_url_list(name: str, items: Any, max_items: int) -> None:
    if not isinstance(items, (list, tuple)) or not (1 <= len(items) <= max_items):
        raise ValueError(f'"{name}" must be a list of 1 to {max_items} public https:// URLs.')
    for url in items:
        if not isinstance(url, str) or not url.startswith("https://"):
            raise ValueError(f'Every item in "{name}" must be a public https:// URL.')


def calculate_billable_seconds(
    duration: int,
    reference_video_seconds: Sequence[float] | None = None,
) -> Dict[str, Any]:
    """Compute PixVerse V7 billable seconds: duration + ceil(sum(reference_video_seconds))."""
    if isinstance(duration, bool) or not isinstance(duration, int) or not (4 <= duration <= 60):
        raise ValueError('"duration" must be an integer between 4 and 60 seconds.')
    ref_list = list(reference_video_seconds or [])
    if len(ref_list) > MAX_REFERENCE_VIDEOS:
        raise ValueError(f'"reference_videos" accepts at most {MAX_REFERENCE_VIDEOS} items.')
    total_ref = 0.0
    for sec in ref_list:
        if isinstance(sec, bool) or not isinstance(sec, (int, float)) or sec <= 0:
            raise ValueError("Every reference video duration must be a positive number of seconds.")
        total_ref += float(sec)
    if total_ref > 60:
        raise ValueError(f"Reference videos run {total_ref:g}s in total; PixVerse V7 takes at most 60s.")
    if total_ref > duration:
        raise ValueError(
            f"Reference videos run {total_ref:g}s together, longer than the requested {duration}-second duration."
        )
    billed_ref_seconds = math.ceil(total_ref) if total_ref > 0 else 0
    return {
        "output_seconds": duration,
        "reference_video_raw_seconds": round(total_ref, 3),
        "reference_video_billed_seconds": billed_ref_seconds,
        "billable_seconds": duration + billed_ref_seconds,
    }


def validate_pixverse_v7_payload(
    payload: Dict[str, Any],
    *,
    reference_video_seconds: Sequence[float] | None = None,
) -> None:
    """Validate PixVerse V7 request rules before calling the BeatAPI gateway."""
    model = payload.get("model", DEFAULT_MODEL)
    if model != PIXVERSE_V7_MODEL:
        return

    for forbidden in PIXVERSE_V7_FORBIDDEN_FIELDS:
        if forbidden in payload and payload[forbidden] is not None:
            raise ValueError(
                f'field "{forbidden}" is not supported by model pixverse-v7; use reference_images/reference_videos/reference_audios instead.'
            )

    prompt = payload.get("prompt")
    if not isinstance(prompt, str) or not (1 <= len(prompt) <= 5000):
        raise ValueError('"prompt" is required and must be 1–5000 characters.')

    ref_images = payload.get("reference_images")
    ref_videos = payload.get("reference_videos")
    ref_audios = payload.get("reference_audios")

    if ref_images is not None:
        _validate_url_list("reference_images", ref_images, MAX_REFERENCE_IMAGES)
    if ref_videos is not None:
        _validate_url_list("reference_videos", ref_videos, MAX_REFERENCE_VIDEOS)
    if ref_audios is not None:
        _validate_url_list("reference_audios", ref_audios, MAX_REFERENCE_AUDIOS)

    if not ref_images and not ref_videos and not ref_audios:
        raise ValueError(
            "PixVerse V7 is reference-driven: provide at least one of reference_images, reference_videos, or reference_audios (no text-only video)."
        )

    duration = payload.get("duration", 5)
    if isinstance(duration, bool) or not isinstance(duration, int) or not (4 <= duration <= 60):
        raise ValueError('"duration" must be an integer between 4 and 60 seconds.')

    if reference_video_seconds is not None:
        calculate_billable_seconds(duration, reference_video_seconds)

    aspect_ratio = payload.get("aspect_ratio")
    if aspect_ratio is not None and aspect_ratio not in PIXVERSE_V7_ASPECT_RATIOS:
        raise ValueError(f'"aspect_ratio" must be one of {PIXVERSE_V7_ASPECT_RATIOS} (no adaptive/auto).')

    resolution = payload.get("resolution")
    if resolution is not None:
        normalized = "2K" if isinstance(resolution, str) and resolution.lower() == "2k" else resolution
        if normalized not in PIXVERSE_V7_RESOLUTIONS:
            raise ValueError(f'"resolution" must be one of {PIXVERSE_V7_RESOLUTIONS}.')

    generate_audio = payload.get("generate_audio")
    if generate_audio is not None and not isinstance(generate_audio, bool):
        raise ValueError('"generate_audio" must be a boolean.')

    callback_url = payload.get("callback_url")
    if callback_url is not None:
        if not isinstance(callback_url, str) or not callback_url.startswith("https://") or len(callback_url) > 2048:
            raise ValueError('"callback_url" must be a public https:// URL of at most 2048 characters.')


def upload_file(file_path: str | pathlib.Path, api_key: str | None = None) -> Dict[str, Any]:
    """Upload a local image, MP4/MOV video, or audio file to POST /v1/files."""
    key = (api_key or os.environ.get("BEATAPI_API_KEY", "")).strip()
    if not key:
        raise RuntimeError("Set BEATAPI_API_KEY from https://beatapi.io/dashboard/apikeys")
    target = pathlib.Path(file_path).resolve()
    ext = target.suffix.lower()
    mime = MIME_BY_EXT.get(ext)
    if not mime:
        raise ValueError(f'Unsupported extension "{ext}". Allowed: {", ".join(sorted(MIME_BY_EXT))}')
    raw = target.read_bytes()
    if not raw:
        raise ValueError(f"File {target} is empty.")
    req = urllib.request.Request(
        f"{BASE_URL}/v1/files",
        data=raw,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": mime,
            "Content-Length": str(len(raw)),
            "User-Agent": "beatapi-pixverse-v7-python/1.0.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        body = json.loads(resp.read().decode("utf-8"))
        return body.get("data", body)


def create_task(
    payload: Dict[str, Any],
    api_key: str | None = None,
    *,
    idempotency_key: str | None = None,
    reference_video_seconds: Sequence[float] | None = None,
) -> Dict[str, Any]:
    key = (api_key or os.environ.get("BEATAPI_API_KEY", "")).strip()
    if not key:
        raise RuntimeError("Set BEATAPI_API_KEY from https://beatapi.io/dashboard/apikeys")
    body = {"model": DEFAULT_MODEL, **payload}
    validate_pixverse_v7_payload(body, reference_video_seconds=reference_video_seconds)
    req = urllib.request.Request(
        f"{BASE_URL}{ENDPOINT}",
        data=json.dumps(body).encode("utf-8"),
        headers=_headers(key, idempotency=True, idempotency_key=idempotency_key),
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))["data"]


def get_task(task_id: str, api_key: str | None = None) -> Dict[str, Any]:
    key = (api_key or os.environ.get("BEATAPI_API_KEY", "")).strip()
    if not key:
        raise RuntimeError("Set BEATAPI_API_KEY from https://beatapi.io/dashboard/apikeys")
    req = urllib.request.Request(f"{BASE_URL}/v1/tasks/{task_id}", headers=_headers(key), method="GET")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))["data"]


def wait_for_task(task_id: str, api_key: str | None = None, timeout: int = 1800) -> Dict[str, Any]:
    deadline = time.time() + timeout
    while True:
        task = get_task(task_id, api_key=api_key)
        if task.get("status") in ("succeeded", "failed", "canceled"):
            return task
        if time.time() >= deadline:
            raise TimeoutError(f"Task {task_id} still {task.get('status')} after {timeout}s")
        time.sleep(max(4, min(15, int(task.get("poll_after_seconds") or 8))))


if __name__ == "__main__":
    sample: Dict[str, Any] = {
        "model": DEFAULT_MODEL,
        "prompt": "The glass bottle from the reference image turns slowly on a stone pedestal, soft studio light, the camera orbits it.",
        "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
        "duration": 5,
        "aspect_ratio": "16:9",
        "resolution": "720p",
        "generate_audio": True,
    }
    created = create_task(sample)
    print("Submitted task:", created["id"])
    result = wait_for_task(created["id"])
    print(json.dumps(result, indent=2))
