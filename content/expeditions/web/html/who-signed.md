---
id: html-04
version: 1
title: Who signed this?
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/html-tags-and-attributes#html-tags-attributes
  - rq/html-tags-and-attributes#accessing-attributes
  - rq/html-tags-and-attributes#get-method
  - rq/html-tags-and-attributes#attrs-dict
  - rq/web-scraping#extracting-data
  - lab/html-tags-and-attributes#Q9
  - lecture/l21
provides: [edited_by]
remember:
  title: "Text and attributes"
  question: "How do you read a tag's text, and how do you safely read an attribute that might be missing?"
---

## Story

Ruth points at the page source. "What's that in the table tag? I didn't write
that." The Aspen Loop table has an extra attribute:
`data-edited-by="scout-7"`.

## Learn

Tags can carry **attributes**: `<a href="...">`, `<img src="...">`, or made-up
ones like `data-edited-by`. On a tag, `tag["name"]` reads an attribute but
crashes with a `KeyError` if it's missing. `tag.get("name")` returns `None`
instead, which is safer when some pages have it and some don't.

## Task

Write `edited_by(url)` that returns the `data-edited-by` attribute of the
page's `<table>`, or `None` if the table doesn't have one.

```python starter
import requests
from bs4 import BeautifulSoup

def edited_by(url):
    """Return the facts table's data-edited-by attribute, or None."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    table = soup.find("table")
    # TODO
    return None

print(edited_by("https://pythoniatrails.test/trails/aspen-loop.html"))   # scout-7
print(edited_by("https://pythoniatrails.test/trails/fern-gully.html"))   # None
```

```python check
def check(ns, out):
    f = ns.get("edited_by")
    if not callable(f):
        return False, "Define a function named edited_by(url)."
    from bs4 import BeautifulSoup
    for slug in ["aspen-loop", "fern-gully", "cedar-ridge", "lookout-point"]:
        url = f"{B}/trails/{slug}.html"
        want = BeautifulSoup(page(url), "html.parser").find("table").get("data-edited-by")
        try:
            got = f(url)
        except KeyError:
            return False, f"{slug} has no data-edited-by attribute, so tag[...] crashed. Use .get() so it returns None instead."
        if got != want:
            return False, f"For {slug} you returned {got!r}, but it should be {want!r}."
    return True, "Aspen Loop and Cedar Ridge are signed scout-7. Fern Gully and Lookout Point aren't."
```

## Hints

- `table.get("data-edited-by")` returns the value, or `None` when it's missing.
- Return it directly.
