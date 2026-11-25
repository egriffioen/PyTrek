---
id: robots-03
version: 1
title: Read the posted rules
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/robots-txt#robots-structure
  - rq/intro-to-www#http-requests
  - lecture/l23
remember:
  title: "Reading robots.txt"
  question: "What do User-agent and Disallow lines each mean?"
---

## Story

Before you crawl anything, read the sign. Ruth wants you to print
PythoniaTrails' rules exactly as a robot would see them.

## Learn

`robots.txt` is plain text, so `requests.get(url).text` gives you the whole
file. It's made of **groups**: a `User-agent:` line naming which robots the
group is for (`*` means all of them), then `Disallow:` lines listing paths to
stay out of.

## Task

Download `https://pythoniatrails.test/robots.txt` and print it.

```python starter
import requests

# TODO: get https://pythoniatrails.test/robots.txt and print its text
```

```python check
def check(ns, out):
    if not any(u.endswith("pythoniatrails.test/robots.txt") for u in LOG):
        return False, "Request https://pythoniatrails.test/robots.txt with requests.get."
    if "Disallow: /drafts/" not in out:
        return False, "You requested it; now print the response's .text."
    return True, "Two rules for every robot: stay out of /ranger/ and /drafts/. SCOUT-7 edited pages through /drafts/."
```

## Hints

- `response = requests.get("https://pythoniatrails.test/robots.txt")`
- `print(response.text)`
