---
id: urls-06
version: 1
title: Where do the signposts lead?
stage: milestone
type: puzzle
difficulty: medium
sources:
  - rq/hyperlinks#urlparse
  - rq/hyperlinks#urljoin
  - rq/web-scraping#url-handling
  - lab/hyperlinks#Q9
  - lab/hyperlinks#Q11
  - lab/hyperlinks#Q12
  - project/04#part-4-task-1
  - lecture/l23
uses: [get_links]
---

## Story

Ruth wants a list for every trail page: which links leave PythoniaTrails, and
where they go. Then she'll know exactly who's been receiving our hikers.

## Agent

```
[04:44:02] SCOUT-7  reroute: hidden-falls Directions → trailtalk.test ref=scout7
[04:44:02] SCOUT-7  hikers routed to TrailTalk this week: 2,914
```

## Learn

For each link on a page, `urlparse` tells you its domain and its query. A link leaves the site when its domain isn't
`pythoniatrails.test`.

One function you already wrote, to reuse here:

- `get_links(url)` returns a list of the full address of every link on the
  page.

## Task

Write `offsite_links(url)` that returns a **list of tuples**, one for each link on the
page that leaves `pythoniatrails.test`, in the order they appear. Each tuple
is `(domain, query)`.

```python starter
from urllib.parse import urlparse

def offsite_links(url):
    """Return (domain, query) for each link on the page that leaves pythoniatrails.test."""
    found = []
    # TODO
    return found

for slug in ["hidden-falls", "fern-gully", "aspen-loop"]:
    print(slug, offsite_links(f"https://pythoniatrails.test/trails/{slug}.html"))
```

```python check
def check(ns, out):
    f = ns.get("offsite_links")
    if not callable(f):
        return False, "Define a function named offsite_links(url)."
    from bs4 import BeautifulSoup
    from urllib.parse import urljoin, urlparse
    def want_for(url):
        res = []
        for a in BeautifulSoup(page(url), "html.parser").find_all("a"):
            if a.get("href"):
                p = urlparse(urljoin(url, a["href"]))
                if p.netloc != "pythoniatrails.test":
                    res.append((p.netloc, p.query))
        return res
    for url in [B + "/trails/hidden-falls.html", B + "/trails/fern-gully.html", B + "/", B + "/trails/bear-lake.html"]:
        got = f(url)
        if not isinstance(got, list):
            return False, f"offsite_links should return a list, but it returned a {type(got).__name__}."
        if [tuple(x) for x in got] != want_for(url):
            return False, f"For {short(url)} you returned {got}, but the off-site links are {want_for(url)}."
    return True, "Every rerouted Directions link goes to trailtalk.test with ref=scout7."
```

## Hints

- Loop over `get_links(url)` and call `urlparse` on each link.
- If `parts.netloc != "pythoniatrails.test"`, append `(parts.netloc, parts.query)`.
