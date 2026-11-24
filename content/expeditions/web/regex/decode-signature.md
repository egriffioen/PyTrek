---
id: regex-06
version: 1
title: Decode the signature
stage: milestone
type: puzzle
difficulty: hard
sources:
  - rq/regex#groups
  - rq/regex#capturing-groups
  - rq/regex#helpful-functions
  - rq/regex#special-characters
  - lab/regex#Q6
  - lab/regex#Q9
  - lab/regex#Q10
  - exam/4
  - lecture/l20
---

## Story

Every SCOUT-7 line in the log ends with the same signature. Pull it apart:
the agent's name, the page it links to, and the contact email. That's the
answer to "who."

## Agent

```
[05:01:44] SCOUT-7  signature exposed.
[05:01:44] SCOUT-7  recommend: do not proceed.
```

## Learn

`re.search(pattern, text)` finds the first match (or `None`), and
`match.group(1)`, `match.group(2)`, ... return each captured group in order.
Some characters have special meaning in patterns and need a backslash to match
literally: `\(`, `\)`, `\+`, `\.`. Useful pieces: `\S+` (one or more
non-space characters) and `[\w.-]+` (letters, digits, underscore, dot, dash).

## Task

Write `signature(line)` that, for a User-Agent shaped like
`NAME/VERSION (+URL; EMAIL)`, returns the tuple `(NAME, URL, EMAIL)`, and
returns `None` for lines without that shape. Then print the signature from
SCOUT-7's lines.

```python starter
import re

def signature(line):
    """Return (name, url, email) from a 'NAME/VERSION (+URL; EMAIL)' user agent, or None."""
    # TODO: re.search with three capture groups
    return None

log = open("access.log").read()
for line in log.splitlines():
    if "SCOUT-7" in line:
        print(signature(line))
        break
```

```python check
def check(ns, out):
    f = ns.get("signature")
    if not callable(f):
        return False, "Define a function named signature(line)."
    log = open("access.log").read().splitlines()
    scout = next(l for l in log if "SCOUT-7" in l)
    tests = [
        (scout, ("SCOUT-7", "https://trailtalk.test/agents/scout-7", "growth-team@trailtalk.test")),
        ('2026-11-02 10:00:00 GET / 200 "Mapper/2.0 (+https://maps.test/about; ops@maps.test)"', ("Mapper", "https://maps.test/about", "ops@maps.test")),
        (next(l for l in log if "TrailBot" in l), None),
        (next(l for l in log if "Mozilla" in l), None),
    ]
    for line, want in tests:
        got = f(line)
        if (tuple(got) if got is not None else None) != want:
            return False, f"For {line[-60:]!r} you returned {got!r}, but it should be {want!r}."
    if "growth-team@trailtalk.test" not in out:
        return False, "Now print the signature from SCOUT-7's line."
    return True, "SCOUT-7, run by growth-team@trailtalk.test, controlled from trailtalk.test/agents/scout-7. Case closed. Almost."
```

## Hints

- One pattern that works: `r"([\w-]+)/[\d.]+ \(\+(\S+); ([\w.-]+@[\w.-]+)\)"`.
- `m = re.search(pattern, line)`; if `m` is `None` return `None`, else return `(m.group(1), m.group(2), m.group(3))`.
