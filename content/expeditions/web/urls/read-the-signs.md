---
id: urls-01
version: 2
title: Read the trail signs
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/hyperlinks#relative-vs-absolute
  - rq/hyperlinks#default-urls
  - rq/hyperlinks#urljoin
  - rq/html-tags-and-attributes#accessing-attributes
  - rq/web-scraping#url-handling
  - lab/hyperlinks#Q6
  - lab/hyperlinks#Q7
  - lab/hyperlinks#Q10
  - lab/html-tags-and-attributes#Q5
  - project/04#part-4-task-1
  - lecture/l23
provides: [get_links]
remember:
  title: "Relative links"
  question: "How do you turn a relative link into a full URL?"
---

## Story

To check every signpost, you first need a list of them. Some links on the
site are full addresses; most are shortcuts written relative to the page
they're on.

## Learn

`soup.find_all("a")` returns every link tag, and `tag.get("href")` reads its
address. Many hrefs are **relative**, like `aspen-loop.html` or `/`. A relative
link is resolved from the page it's on: `urljoin(page_url, href)` turns it into
a full URL. For example,
`urljoin("https://pythoniatrails.test/trails/", "aspen-loop.html")` gives
`"https://pythoniatrails.test/trails/aspen-loop.html"`, and a link that starts
with `/` goes back to the top of the same website.

## Task

Write `get_links(url)` that downloads the page and returns a **list of absolute
URLs** for every link on it.

```python starter
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

def get_links(url):
    """Return a list of absolute URLs for every <a href> on the page at url."""
    # TODO
    return []

print(get_links("https://pythoniatrails.test/trails/"))
```

```python check
def check(ns, out):
    f = ns.get("get_links")
    if not callable(f):
        return False, "Define a function named get_links(url)."
    from bs4 import BeautifulSoup
    from urllib.parse import urljoin
    for url in [B + "/trails/", B + "/trails/hidden-falls.html", B + "/about.html"]:
        want = {urljoin(url, a.get("href")) for a in BeautifulSoup(page(url), "html.parser").find_all("a") if a.get("href")}
        got = f(url)
        if not isinstance(got, (list, set, tuple)):
            return False, f"get_links should return a list, but it returned a {type(got).__name__}."
        got = {str(u) for u in got}
        rel = sorted(u for u in got if not u.startswith("http"))
        if rel:
            return False, f"Some links are still relative, like {rel[0]!r}. Use urljoin(url, href) to make them full URLs."
        if got != want:
            missing, extra = sorted(want - got), sorted(got - want)
            parts = []
            if missing:
                parts.append("missing " + ", ".join(missing))
            if extra:
                parts.append("unexpected " + ", ".join(extra))
            return False, f"On {short(url)} your list is " + "; ".join(parts) + "."
    return True, "Every signpost read correctly, including the relative ones. Notice where Hidden Falls' Directions link goes."
```

## Hints

- Loop over `soup.find_all("a")` and get each tag's href. Skip tags with no href.
- Append `urljoin(url, href)` to a list, then return the list.
