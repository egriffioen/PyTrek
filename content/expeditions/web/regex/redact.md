---
id: regex-09
version: 1
title: Redact before sharing
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/regex#helpful-functions
  - rq/regex#special-characters
  - lab/regex#Q8
  - lab/regex#Q10
  - lecture/l20
remember:
  title: "Replacing text"
  question: "How do you replace every match of a pattern in some text?"
---

## Story

Ruth wants to show part of the log to the park board, but some lines include
the email addresses of the people involved. Rangers protect people's
information, even in an investigation. Hide every email before it leaves the
station.

## Learn

`re.sub(pattern, replacement, text)` returns a copy of `text` with every
match replaced. An email is roughly `[\w.-]+@[\w.-]+`: some name characters,
an `@`, then the domain.

## Task

Write `redact(text)` that replaces every email address with `[email]`.

```python starter
import re

def redact(text):
    """Return text with every email address replaced by [email]."""
    # TODO
    return text

log = open("access.log").read()
scout_lines = [line for line in log.splitlines() if "SCOUT-7" in line]
print(redact(scout_lines[0]))
```

```python check
def check(ns, out):
    f = ns.get("redact")
    if not callable(f):
        return False, "Define a function named redact(text)."
    import re
    log = open("access.log").read()
    tests = [
        ("contact growth-team@trailtalk.test or r.calloway@pythoniatrails.test", "contact [email] or [email]"),
        ("no emails here", "no emails here"),
        (log, re.sub(r"[\w.-]+@[\w.-]+", "[email]", log)),
    ]
    for text, want in tests:
        got = f(text)
        if got != want:
            return False, f"For {text[:50]!r}... expected {want[:80]!r}, but you returned {str(got)[:80]!r}."
    return True, "The board gets the evidence, and nobody's email goes with it."
```

## Hints

- `re.sub(r"[\w.-]+@[\w.-]+", "[email]", text)`
- `re.sub` returns the new text; return that.
