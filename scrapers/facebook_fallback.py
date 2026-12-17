"""Read a single Facebook group in the legacy fallback's private Python runtime."""
import json
import sys
from contextlib import redirect_stdout
from datetime import datetime, timezone
from itertools import islice


def post_fields(post):
    fields = {key: post.get(key) for key in ("text", "post_url", "post_id", "username", "user_url")}
    timestamp = post.get("time")
    if isinstance(timestamp, datetime):
        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)
        timestamp = timestamp.astimezone(timezone.utc).isoformat()
    fields["time"] = timestamp
    return fields


def main():
    request = json.load(sys.stdin)
    # Keep third-party progress output separate from the JSON response.
    with redirect_stdout(sys.stderr):
        from facebook_scraper import get_posts

        posts = get_posts(group=request["group"], pages=2, cookies=request["cookies"])
        result = [post_fields(post) for post in islice(posts, 50)]
    json.dump(result, sys.stdout)


if __name__ == "__main__":
    main()
