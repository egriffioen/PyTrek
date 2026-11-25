---
id: crawling-05
version: 1
title: Count the visits
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/web-scraping#extracting-data
  - rq/html-tags-and-attributes#finding-elements
  - project/04#part-4-task-2
  - lecture/l24
provides: [visit_counts]
remember:
  title: "Text to numbers"
  question: "How do you turn the text 1,204 on a page into a number you can compare?"
---

## Story

A map shows where you went. Ruth wants to know what you *saw*. Every trail
page says `Visits this month: 1,204` near the bottom. Write it down for every
page.

## Learn

The count is in `<p class="visits">Visits this month: 1,204</p>`. To turn
`"1,204"` into the number `1204`, take the part after the colon, remove the
comma with `.replace(",", "")`, `.strip()` the spaces, and call `int(...)`.
Pages without a visits paragraph (like the homepage) should be skipped.

## Task

Write `visit_counts(urls)` that returns a **dictionary** mapping each URL that has
a visit count to that count as an `int`.

```python starter
import requests
from bs4 import BeautifulSoup

def visit_counts(urls):
    """Return {url: visits this month} for every page in urls that shows a visit count."""
    visits = {}
    for url in urls:
        soup = BeautifulSoup(requests.get(url).text, "html.parser")
        # TODO: find <p class="visits">, turn its number into an int, store it
    return visits

print(visit_counts([
    "https://pythoniatrails.test/trails/aspen-loop.html",
    "https://pythoniatrails.test/trails/fern-gully.html",
    "https://pythoniatrails.test/",
]))
```

```python check
def check(ns, out):
    f = ns.get("visit_counts")
    if not callable(f):
        return False, "Define a function named visit_counts(urls)."
    from bs4 import BeautifulSoup
    def want_for(urls):
        res = {}
        for u in urls:
            p = BeautifulSoup(page(u), "html.parser").find("p", class_="visits")
            if p:
                res[u] = int(p.get_text().split(":")[1].replace(",", "").strip())
        return res
    tests = [
        [B + "/trails/aspen-loop.html", B + "/trails/fern-gully.html", B + "/"],
        [B + "/trails/cedar-ridge.html", B + "/trails/lookout-point.html", B + "/history.html"],
        [],
    ]
    for urls in tests:
        got = f(list(urls))
        if not isinstance(got, dict):
            return False, f"visit_counts should return a dictionary, but it returned a {type(got).__name__}."
        if got != want_for(urls):
            return False, f"For {[short(u) for u in urls]} you returned {got}, but it should be {want_for(urls)}."
    return True, "Aspen Loop: 1,204 visits. Fern Gully: 210. Now you can compare."
```

## Hints

- `p = soup.find("p", class_="visits")`; skip the page if `p` is `None`.
- `int(p.get_text().split(":")[1].replace(",", "").strip())`
