"""Internal bridge to the owner's GitHub scrapers.

GET /search?source=<id>&q=<phrase>&lang=<code> returns {"items": [{text, url, externalId, published, author, authorUrl}]}.
Read-only: nothing here posts, likes or messages. Secrets come from the environment and ./secrets (mounted read-only).
"""
import json
import os
import re
import subprocess
import tempfile
import threading
import time
import urllib.parse
import urllib.error
import urllib.request
from datetime import datetime, timezone
from functools import wraps
from itertools import islice
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

env = os.environ.get
SECRETS = "/secrets"
TW, IG = "http://127.0.0.1:8001", "http://127.0.0.1:8002"


def iso(v):
    if v in (None, ""):
        return None
    if isinstance(v, (int, float)):
        return datetime.fromtimestamp(v, timezone.utc).isoformat()
    if isinstance(v, datetime):
        return (v if v.tzinfo else v.replace(tzinfo=timezone.utc)).isoformat()
    for fmt in ("%a %b %d %H:%M:%S %z %Y",):  # X/Twitter style
        try:
            return datetime.strptime(v, fmt).isoformat()
        except ValueError:
            pass
    return str(v)[:50]


def item(text, url=None, eid=None, published=None, author=None, author_url=None):
    # Empty fields are left out: the worker treats them as optional, not null.
    return {k: v for k, v in {
        "text": (text or "").strip()[:6000],
        "url": url or None,
        "externalId": str(eid)[:400] if eid else None,
        "published": iso(published),
        "author": (author or None) and str(author)[:120],
        "authorUrl": author_url if author_url and str(author_url).startswith("https://") else None,
    }.items() if v}


def secret(name):
    path = os.path.join(SECRETS, os.path.basename(env(name) or ""))
    if not env(name) or not os.path.isfile(path):
        raise RuntimeError(f"{name}: put the file in the secrets folder and its name in .env.local")
    return path


def get_json(base, path, timeout=60, **params):
    url = base + path + "?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.load(r)


# --- deedy5/ddgs: DuckDuckGo, Bing, Brave and others, no key -------------------------------
def duckduckgo(q, lang):
    from ddgs import DDGS
    from ddgs.exceptions import DDGSException

    # Named engines only: Brave does not resolve from this network.
    # Mojeek in the pinned package ignores timelimit. A literal no-match
    # response should not put the whole connector in a day-long cooldown.
    try:
        rows = DDGS().text(q, region="wt-wt", timelimit="w", max_results=25,
                           backend="duckduckgo, bing, google, yahoo")
    except DDGSException as exc:
        if str(exc) == "No results found.":
            return []
        raise
    ads = ("aclick", "/aclk", "doubleclick", "googleadservices")
    return [item(f"{r.get('title', '')} {r.get('body', '')}", r.get("href"), published=r.get("published_at") or r.get("published")) for r in rows
            if not any(a in (r.get("href") or "") for a in ads)]


# --- XD-MHLOO/facebook-gql-scraper: Facebook post search and groups --------------------------
def fb_context():
    import facebook_gql_scraper as fgs

    # The library discovers Facebook query ids once (about 3 minutes) and caches them in the state file,
    # which lives on the scraper-state volume so restarts do not repeat it.
    return fgs, fgs.FacebookContext(cookies_file=secret("FACEBOOK_COOKIES"), state_file="/state/facebook_state.json", quiet=True)


def facebook_bridge(fetch):
    # The SDK may raise during context startup, page iteration or lazy field reads.
    # Return only a status. The worker owns retries and provider cooldowns.
    @wraps(fetch)
    def wrapped(q, lang):
        import facebook_gql_scraper as fgs
        try:
            return fetch(q, lang)
        except fgs.RateLimitExceededError:
            code = 429
        except (fgs.SessionExpiredError, fgs.LoginRequiredError):
            code = 401
        except fgs.FacebookAccessException:
            code = 403
        raise urllib.error.HTTPError("", code, "Facebook unavailable", {}, None)
    return wrapped


def attr(o, name):
    # One deleted author should not discard the post. Other errors must surface.
    import facebook_gql_scraper as fgs
    try:
        return getattr(o, name, None)
    except (fgs.FacebookNotFoundError, fgs.EmptyNodeError):
        return None


