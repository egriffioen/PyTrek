---
# Graded-work caution: practices the skill in HW05 Part 2 Task 3 (handling a
# request that can't be made) without being its wrapper: it reports a status
# or "unreachable" instead of returning a response or None.
id: http-07
version: 1
title: When nobody answers
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/intro-to-www#http-requests
  - rq/intro-to-www#status-codes
  - rq/intro-to-www#client-server
  - hw/05#part-2-task-3
  - lab/html-tags-and-attributes#Q6
  - lecture/l21
remember:
  title: "When no server answers"
  question: "What's the difference between a 404 and no server answering? How does your code handle each one?"
---

## Story

A volunteer mistyped the park's address in a report as
`pythonia-trails.test`, with a dash. Ruth asks: "If your program asks for a
website that doesn't exist, does it crash? Ours can't. It has a whole
website to check."

## Learn

A 404 is still an answer: the server replied. When **no server answers** (a
wrong domain, or the site is down), `requests.get` doesn't return at all; it
raises a `requests.exceptions.ConnectionError`. Catch it with
`try:` / `except requests.exceptions.ConnectionError:` so your program can
keep going.

## Task

Write `page_status(url)` that returns the page's status code, or the string
`"unreachable"` if the request raises a `ConnectionError`.

```python starter
import requests

def page_status(url):
    """Return the status code for url, or "unreachable" if no server answers."""
    response = requests.get(url)
    return response.status_code

print(page_status("https://pythoniatrails.test/"))                  # 200
print(page_status("https://pythoniatrails.test/trails/old-trail.html"))  # 404
print(page_status("https://pythonia-trails.test/"))                 # unreachable
```

```python check
def check(ns, out):
    f = ns.get("page_status")
    if not callable(f):
        return False, "Define a function named page_status(url)."
    tests = [(B + "/", 200), (B + "/trails/old-trail.html", 404), ("https://pythonia-trails.test/", "unreachable"),
             ("https://no-such-park.test/", "unreachable"), (T + "/robots.txt", 200)]
    for url, want in tests:
        try:
            got = f(url)
        except Exception as e:
            return False, f"page_status({url!r}) crashed with {type(e).__name__}. Catch it and return \"unreachable\"."
        if got != want:
            return False, f"page_status({url!r}) returned {got!r}, but it should be {want!r}."
    return True, "200, 404, and unreachable are three different answers. Now your program can tell them apart without crashing."
```

## Hints

- Put the `requests.get(url)` line inside `try:`.
- Add `except requests.exceptions.ConnectionError:` and `return "unreachable"` there.
