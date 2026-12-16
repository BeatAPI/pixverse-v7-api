"""PixVerse V7 API example: upload a local reference image via POST /v1/files, then generate video."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from python.client import create_task, upload_file, wait_for_task


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python3 examples/upload_and_generate.py /path/to/reference.png")

    uploaded = upload_file(sys.argv[1])
    print("Uploaded reference URL:", uploaded["url"])

    task = create_task(
        {
            "model": "pixverse-v7",
            "prompt": "Slow cinematic orbit around the subject from the reference image, crisp studio lighting.",
            "reference_images": [uploaded["url"]],
            "duration": 5,
            "aspect_ratio": "16:9",
            "resolution": "1080p",
            "generate_audio": True,
        }
    )
    print("Submitted task:", task["id"])
    done = wait_for_task(task["id"])
    print(json.dumps(done, indent=2))


if __name__ == "__main__":
    main()
