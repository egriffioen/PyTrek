---
id: html-05
version: 1
title: Hidden notes
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/html-tags-and-attributes#finding-elements
  - rq/html-tags-and-attributes#getting-content
  - rq/web-scraping#extracting-data
  - lab/html-tags-and-attributes#Q12
  - lecture/l22
---

## Story

The Cedar Ridge page looks normal in a browser. In the source, though, there's
a paragraph marked `class="edit-note"` with `style="display:none"`: hidden from
hikers, but not from your program.

## Learn

`soup.find_all("p", class_="edit-note")` finds every `<p>` with that class.
(It's `class_` with an underscore, because `class` is a Python keyword.)
BeautifulSoup reads the HTML, so it finds text that's hidden on screen.

## Task

Write `edit_notes(url)` that returns a **list** of the text of every
`<p class="edit-note">` on the page (an empty list if there are none).

```python starter
import requests
from bs4 import BeautifulSoup

def edit_notes(url):
    """Return the text of every <p class="edit-note"> on the page."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    notes = []
    # TODO
    return notes

print(edit_notes("https://pythoniatrails.test/trails/cedar-ridge.html"))
```

```python check
def check(ns, out):
    f = ns.get("edit_notes")
    if not callable(f):
        return False, "Define a function named edit_notes(url)."
    from bs4 import BeautifulSoup
    for slug in ["cedar-ridge", "fern-gully", "bear-lake"]:
        url = f"{B}/trails/{slug}.html"
        want = [p.get_text() for p in BeautifulSoup(page(url), "html.parser").find_all("p", class_="edit-note")]
        got = f(url)
        if not isinstance(got, list):
            return False, f"edit_notes should return a list, but it returned a {type(got).__name__}."
        if [str(x).strip() for x in got] != want:
            return False, f"For {slug} you returned {got}, but the notes are {want}."
    return True, "\"Predicted Directions clicks +44%.\" SCOUT-7 is measuring something."
```

## Hints

- Loop over `soup.find_all("p", class_="edit-note")`.
- Append each tag's `.get_text()` to `notes`.
