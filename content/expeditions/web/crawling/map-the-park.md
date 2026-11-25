---
# Graded-work caution: close to Project 04 Part 4's main loop. Kept to the
# park site and to a set of pages (no link counting, no plots).
id: crawling-01
version: 2
title: Map the whole park
stage: checkpoint
type: finish
difficulty: hard
sources:
  - rq/web-scraping#crawling-multiple-pages
  - rq/web-scraping#filtering-scope
  - rq/intro-to-www#status-codes
  - lab/web-scraping#Q1
  - project/04#part-4-task-1
  - project/04#part-4-task-3
  - lecture/l24
uses: [get_links, is_allowed]
provides: [crawl]
remember:
  title: "Writing a crawler"
  question: "What keeps a crawler from looping forever, and what keeps it on one website?"
---

## Story

Time to map every public page on PythoniaTrails, starting from the homepage
and following signposts. Ruth's rules: stay on our website, stay out of the
areas `robots.txt` forbids, and only keep pages that actually exist.

## Learn

A crawler keeps a list of pages *to visit* and a set of pages *already
visited*. Take a URL off the list, skip it if you've seen it, fetch it, then
add its links to the to-visit list.

Two functions you already wrote, to reuse here:

- `get_links(url)` returns a list of the full address of every link on the
  page.
- `is_allowed(url)` returns `True` if `robots.txt` lets you visit the URL,
  `False` if not.

## Task

Write `crawl(start)` that returns a **set** of every page it successfully
visited. Only visit pages that are on `pythoniatrails.test`, allowed by
robots.txt, and return `status_code == 200`.

```python starter
import requests
from urllib.parse import urlparse

def crawl(start):
    to_visit = [start]
    visited = set()
    while to_visit:
        url = to_visit.pop()
        # TODO: skip pages you've seen, other websites, and disallowed pages
        # TODO: fetch the page; only keep it if status_code is 200
        # TODO: add its links to to_visit
    return visited

pages = crawl("https://pythoniatrails.test/")
print(len(pages), "pages found")
for page in sorted(pages):
    print(page)
```

```python check
def check(ns, out):
    f = ns.get("crawl")
    if not callable(f):
        return False, "Define a function named crawl(start)."
    from bs4 import BeautifulSoup
    from urllib.parse import urljoin, urlparse
    banned = [l.split(":", 1)[1].strip() for l in page(B + "/robots.txt").splitlines() if l.startswith("Disallow:")]
    exp, todo = set(), [B + "/"]
    while todo:
        u = norm(todo.pop())
        p = urlparse(u)
        if u in exp or p.netloc != "pythoniatrails.test" or any(p.path.startswith(b) for b in banned) or page(u) is None:
            continue
        exp.add(u)
        todo += [urljoin(u, a["href"]) for a in BeautifulSoup(page(u), "html.parser").find_all("a") if a.get("href")]
    before = len(LOG)
    got = f(B + "/")
    if not isinstance(got, (set, list, tuple)):
        return False, f"crawl should return a set, but it returned a {type(got).__name__}."
    got = {norm(u) for u in got}
    off = sorted(u for u in got if urlparse(u).netloc != "pythoniatrails.test")
    if off:
        return False, f"Your crawler left the park: {off[0]}. Only visit pages on pythoniatrails.test."
    bad = sorted(u for u in got if any(urlparse(u).path.startswith(b) for b in banned))
    if bad:
        return False, f"Your crawler went into {short(bad[0])}, which robots.txt disallows. Check is_allowed() before fetching."
    if any("old-trail" in u for u in got):
        return False, "old-trail.html is gone (404), but it's in your results. Only keep pages whose status_code is 200."
    if got != exp:
        missing = ", ".join(short(u) for u in sorted(exp - got))
        return False, f"You found {len(got)} of {len(exp)} public pages. Missing: {missing}."
    n = len(LOG) - before
    return True, f"Park mapped: all {len(exp)} public pages, using {n} requests, without setting foot in /ranger/ or /drafts/."
```

## Hints

- Start the loop with `if url in visited: continue`.
- Check `urlparse(url).hostname == "pythoniatrails.test"` and `is_allowed(url)` before fetching.
- If `requests.get(url).status_code == 200`, add the URL to `visited` and
  `to_visit.extend(get_links(url))`.
