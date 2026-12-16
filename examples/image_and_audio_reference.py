"""PixVerse V7 API example: character reference image + music audio clip (1080p 9:16)."""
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
                "The singer from the reference image performs on a neon stage in time with the music, "
                "warm spotlights, slow orbiting camera."
            ),
            "reference_images": [
                "https://cdn.beatapi.io/samples/neon-singer.png",
            ],
            "reference_audios": [
                "https://cdn.beatapi.io/samples/neon-singer-preview.mp3",
            ],
            "duration": 8,
            "aspect_ratio": "9:16",
            "resolution": "1080p",
            "generate_audio": True,
        }
    )
    print("Submitted image+audio reference task:", task["id"])
    done = wait_for_task(task["id"])
    print(json.dumps(done, indent=2))


if __name__ == "__main__":
    main()
