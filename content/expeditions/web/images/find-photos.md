---
id: images-01
version: 1
title: Find the photos
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/html-tags-and-attributes#accessing-attributes
  - rq/hyperlinks#urljoin
  - rq/hyperlinks#urlparse
  - lab/html-tags-and-attributes#Q7
  - project/04#part-3-task-2
  - lecture/l24
provides: [photo_sources]
---

## Story

First, where do the photos on a trail page actually come from? Ruth wants a
list of every picture's address.

## Learn

Images are `<img>` tags. The picture's address is the `src` attribute (often
relative, so use `urljoin`), and `alt` is a text description for people who
can't see the image.

## Task

Write `photo_sources(url)` that returns a **list** of the full address of
every `<img>` on the page.

```python starter
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

def photo_sources(url):
    """Return the absolute src of every <img> on the page."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    sources = []
    # TODO
    return sources

print(photo_sources("https://pythoniatrails.test/trails/cedar-ridge.html"))
print(photo_sources("https://pythoniatrails.test/trails/fern-gully.html"))
```

```python check
def check(ns, out):
    f = ns.get("photo_sources")
    if not callable(f):
        return False, "Define a function named photo_sources(url)."
    from bs4 import BeautifulSoup
    from urllib.parse import urljoin
    for slug in ["cedar-ridge", "fern-gully", "bear-lake"]:
        url = f"{B}/trails/{slug}.html"
        want = [urljoin(url, i.get("src")) for i in BeautifulSoup(page(url), "html.parser").find_all("img") if i.get("src")]
        got = f(url)
        if not isinstance(got, list):
            return False, f"photo_sources should return a list, but it returned a {type(got).__name__}."
        if [str(x) for x in got] != want:
            return False, f"For {slug} you returned {got}, but the photos are {want}."
    return True, "Fern Gully's photo is our own. Cedar Ridge's comes from trailtalk.test."
```

## Hints

- Loop over `soup.find_all("img")` and read each tag's `get("src")`.
- Append `urljoin(url, src)` so relative addresses become full ones.
