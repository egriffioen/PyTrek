---
id: urls-05
version: 1
title: Same park or somewhere else?
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/hyperlinks#urlparse
  - rq/hyperlinks#url-validation
  - rq/web-scraping#filtering-scope
  - lab/hyperlinks#Q5
  - lab/hyperlinks#Q8
  - project/04#part-4-task-1
  - lecture/l23
remember:
  title: "Same website or not"
  question: "How can you tell whether a link leaves the website?"
---

## Story

Some links on PythoniaTrails are supposed to leave, like the printable maps.
Ruth wants a quick test: does a link stay inside the park's website or not?

## Learn

Two URLs are on the same website when their domains match. `urlparse(url).netloc`
gives the domain, so `pythoniatrails.test/trails/` and
`pythoniatrails.test/about.html` are the same site, while `trailtalk.test/...` is
not.

## Task

Write `same_site(url)` that returns `True` if `url` is on `pythoniatrails.test`
and `False` otherwise.

```python starter
from urllib.parse import urlparse

def same_site(url):
    """Return True if url is on pythoniatrails.test."""
    # TODO
    return True

print(same_site("https://pythoniatrails.test/trails/fern-gully.html"))   # True
print(same_site("https://trailtalk.test/trails/hidden-falls?ref=scout7"))  # False
```

```python check
def check(ns, out):
    f = ns.get("same_site")
    if not callable(f):
        return False, "Define a function named same_site(url)."
    tests = {
        B + "/": True,
        B + "/trails/fern-gully.html": True,
        "http://pythoniatrails.test/about.html": True,
        "https://trailtalk.test/trails/hidden-falls?ref=scout7": False,
        "https://maps.example.com/pythonia": False,
        "https://pythoniatrails.test.trailtalk.test/fake": False,
    }
    for url, want in tests.items():
        got = f(url)
        if got is not want:
            return False, f"same_site({url!r}) returned {got!r}, but it should be {want}."
    return True, "Now you can tell the park's own signposts from the ones that lead away."
```

## Hints

- Compare `urlparse(url).netloc` with `"pythoniatrails.test"`.
- Watch out for look-alikes: a domain that merely *contains* the name isn't the same site, so use `==`, not `in`.
