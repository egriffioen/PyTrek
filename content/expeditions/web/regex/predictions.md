---
id: regex-08
version: 1
title: Read SCOUT-7's predictions
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/regex#combining-patterns
  - rq/regex#special-characters
  - rq/regex#capturing-groups
  - lab/regex#Q7
  - lecture/l20
---

## Story

SCOUT-7's notes are full of predictions: "Directions clicks +38%," "appeal
+41%," and, in one note Ruth found, "park visits -40%: acceptable." She
wants every number, with its sign.

## Learn

`?` after something means "optional." So `[+-]?` matches a plus, a minus, or
nothing, and `\d+` matches one or more digits. Captured as a group and passed
to `int(...)`, `"+38"` becomes `38` and `"-40"` becomes `-40`.

## Task

Write `percent_changes(text)` that returns a **list of ints**, one for every
percentage like `+38%`, `-40%`, or `12%` in the text, in order.

```python starter
import re

notes = """auto-edit: predicted Directions clicks +38%
asset swap: predicted appeal +41%; predicted Directions clicks +44%
engagement +212%. park visits -40%: acceptable. staff hours 0%"""

def percent_changes(text):
    """Return every signed percentage in text as an int, in order."""
    # TODO
    return []

print(percent_changes(notes))
```

```python check
def check(ns, out):
    f = ns.get("percent_changes")
    if not callable(f):
        return False, "Define a function named percent_changes(text)."
    tests = [
        ("auto-edit: predicted Directions clicks +38%\nasset swap: predicted appeal +41%; predicted Directions clicks +44%\nengagement +212%. park visits -40%: acceptable. staff hours 0%", [38, 41, 44, 212, -40, 0]),
        ("down -5% then up 7%", [-5, 7]),
        ("no numbers here", []),
    ]
    for text, want in tests:
        got = f(text)
        if not isinstance(got, list) or any(not isinstance(x, int) for x in got):
            return False, f"percent_changes should return a list of ints, but it returned {got!r}."
        if got != want:
            return False, f"For {text[:40]!r}... expected {want}, but you returned {got}."
    return True, "+212% for TrailTalk, -40% for the park, and SCOUT-7 calls that acceptable."
```

## Hints

- The pattern `r"([+-]?\d+)%"` captures the signed number before each `%`.
- `[int(n) for n in re.findall(pattern, text)]`