def fb_post(p):
    author = attr(p, "owner") or attr(p, "author")
    return item(
        attr(p, "text"),
        attr(p, "url"),
        attr(p, "id"),
        attr(p, "created_time") or attr(p, "creation_time"),
        attr(author, "display_name") or attr(author, "name"),
        attr(author, "url"),
    )


@facebook_bridge
def fbsearch(q, lang):
    fgs, ctx = fb_context()
    found = fgs.SearchEngine(ctx).general.search(q, filter_type="post")
    return [fb_post(p) for p in islice(found, 25)]


# --- facebook groups: gql scraper first, kevinzg/facebook-scraper as fallback ---------------
@facebook_bridge
def fbgroups(q, lang):
    out = []
    groups = [g.strip() for g in (env("FACEBOOK_GROUPS") or "").split(",") if g.strip()]
    # 10 groups per run, the next 10 each hour: every group is read regularly without loading all at once.
    start = (int(time.time() // 3600) * 10) % max(len(groups), 1)
    fgs, ctx = fb_context()
    errors = 0
    batches = []
    for gid in (groups + groups)[start:start + min(10, len(groups))]:
        first = len(out)
        try:
            group = fgs.Group.from_group_id(ctx, group_id=gid) if gid.isdigit() else fgs.Group.from_groupname(ctx, groupname=gid)
            out += [fb_post(p) for p in islice(group.get_posts(), 10)]
        except (fgs.FacebookNotFoundError, fgs.EmptyNodeError):
            errors += 1
        except (fgs.SchemaChangedError, fgs.DocIdStillInvalidError):
            # Only use the isolated legacy reader for SDK compatibility errors.
            try:
                result = subprocess.run(
                    ["/opt/facebook/bin/python", "-I", "/opt/facebook_fallback.py"],
                    input=json.dumps({"group": gid, "cookies": secret("FACEBOOK_COOKIES")}),
                    text=True, capture_output=True, check=True, timeout=30,
                    env={"HOME": "/home/scraper", "PATH": "/usr/local/bin:/usr/bin:/bin"},
                )
                for p in json.loads(result.stdout):
                    out.append(item(p.get("text"), p.get("post_url"), p.get("post_id"), p.get("time"), p.get("username"), p.get("user_url")))
            except Exception:
                errors += 1
        batches.append(out[first:])
    # One bad group must not hide the others; fail only when every group failed.
    if errors and not out:
        raise RuntimeError("Facebook groups unavailable")
    return group_results(batches)


def group_results(batches):
    # The response is capped at 50 rows. Interleave groups within each
    # freshness tier so later groups get a chance even on a full page.
    import itertools
    now = time.time()
    def recent(row):
        try:
            timestamp = datetime.fromisoformat(row["published"]).timestamp()
            return 0 <= now - timestamp <= 7 * 86400
        except (ValueError, KeyError, TypeError, OverflowError, OSError):
            return False
    return [r for tier in (True, False)
            for group in itertools.zip_longest(*[[r for r in batch if recent(r) == tier] for batch in batches])
            for r in group if r]


# --- misterzaidxpy/reddipy: Reddit search with the reddit_session cookie ---------------------
def reddit(q, lang):
    from reddipy import Reddit

    posts = Reddit(cookie=env("REDDIT_SESSION")).search(q, sort="new", time_filter="week", limit=25)
    out = []
    for p in posts:
        link = getattr(p, "permalink", "") or ""
        author = getattr(p, "author", None)
        out.append(
            item(
                f"{getattr(p, 'title', '')} {getattr(p, 'selftext', '') or getattr(p, 'body', '') or ''}",
                ("https://www.reddit.com" + link) if link.startswith("/") else (link or getattr(p, "url", None)),
                getattr(p, "id", None),
                getattr(p, "created_utc", None),
                author,
                f"https://www.reddit.com/user/{author}" if author and author != "[deleted]" else None,
            )
        )
    return out


# --- proxidize/x-scraper: X search through a logged-in Chromium (no proxy, no OpenAI) --------
x_lock = threading.Lock()


def x_config(tmp):
    path = os.path.join(tmp, "config.ini")
    with open(path, "w") as f:
        f.write(
            "[TWITTER]\nusername = {}\nemail = {}\npassword = {}\n\n[SCRAPING]\noutput_directory = /opt/x/data\n"
            "max_tweets_per_session = 40\n\n[PROXY]\nenable_proxy_rotation = false\n".format(
                env("X_USERNAME", ""), env("X_EMAIL", ""), env("X_PASSWORD", "")
            )
        )
    return path


def x(q, lang):
    with x_lock, tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "result.json")
        subprocess.run(
            ["python", "main.py", "--config", x_config(tmp), "search", "-q", q, "-n", "20", "-t", "Latest", "--no-analyze", "-o", out],
            env={k: os.environ[k] for k in ("HOME", "PATH", "PLAYWRIGHT_BROWSERS_PATH") if k in os.environ},
            cwd="/opt/x", timeout=100, check=True, capture_output=True,
        )
        tweets = json.load(open(out)).get("tweets", [])
    return [
        item(t.get("text"), f"https://x.com/{t.get('user', {}).get('username', 'i')}/status/{t.get('id')}", t.get("id"),
             t.get("created_at"), t.get("user", {}).get("username"), f"https://x.com/{t.get('user', {}).get('username')}")
        for t in tweets
    ]


# --- omkarcloud/twitter-scraper and instagram-scraper, run locally ----------------------------
def tweets_of(data):
    rows = data.get("tweets") or data.get("results") or data.get("data") or []
    return [
        item(t.get("text") or t.get("full_text"), t.get("url"), t.get("id"), t.get("created_at"),
             (t.get("user") or t.get("author") or {}).get("username"), None)
        for t in rows if isinstance(t, dict)
    ]


def xcommunity(q, lang):
    out = []
    for cid in [c.strip() for c in (env("X_COMMUNITIES") or "").split(",") if c.strip()]:
        out += tweets_of(get_json(TW, "/communities/tweets", community=cid, count=40))
    return out


def ig_published(value):
    # The pinned parser turns taken_at into published_at (ISO UTC). Older
    # payloads carry Unix seconds or milliseconds. Never infer from fetch time.
    try:
        if isinstance(value, str):
            value = value.strip()
            if re.fullmatch(r"[0-9]{10}(?:[0-9]{3})?", value):
                value = int(value)
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            if 10**12 <= value < 10**13:
                value /= 1000
            if not 10**9 <= value < 10**10:
                return None
            dt = datetime.fromtimestamp(value, timezone.utc)
        elif isinstance(value, str):
            dt = datetime.fromisoformat(value)
            if dt.tzinfo is None:
                return None
            dt = dt.astimezone(timezone.utc)
        else:
            return None
        return dt if dt <= datetime.now(timezone.utc) else None
    except (ValueError, OverflowError, OSError):
        return None


def ig_post_date(p):
    # Details and list rows may use different generations of the same fields.
    # An explicit invalid or future timestamp cannot be replaced by another.
    for key in ("published_at", "taken_at", "timestamp"):
        if p.get(key) not in (None, ""):
            return ig_published(p[key])


def ig_post(p):
    owner = p.get("owner") or p.get("user")
    user = owner.get("username") if isinstance(owner, dict) else None
    if not isinstance(user, str) or not re.fullmatch(r"[A-Za-z0-9_.]{1,30}", user):
        user = None
    caption = p.get("caption")
    if isinstance(caption, dict):
        caption = caption.get("text")
    code = p.get("shortcode") or p.get("code")
    url = p.get("link") or p.get("url")
    if not isinstance(url, str) or not re.fullmatch(r"https://(?:www\.)?instagram\.com/(?:p|reel|tv)/[\w-]+/?", url):
        url = f"https://www.instagram.com/p/{code}/" if isinstance(code, str) and re.fullmatch(r"[\w-]+", code) else None
    published = ig_post_date(p)
    return item(caption if isinstance(caption, str) else None, url, p.get("id") or code,
                published, user, f"https://www.instagram.com/{user}/" if user else None)


def ighashtags(q, lang):
    params = {"tag": q}
    out = []
    candidates = []
    deadline = time.monotonic() + 145
    # Two local requests at most, within the worker timeout. Propagate HTTP
    # errors to the scheduler instead of retrying a throttled page here.
    for _ in range(2):
        data = get_json(IG, "/hashtags/posts", **params)
        rows = data.get("posts") or data.get("results") or data.get("data") or []
        for p in rows:
            if not isinstance(p, dict):
                continue
            row = ig_post(p)
            out.append(row)
            # The ranked endpoint often includes a null date. Follow only a
            # public permalink with both identifiers, never a supplied URL.
            if (all(p.get(field) is None for field in ("published_at", "taken_at", "timestamp"))
                    and "published" not in row and p.get("id")
                    and p.get("link") == row.get("url") and row.get("url")
                    and isinstance(p.get("code"), str) and re.fullmatch(r"[\w-]+", p["code"])
                    and len(row.get("text", "")) >= 4 and not (isinstance(p.get("owner"), dict)
                    and p["owner"].get("is_private"))):
                candidates.append((row, p["code"]))
        cursor = data.get("next_cursor")
        if data.get("has_more") is not True or not isinstance(cursor, str) or not cursor or len(out) >= 50:
            break
        params["cursor"] = cursor
    # Keep the request budget small. Prefer likely questions in any language.
    candidates.sort(key=lambda pair: not re.search(r"[?？؟]|\b(need|seeking|looking for|busco|necesito|procuro|cherche)\b",
                                                   pair[0]["text"], re.I))
    for row, code in candidates[:3]:
        remaining = deadline - time.monotonic()
        if remaining < 2:
            break
        try:
            detail = get_json(IG, "/posts/details", timeout=min(25, remaining), post=code)
            if isinstance(detail, dict) and detail.get("code") == code and str(detail.get("id")) == row["externalId"]:
                published = ig_post_date(detail)
                if published:
                    row["published"] = iso(published)
        except urllib.error.HTTPError as error:
            if error.code in (401, 402, 403, 407, 429, 451, 503):
                raise
        except (OSError, ValueError):
            break
    return out


SOURCES = {"duckduckgo": duckduckgo, "fbsearch": fbsearch, "fbgroups": fbgroups, "reddit": reddit,
           "x": x, "xcommunity": xcommunity, "ighashtags": ighashtags}


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        # adbar/trafilatura: main text of a page the worker already fetched through its public-address guard.
        size = int(self.headers.get("Content-Length") or 0)
        if self.path != "/extract" or not 0 < size <= 2_000_000:
            return self.reply(404, {"error": "unknown"})
        import trafilatura

        body = json.loads(self.rfile.read(size))
        text = trafilatura.extract(body.get("html", ""), url=body.get("url"), include_comments=False, include_tables=False)
        self.reply(200, {"text": (text or "")[:20000]})

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        qs = dict(urllib.parse.parse_qsl(u.query))
        if u.path == "/health":
            return self.reply(200, {"ok": True})
        fn = SOURCES.get(qs.get("source", ""))
        if u.path != "/search" or not fn:
            return self.reply(404, {"error": "unknown source"})
        try:
            items = [i for i in fn(qs.get("q", ""), qs.get("lang", "en")) if len(i.get("text", "")) >= 4]
            self.reply(200, {"items": items[:50]})
        except urllib.error.HTTPError as e:
            code = e.code if e.code in (401, 402, 403, 407, 429, 451, 503) else 502
            wait = (e.headers or {}).get("Retry-After", "") if code in (429, 503) else ""
            self.reply(code, {"error": "Upstream request failed"}, wait)
        except Exception:
            self.reply(502, {"error": "Source request failed"})

    def reply(self, code, body, wait=""):
        data = json.dumps(body, default=str).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        # Pass only delay seconds or a GMT date. The worker validates the date and applies its floor.
        if re.fullmatch(r"[0-9]{1,29}|[A-Z][a-z]{2}, [0-9]{2} [A-Z][a-z]{2} [0-9]{4} [0-9]{2}:[0-9]{2}:[0-9]{2} GMT", wait):
            self.send_header("Retry-After", wait)
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    # The two omkarcloud APIs run as local child processes on fixed loopback ports.
    for folder, port in (("/opt/tw", 8001), ("/opt/ig", 8002)):
        subprocess.Popen(["python", "run.py"], cwd=folder, env={"HOME": env("HOME"), "PATH": env("PATH"), "PORT": str(port)})
    time.sleep(1)
    ThreadingHTTPServer(("0.0.0.0", 8090), Handler).serve_forever()
