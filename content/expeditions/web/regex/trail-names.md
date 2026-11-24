---
id: regex-01
version: 1
title: Find the trail names
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/regex#regex-overview
  - rq/regex#character-classes
  - rq/regex#combining-patterns
  - rq/regex#regex-in-python
  - rq/regex#findall
  - lab/regex#Q2
  - lecture/l20
---

## Story

The access log is 66 lines of this:
`2026-10-09 09:00:36 GET /trails/aspen-loop.html 200 "Mozilla/5.0 ..."`.
Ruth wants to know which trail pages show up in it at all.

## Learn

A **regular expression** (regex) describes a *pattern* of text. In Python,
`import re`, then `re.findall(pattern, text)` returns every match. Inside a
pattern, `[a-z-]` means "one lowercase letter or a dash," `+` means "one or
more of the thing before," `\.` means a real dot, and parentheses **capture**
the part you want back. Write patterns as raw strings, `r"..."`, so
backslashes stay as typed.

## Task

Write `trail_names(text)` that returns a **sorted list of the distinct trail
names** in paths like `/trails/aspen-loop.html` (just `aspen-loop`).

```python starter
import re

def trail_names(text):
    """Return the sorted, distinct trail names from paths like /trails/NAME.html."""
    # TODO: re.findall with a capture group, then remove duplicates and sort
    return []

log = open("access.log").read()
print(trail_names(log))
```

```python check
def check(ns, out):
    f = ns.get("trail_names")
    if not callable(f):
        return False, "Define a function named trail_names(text)."
    import re
    log = open("access.log").read()
    tests = [log, "GET /trails/fern-gully.html 200\nGET /trails/fern-gully.html 200\nGET /about.html 200", "nothing here"]
    for text in tests:
        want = sorted(set(re.findall(r"/trails/([a-z-]+)\.html", text)))
        got = f(text)
        if not isinstance(got, list):
            return False, f"trail_names should return a list, but it returned a {type(got).__name__}."
        if got != want:
            return False, f"Expected {want}, but you returned {got}."
    return True, "Every trail page shows up in the log, read by hikers and bots alike."
```

## Hints

- The pattern `r"/trails/([a-z-]+)\.html"` captures just the name.
- `sorted(set(re.findall(pattern, text)))` removes duplicates and sorts.
