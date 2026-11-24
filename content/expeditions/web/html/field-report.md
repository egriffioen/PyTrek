---
id: html-07
version: 1
title: Field report
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/html-tags-and-attributes#common-tags
  - rq/html-tags-and-attributes#finding-elements
  - rq/html-tags-and-attributes#getting-content
  - rq/html-tags-and-attributes#complete-example
  - lab/html-tags-and-attributes#Q2
  - lab/html-tags-and-attributes#Q3
  - lab/html-tags-and-attributes#Q6
  - lab/html-tags-and-attributes#Q8
  - lab/html-tags-and-attributes#Q11
  - lab/html-tags-and-attributes#Q13
  - lab/html-tags-and-attributes#Q14
  - lecture/l21
---

## Story

Before the audit, Ruth wants a one-glance summary of any page: its heading,
what it says, where it links, and how many pictures it has. She'll staple
them to the case file.

## Learn

`soup.find("h1")` returns the first heading or `None`. `soup.find_all(tag)`
returns a list, so `len(...)` counts tags, and a loop collects each tag's
`.get_text()` or `.get("href")`. List items are `<li>` tags inside a `<ul>`.

## Task

Write `field_report(url)` that returns a dictionary with:

- `"title"`: the text of the page's `<h1>` (or `None` if there isn't one)
- `"paragraphs"`: a list of the text of every `<p>`
- `"items"`: a list of the text of every `<li>`
- `"links"`: a list of every `<a>` tag's `href`, as written on the page
- `"images"`: how many `<img>` tags there are

```python starter
import requests
from bs4 import BeautifulSoup

def field_report(url):
    """Summarize a page: title, paragraphs, list items, links, and image count."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    # TODO
    return {}

report = field_report("https://pythoniatrails.test/trails/")
print(report["title"])
print(report["items"])
```

```python check
def check(ns, out):
    f = ns.get("field_report")
    if not callable(f):
        return False, "Define a function named field_report(url)."
    from bs4 import BeautifulSoup
    for url in [B + "/trails/", B + "/trails/hidden-falls.html", B + "/about.html", T + "/parks/pythonia/stats"]:
        soup = BeautifulSoup(page(url), "html.parser")
        h1 = soup.find("h1")
        want = {
            "title": h1.get_text() if h1 else None,
            "paragraphs": [p.get_text() for p in soup.find_all("p")],
            "items": [li.get_text() for li in soup.find_all("li")],
            "links": [a.get("href") for a in soup.find_all("a") if a.get("href")],
            "images": len(soup.find_all("img")),
        }
        got = f(url)
        if not isinstance(got, dict):
            return False, f"field_report should return a dictionary, but it returned a {type(got).__name__}."
        for key, value in want.items():
            if got.get(key) != value:
                return False, f"For {url}, \"{key}\" should be {value!r}, but you have {got.get(key)!r}."
    return True, "One report per page, ready for the case file."
```

## Hints

- `h1 = soup.find("h1")`, then `h1.get_text() if h1 else None`.
- `[p.get_text() for p in soup.find_all("p")]` works the same way for `li`; for links use `a.get("href")`, and `len(soup.find_all("img"))` for images.
