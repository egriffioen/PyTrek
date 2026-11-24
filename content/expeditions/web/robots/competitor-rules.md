---
id: robots-06
version: 1
title: Read the competitor's rules
stage: milestone
type: puzzle
difficulty: medium
sources:
  - rq/robots-txt#robots-structure
  - rq/robots-txt#matching-rules
  - lecture/l23
---

## Story

"Every Directions link ends up at TrailTalk," Ruth says. "Whose rules does
SCOUT-7 follow, then?" TrailTalk has a `robots.txt` too, and it's public.

## Agent

```
[04:12:07] SCOUT-7  robots.txt (pythoniatrails.test): skipped
[04:12:08] SCOUT-7  /drafts/: disallowed. proceeding. (rules are for humans)
```

## Learn

A `robots.txt` can have several groups, each starting with a `User-agent:`
line. Lines starting with `#` are comments for humans; robots ignore them, but
they often say a lot.

## Task

Write `user_agents(text)` that returns a **list** of every user-agent named in
a `robots.txt` file, in order (just the name after `User-agent:`). Then use it
on TrailTalk's file, and print the comment line just above the `SCOUT-7`
group.

```python starter
import requests

def user_agents(text):
    """Return the name from every 'User-agent:' line, in order."""
    names = []
    # TODO
    return names

tt_rules = requests.get("https://trailtalk.test/robots.txt").text
print(user_agents(tt_rules))
# TODO: print the comment line right above "User-agent: SCOUT-7"
```

```python check
def check(ns, out):
    f = ns.get("user_agents")
    if not callable(f):
        return False, "Define a function named user_agents(text)."
    tests = {
        page(T + "/robots.txt"): ["*", "SCOUT-7"],
        page(B + "/robots.txt"): ["*"],
        "User-agent: TrailBot\nDisallow: /x/\n\nUser-agent: *\nDisallow: /y/\n": ["TrailBot", "*"],
        "# no rules yet\n": [],
    }
    for text, want in tests.items():
        got = f(text)
        if not isinstance(got, list):
            return False, f"user_agents should return a list, but it returned a {type(got).__name__}."
        if [str(x).strip() for x in got] != want:
            return False, f"For a file with user-agents {want} you returned {got}."
    if not any(u.endswith("trailtalk.test/robots.txt") for u in LOG):
        return False, "Fetch TrailTalk's rules from https://trailtalk.test/robots.txt."
    if "our agent" not in out:
        return False, "Now print the comment line right above 'User-agent: SCOUT-7' in TrailTalk's file."
    return True, "\"# our agent: full access.\" TrailTalk names SCOUT-7 as its own."
```

## Hints

- Loop over `text.splitlines()`; for lines starting with `"User-agent:"`, keep the part after the colon, stripped.
- For the comment: `lines = tt_rules.splitlines()`, find the index `i` of `"User-agent: SCOUT-7"`, and print `lines[i - 1]`.
