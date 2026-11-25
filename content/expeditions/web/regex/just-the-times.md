---
id: regex-02
version: 1
title: Just the times
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/regex#character-classes
  - rq/regex#combining-patterns
  - rq/regex#special-characters
  - rq/regex#findall
  - lab/regex#Q3
  - lecture/l20
remember:
  title: "Regex symbols"
  question: "Which regex symbols do you want to remember, and what does each one match?"
---

## Story

Ruth wants every time stamp in the log, like `04:12:07`, so she can line the
visits up with the 4 a.m. edits.

## Learn

`\d` matches any digit, and `{2}` means "exactly two of the thing before," so
`\d{2}` matches two digits. Characters like `:` match themselves.
`\b` marks a **word boundary**, the edge of a run of letters or digits, so a
pattern doesn't start or stop in the middle of a longer number.

## Task

Write `times(text)` that returns a **list** of every `HH:MM:SS` time in the
text, in order.

```python starter
import re

def times(text):
    """Return every HH:MM:SS time in text, in order."""
    # TODO
    return []

log = open("access.log").read()
found = times(log)
print(len(found), "times")
print(found[:5])
```

```python check
def check(ns, out):
    f = ns.get("times")
    if not callable(f):
        return False, "Define a function named times(text)."
    import re
    log = open("access.log").read()
    tests = [log, "left 04:12:07, back 16:30:00", "version 1.2.3 and 123:45:678 aren't times", ""]
    for text in tests:
        want = re.findall(r"\b\d{2}:\d{2}:\d{2}\b", text)
        got = f(text)
        if not isinstance(got, list):
            return False, f"times should return a list, but it returned a {type(got).__name__}."
        if got != want:
            return False, f"For {text[:40]!r}... expected {want[:5]}, but you returned {got[:5]}."
    return True, "Every visit, timed to the second."
```

## Hints

- The pattern for one time is `r"\d{2}:\d{2}:\d{2}"`.
- Wrap it in `\b ... \b` so `123:45:678` doesn't produce a match.
