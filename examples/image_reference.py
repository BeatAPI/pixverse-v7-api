"""PixVerse V7 API example: image reference to 720p video with synced audio."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from python.client import create_task, wait_for_task


def main() -> None:
    task = create_task(
        {
            "model": "pixverse-v7",
            "prompt": (
                "The glass bottle from the reference image turns slowly on a stone pedestal, "
                "soft studio light, the camera orbits it smoothly."
            ),
            "reference_images": [
                "https://cdn.beatapi.io/samples/smart-bottle.png",
            ],
            "duration": 5,
            "aspect_ratio": "16:9",
            "resolution": "720p",
            "generate_audio": True,
        }
    )
    print("Submitted image-reference task:", task["id"])
    done = wait_for_task(task["id"])
    print(json.dumps(done, indent=2))


if __name__ == "__main__":
    main()
