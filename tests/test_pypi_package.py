# [INPUT]: 模拟的任务创建和轮询响应
# [OUTPUT]: 命令行请求与退出码断言
# [POS]: 离线验证 SDK 的 HTTP 契约
# [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
import io
import json
import os
import unittest
from unittest.mock import patch

from python import client
from python.cli import main


class PackageTests(unittest.TestCase):
    @patch.dict(os.environ, BEATAPI_API_KEY="fixture")
    @patch("urllib.request.urlopen")
    def test_submit_and_wait(self, send):
        send.side_effect = [
            io.BytesIO(b'{"data":{"id":"task_1"}}'),
            io.BytesIO(b'{"data":{"status":"succeeded"}}'),
        ]
        payload = {
            "prompt": "The glass bottle turns slowly on a stone pedestal.",
            "reference_images": [
                "https://cdn.beatapi.io/samples/smart-bottle.png"
            ],
            "duration": 5,
            "aspect_ratio": "16:9",
            "resolution": "720p",
            "generate_audio": True
        }
        with patch("sys.stdout", new_callable=io.StringIO) as out:
            self.assertEqual(main([json.dumps(payload), "--wait"]), 0)
            self.assertEqual(json.loads(out.getvalue())["status"], "succeeded")
        post, poll = [call.args[0] for call in send.call_args_list]
        self.assertEqual(post.method, "POST")
        self.assertEqual(post.full_url, client.BASE_URL + "/v1/videos/tasks")
        self.assertEqual(post.get_header("Authorization"), "Bearer fixture")
        self.assertEqual(json.loads(post.data), {"model": "pixverse-v7", **payload})
        self.assertEqual(poll.method, "GET")
        self.assertEqual(poll.full_url, client.BASE_URL + "/v1/tasks/task_1")

    @patch("urllib.request.urlopen")
    def test_reject_non_object(self, send):
        with patch("sys.stderr", new_callable=io.StringIO), self.assertRaises(SystemExit) as error:
            main(["[]"])
        self.assertEqual(error.exception.code, 2)
        send.assert_not_called()
