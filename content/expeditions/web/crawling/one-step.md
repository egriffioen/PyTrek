---
id: crawling-04
version: 1
title: One step at a time
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/web-scraping#crawling-multiple-pages
  - rq/web-scraping#url-handling
  - lab/web-scraping#Q1
  - lab/web-scraping#Q4
  - lecture/l24
---

## Story

Before you crawl everything, walk one trail by hand: from the homepage to
"All trails," then to Hidden Falls. Every step means finding the right link
by its words and following it.

## Learn

A link's words are `a.get_text()`, and its address is `a.get("href")`, which
is often relative. `urljoin(page_url, href)` makes it a full address you can
request next.

## Task

Write `follow(url, text)` that returns the full URL of the first link on the
page whose text is exactly `text` (or `None` if there isn't one). The starter
uses it to walk two steps.

```python starter
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

def follow(url, text):
    """Return the absolute URL of the first link on the page whose text is `text`, or None."""
    # TODO
    return None

step1 = follow("https://pythoniatrails.test/", "All trails")
step2 = follow(step1, "Hidden Falls")
print(step1)
print(step2)
```

```python check
def check(ns, out):
    f = ns.get("follow")
    if not callable(f):
        return False, "Define a function named follow(url, text)."
    tests = [
        (B + "/", "All trails", B + "/trails/"),
        (B + "/trails/", "Hidden Falls", B + "/trails/hidden-falls.html"),
        (B + "/trails/cedar-ridge.html", "Directions", T + "/trails/cedar-ridge?ref=scout7"),
        (B + "/about.html", "Back home", B + "/"),
        (B + "/about.html", "Nowhere", None),
    ]
    for url, text, want in tests:
        got = f(url, text)
        if got != want:
            return False, f"follow({short(url)!r}, {text!r}) returned {got!r}, but it should be {want!r}."
    return True, "Two steps, two pages: the homepage to All trails to Hidden Falls. Now let a loop do the walking."
```

## Hints

- Loop over `soup.find_all("a")` and compare `a.get_text()` with `text`.
- When they match, `return urljoin(url, a.get("href"))`. After the loop, `return None`.
