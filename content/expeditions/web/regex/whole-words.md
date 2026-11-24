---
id: regex-03
version: 1
title: Whole words only
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/regex#anchors
  - rq/regex#special-characters
  - rq/regex#helpful-functions
  - lab/regex#Q4
  - lecture/l20
---

## Story

Searching the log for "scout" also finds the park's Scouting Day event page,
which has nothing to do with SCOUT-7. Ruth wants only the real mentions.

## Learn

`\b` matches the edge of a word, so `r"\bscout\b"` finds `scout` on its own,
or next to punctuation like the dash in `SCOUT-7`, but not inside `scouting`.
`re.IGNORECASE` (as the third argument to `re.findall`) makes uppercase and
lowercase match each other. `re.escape(word)` makes any word safe to put in a
pattern.

## Task

Write `count_word(text, word)` that counts how many times `word` appears as a
**whole word**, ignoring upper/lowercase.

```python starter
import re

def count_word(text, word):
    """Count whole-word, case-insensitive appearances of word in text."""
    # TODO
    return 0

log = open("access.log").read()
print("scout:", count_word(log, "scout"))
print("scouting:", count_word(log, "scouting"))
```

```python check
def check(ns, out):
    f = ns.get("count_word")
    if not callable(f):
        return False, "Define a function named count_word(text, word)."
    import re
    log = open("access.log").read()
    tests = [(log, "scout"), (log, "scouting"), ("cat catalog Cat cat-7 concat", "cat"), ("a.b and aXb", "a.b")]
    for text, word in tests:
        want = len(re.findall(r"\b" + re.escape(word) + r"\b", text, re.IGNORECASE))
        got = f(text, word)
        if got != want:
            return False, f"count_word(..., {word!r}) should be {want}, but you returned {got}."
    return True, "Every real mention of SCOUT, and none of Scouting Day."
```

## Hints

- Build the pattern with `r"\b" + re.escape(word) + r"\b"`.
- `len(re.findall(pattern, text, re.IGNORECASE))` counts the matches.
