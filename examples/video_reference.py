"""PixVerse V7 API example: reference video motion/camera transfer (billed: output + ref seconds)."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from python.client import calculate_billable_seconds, create_task, wait_for_task


def main() -> None:
    # Example: 10s output with a 10s reference video -> 10 + 10 = 20 billable seconds
    estimate = calculate_billable_seconds(duration=10, reference_video_seconds=[10.0])
    print("Billable seconds preview:", json.dumps(estimate))

    task = create_task(
        {
            "model": "pixverse-v7",
            "prompt": (
                "Follow the camera movement and pacing of the reference video, "
                "but set the scene in a snowy mountain village at dawn."
            ),
            "reference_videos": [
                "https://cdn.beatapi.io/samples/trailer.mp4",
            ],
            "duration": 10,
            "aspect_ratio": "16:9",
            "resolution": "720p",
            "generate_audio": True,
        },
        reference_video_seconds=[10.0],
    )
    print("Submitted video-reference task:", task["id"])
    done = wait_for_task(task["id"])
    print(json.dumps(done, indent=2))


if __name__ == "__main__":
    main()
