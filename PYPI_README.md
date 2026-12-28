# beatapi-pixverse-v7

Python client for the [PixVerse V7 API](https://beatapi.io/pixverse-v7-api) on BeatAPI. Generate videos programmatically through a lightweight wrapper authenticated with `BEATAPI_API_KEY`.

See full request fields and response details in the [PixVerse V7 API Documentation](https://beatapi.io/docs/api-reference/video-api/pixverse-v7) and review current pay-as-you-go rates on [BeatAPI Pricing](https://beatapi.io/pricing).

## Installation

```bash
python -m pip install beatapi-pixverse-v7
export BEATAPI_API_KEY="your-api-key"
```

## Python

```python
from beatapi_pixverse_v7 import create_task, wait_for_task

task = create_task({
    "model": "pixverse-v7",
    "prompt": "The glass bottle turns slowly on a stone pedestal.",
    "reference_images": [
        "https://cdn.beatapi.io/samples/smart-bottle.png"
    ],
    "duration": 5,
    "aspect_ratio": "16:9",
    "resolution": "720p",
    "generate_audio": True
})
print(task["id"])
print(wait_for_task(task["id"]))
```

## CLI

Omit `--wait` to return the submitted task immediately.

```bash
beatapi-pixverse-v7 --wait '{"prompt":"The glass bottle turns slowly on a stone pedestal.","reference_images":["https://cdn.beatapi.io/samples/smart-bottle.png"],"duration":5,"aspect_ratio":"16:9","resolution":"720p","generate_audio":true}'
```

## Pricing snapshot

Billable seconds equal `duration + ceil(sum(reference_video_seconds))`. Image and audio references add no seconds. Include at least one reference.

## Resources

- **Model Page**: [PixVerse V7 API](https://beatapi.io/pixverse-v7-api)
- **Pricing**: [BeatAPI Pricing](https://beatapi.io/pricing)
- **API Reference**: [PixVerse V7 API Documentation](https://beatapi.io/docs/api-reference/video-api/pixverse-v7)
- **Repository**: [BeatAPI/pixverse-v7-api on GitHub](https://github.com/BeatAPI/pixverse-v7-api)
- **Issues**: [BeatAPI/pixverse-v7-api issues](https://github.com/BeatAPI/pixverse-v7-api/issues)
