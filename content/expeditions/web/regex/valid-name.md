---
id: regex-07
version: 1
title: Is that a real trail name?
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/regex#anchors
  - rq/regex#combining-patterns
  - rq/regex#helpful-functions
  - lab/regex#Q1
  - lecture/l20
remember:
  title: "Search or fullmatch"
  question: "When do you use re.findall, re.search, and re.fullmatch?"
---

## Story

SCOUT-7's requests look like `/drafts/edit?page=aspen-loop`. Before Ruth
lets anything use a name pulled from the log, she wants it checked: one
request asked for `page=../../ranger`, and that's no trail.

## Learn

`re.search` finds a pattern *anywhere* in a string, so `aspen-loop!!` contains
a valid-looking piece. To check that the **whole** string fits, use
`re.fullmatch(pattern, text)` (or anchor the pattern with `^` at the start and
`$` at the end). It returns a match or `None`. Real trail names are lowercase
words joined by single dashes: `[a-z]+(-[a-z]+)*`.

## Task

Write `valid_trail_name(name)` that returns `True` only if the **entire**
name is lowercase words joined by single dashes, and `False` otherwise.

```python starter
import re

def valid_trail_name(name):
    """Return True if the whole name is lowercase words joined by single dashes."""
    # TODO
    return True

for name in ["aspen-loop", "../../ranger", "Hidden-Falls", "bear-lake!!"]:
    print(name, valid_trail_name(name))
```

```python check
def check(ns, out):
    f = ns.get("valid_trail_name")
    if not callable(f):
        return False, "Define a function named valid_trail_name(name)."
    tests = {"aspen-loop": True, "fern-gully": True, "lake": True, "../../ranger": False, "Hidden-Falls": False,
             "bear-lake!!": False, "bear--lake": False, "-lake": False, "lake-": False, "": False, "bear lake": False}
    for name, want in tests.items():
        got = f(name)
        if bool(got) is not want or not isinstance(got, bool):
            return False, f"valid_trail_name({name!r}) returned {got!r}, but it should be {want}."
    return True, "Only real trail names get through. ../../ranger doesn't."
```

## Hints

- `re.fullmatch(r"[a-z]+(-[a-z]+)*", name)` is a match only when the whole name fits.
- Return `True` or `False`: `return re.fullmatch(...) is not None`.
