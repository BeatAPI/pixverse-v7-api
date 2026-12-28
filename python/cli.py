# [INPUT]: JSON 参数与同包 client
# [OUTPUT]: main 提交任务并按需等待
# [POS]: beatapi-pixverse-v7 的命令行入口
# [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
import argparse
import json
from urllib.error import URLError

from .client import DEFAULT_MODEL, create_task, wait_for_task


def main(argv=None):
    parser = argparse.ArgumentParser(description="Submit a BeatAPI pixverse-v7 task.")
    parser.add_argument("payload", type=json.loads, help="JSON request object")
    parser.add_argument("--wait", action="store_true", help="Poll until the task finishes")
    args = parser.parse_args(argv)
    if not isinstance(args.payload, dict):
        parser.error("Expected a JSON object")
    try:
        task = create_task({"model": DEFAULT_MODEL, **args.payload})
        if args.wait:
            task = wait_for_task(task["id"])
    except (ValueError, RuntimeError, URLError, TimeoutError) as exc:
        parser.exit(1, f"{exc}\n")
    print(json.dumps(task, ensure_ascii=False))
    return 1 if task.get("status") in ("failed", "canceled") else 0
