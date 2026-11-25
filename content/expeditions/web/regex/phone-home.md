---
id: regex-05
version: 1
title: Where does it phone home?
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/regex#groups
  - rq/regex#findall
  - lab/regex#Q5
  - lecture/l20
remember:
  title: "Groups"
  question: "How do you pull out just one part of a match?"
---

## Story

The bots' User-Agents contain web addresses. Ruth wants to know which
websites they point back to.

## Learn

A **group** in parentheses captures part of a match. In
`r"https?://([a-z0-9.-]+)"`, `s?` means "an optional s," and the group
captures the domain: everything after `//` that's a letter, digit, dot, or
dash.

## Task

Write `domains(text)` that returns a **sorted list of the distinct domains**
in every `http://` or `https://` address in the text.

```python starter
import re

def domains(text):
    """Return the sorted, distinct domains of every web address in text."""
    # TODO
    return []

log = open("access.log").read()
print(domains(log))
```

```python check
def check(ns, out):
    f = ns.get("domains")
    if not callable(f):
        return False, "Define a function named domains(text)."
    import re
    log = open("access.log").read()
    tests = [log, "see https://a.test/x and http://b.test and https://a.test/y", "no links"]
    for text in tests:
        want = sorted(set(re.findall(r"https?://([a-z0-9.-]+)", text)))
        got = f(text)
        if not isinstance(got, list):
            return False, f"domains should return a list, but it returned a {type(got).__name__}."
        if got != want:
            return False, f"Expected {want}, but you returned {got}."
    return True, "Two bots, two homes: search.example and trailtalk.test."
```

## Hints

- `re.findall(r"https?://([a-z0-9.-]+)", text)` returns just the captured domains.
- Remove duplicates with `set`, then `sorted(...)`.
