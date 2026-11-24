# Loaded in Pyodide before every activity in the web expedition.
# The runner defines SITE_JSON first: every simulated website as
# {host: {path: text or "data:<type>;base64,..."}}, built from sites/<host>/
# (content/expeditions/web/tools/build_sites.py generates them).
#
# Provides a fake `requests` module (no real network: browsers block most
# cross-site requests anyway) and helpers that activity checks can use:
#   B, T        base URLs of PythoniaTrails and TrailTalk
#   SITES, SITE every site's pages; SITE is PythoniaTrails' alone
#   LOG         every URL requested during the current run
#   norm(u)     URL without #fragment, with "/" for an empty path
#   short(u)    PythoniaTrails URLs as just the path, for friendly messages
#   page(u)     the stored text of a page (None if missing), for computing answers
# Each activity's check(ns, out) gets the student's namespace and printed
# output, and returns (passed: bool, message: str).

import base64
import json
import sys
import types
from urllib.parse import urldefrag, urlparse

SITES = json.loads(SITE_JSON)  # noqa: F821 (defined by the runner)
HOST = "pythoniatrails.test"
B = "https://" + HOST
T = "https://trailtalk.test"
SITE = SITES[HOST]
LOG = []
MAX_REQUESTS = 1000  # catches runaway crawlers; a full correct crawl uses ~100
NOT_FOUND = "<html><head><title>404</title></head><body><h1>Trail not found</h1></body></html>"


class HTTPError(Exception):
    pass


def _lookup(host, path):
    pages = SITES.get(host, {})
    for p in (path, path.rstrip("/") + "/"):
        if p in pages:
            return pages[p]
    return None


class Response:
    def __init__(self, url, status_code, body):
        self.url, self.status_code = url, status_code
        if body.startswith("data:"):
            kind, data = body[5:].split(";base64,", 1)
            self.content = base64.b64decode(data)
            self.text = ""
            ctype = kind
        else:
            self.text = body
            self.content = body.encode()
            ctype = "text/plain" if urlparse(url).path.endswith(".txt") else "text/html"
        self.ok = status_code < 400
        self.headers = {"Content-Type": ctype}

    def raise_for_status(self):
        if not self.ok:
            raise HTTPError(f"{self.status_code} Client Error: Not Found for url: {self.url}")

    def __repr__(self):
        return f"<Response [{self.status_code}]>"


def get(url, *args, **kwargs):
    if not isinstance(url, str):
        raise TypeError(f"url must be a string, not {type(url).__name__}")
    url, _ = urldefrag(url)
    p = urlparse(url)
    if p.scheme not in ("http", "https"):
        raise ValueError(f"Invalid URL {url!r}: No scheme supplied. Perhaps you meant https://{url}?")
    if p.hostname not in SITES:
        raise ConnectionError(f"Can't reach {p.hostname}. This practice sandbox only has {', '.join(SITES)}.")
    LOG.append(url)
    if len(LOG) > MAX_REQUESTS:
        raise RuntimeError(f"Over {MAX_REQUESTS} requests in one run. Is your crawler visiting the same pages over and over?")
    body = _lookup(p.hostname, p.path or "/")
    if body is None:
        return Response(url, 404, NOT_FOUND)
    return Response(url, 200, body)


requests_mod = types.ModuleType("requests")
exceptions_mod = types.ModuleType("requests.exceptions")
exceptions_mod.HTTPError = HTTPError
exceptions_mod.ConnectionError = ConnectionError
requests_mod.get = get
requests_mod.Response = Response
requests_mod.HTTPError = HTTPError
requests_mod.exceptions = exceptions_mod
sys.modules["requests"] = requests_mod
sys.modules["requests.exceptions"] = exceptions_mod


def norm(u):
    u, _ = urldefrag(str(u))
    p = urlparse(u)
    return f"{p.scheme}://{p.netloc}{p.path or '/'}"


def short(u):
    return str(u).replace(B, "") or "/"


def page(u):
    p = urlparse(str(u))
    return _lookup(p.hostname, p.path or "/")
