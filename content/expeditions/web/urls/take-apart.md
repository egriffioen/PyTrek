---
id: urls-03
version: 1
title: Take the address apart
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/hyperlinks#urllib-library
  - rq/hyperlinks#urlparse
  - lab/hyperlinks#Q2
  - lab/hyperlinks#Q3
  - lab/hyperlinks#Q4
  - lecture/l23
remember:
  title: "Splitting a URL"
  question: "How do you get the parts of a URL in Python?"
---

## Story

Reading addresses by eye works for one link. Ruth wants every link on
the website checked. Let Python
split them up.

## Learn

`from urllib.parse import urlparse`. Then `parts = urlparse(url)` gives you
`parts.scheme`, `parts.netloc` (the domain), `parts.path`, and `parts.query`.

## Task

Write `describe(url)` that returns a tuple `(domain, path, query)` for any URL.

```python starter
from urllib.parse import urlparse

def describe(url):
    """Return (domain, path, query) for url."""
    # TODO
    return ("", "", "")

print(describe("https://trailtalk.test/trails/hidden-falls?ref=scout7"))
```

```python check
def check(ns, out):
    f = ns.get("describe")
    if not callable(f):
        return False, "Define a function named describe(url)."
    from urllib.parse import urlparse
    tests = [
        "https://trailtalk.test/trails/hidden-falls?ref=scout7",
        B + "/trails/fern-gully.html",
        "https://maps.example.com/pythonia?size=large&color=yes",
        B + "/",
    ]
    for url in tests:
        p = urlparse(url)
        want = (p.netloc, p.path, p.query)
        got = f(url)
        if tuple(got) != want:
            return False, f"describe({url!r}) returned {got!r}, but it should be {want!r}."
    return True, "Domain trailtalk.test, path /trails/hidden-falls, query ref=scout7. The link leaves PythoniaTrails."
```

## Hints

- `parts = urlparse(url)` first.
- Return `(parts.netloc, parts.path, parts.query)`.
