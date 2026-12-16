import unittest

from python.client import (
    PIXVERSE_V7_ASPECT_RATIOS,
    PIXVERSE_V7_MODEL,
    PIXVERSE_V7_RESOLUTIONS,
    calculate_billable_seconds,
    validate_pixverse_v7_payload,
)


class TestPixVerseV7ClientValidation(unittest.TestCase):
    def test_valid_image_reference_payload(self):
        validate_pixverse_v7_payload(
            {
                "model": PIXVERSE_V7_MODEL,
                "prompt": "A glass bottle turns slowly on a stone pedestal under soft studio light.",
                "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                "duration": 5,
                "aspect_ratio": "16:9",
                "resolution": "720p",
                "generate_audio": True,
            }
        )

    def test_valid_audio_only_reference_and_2k_resolution(self):
        validate_pixverse_v7_payload(
            {
                "model": PIXVERSE_V7_MODEL,
                "prompt": "Abstract neon waves pulsing in sync with the soundtrack.",
                "reference_audios": ["https://cdn.beatapi.io/samples/neon-singer-preview.mp3"],
                "duration": 15,
                "aspect_ratio": "2:3",
                "resolution": "2K",
                "generate_audio": False,
            }
        )

    def test_rejects_text_only_without_references(self):
        with self.assertRaisesRegex(ValueError, "reference-driven"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "No references provided",
                    "duration": 5,
                }
            )

    def test_rejects_forbidden_images_field(self):
        with self.assertRaisesRegex(ValueError, 'field "images" is not supported'):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "Invalid first/last frame field",
                    "images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                    "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                }
            )

    def test_rejects_invalid_duration_aspect_ratio_and_resolution(self):
        with self.assertRaisesRegex(ValueError, "duration"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "Too long",
                    "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                    "duration": 61,
                }
            )
        with self.assertRaisesRegex(ValueError, "aspect_ratio"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "Unsupported adaptive aspect ratio",
                    "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                    "aspect_ratio": "adaptive",
                }
            )
        with self.assertRaisesRegex(ValueError, "resolution"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "Unsupported 4K",
                    "reference_images": ["https://cdn.beatapi.io/samples/smart-bottle.png"],
                    "resolution": "4K",
                }
            )

    def test_rejects_too_many_references_or_non_https(self):
        with self.assertRaisesRegex(ValueError, "reference_images"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "31 images",
                    "reference_images": [f"https://example.com/{i}.png" for i in range(31)],
                }
            )
        with self.assertRaisesRegex(ValueError, "https://"):
            validate_pixverse_v7_payload(
                {
                    "model": PIXVERSE_V7_MODEL,
                    "prompt": "Non-HTTPS reference",
                    "reference_videos": ["http://example.com/clip.mp4"],
                }
            )

    def test_billable_seconds_rounding_and_limits(self):
        # 1.2 + 1.3 = 2.5 -> ceil = 3 -> 5 + 3 = 8
        calc = calculate_billable_seconds(5, [1.2, 1.3])
        self.assertEqual(calc["reference_video_billed_seconds"], 3)
        self.assertEqual(calc["billable_seconds"], 8)

        # 10s output + 10s ref video = 20
        calc2 = calculate_billable_seconds(10, [10.0])
        self.assertEqual(calc2["billable_seconds"], 20)

        # Reference videos longer than duration must fail
        with self.assertRaisesRegex(ValueError, "longer than"):
            calculate_billable_seconds(5, [3.0, 3.2])

    def test_enums_match_contract(self):
        self.assertEqual(PIXVERSE_V7_ASPECT_RATIOS, ("16:9", "9:16", "1:1", "4:3", "3:4", "3:2", "2:3"))
        self.assertEqual(PIXVERSE_V7_RESOLUTIONS, ("480p", "720p", "1080p", "2K"))


if __name__ == "__main__":
    unittest.main()
