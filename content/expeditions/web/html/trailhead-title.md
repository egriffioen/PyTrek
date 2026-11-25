---
id: html-01
version: 2
title: Arrive at the trailhead
stage: checkpoint
type: finish
difficulty: easy
sources:
  - rq/html-tags-and-attributes#html-basics
  - rq/html-tags-and-attributes#using-requests
  - rq/html-tags-and-attributes#beautiful-soup
  - rq/html-tags-and-attributes#getting-content
  - lab/html-tags-and-attributes#Q4
  - lecture/l21
remember:
  title: "Making soup"
  question: "How do you turn a page's HTML into something BeautifulSoup can search?"
---

## Story

Start with Aspen Loop, the trail MarathonMaya complained about. Before you can
compare it with the ranger card, you need to be able to read the page at all.

## Learn

`requests.get(url).text` is a page's **HTML**: text with tags like
`<title>...</title>` and `<h1>...</h1>` wrapped around it.
`BeautifulSoup(html, "html.parser")` turns that string into something you can
search. `soup.title` is the page's `<title>` tag, and `.get_text()` gives just
the words inside a tag.

## Task

Print the **text** of the Aspen Loop page's `<title>` tag (just the words, not
the tag).

```python starter
import requests
from bs4 import BeautifulSoup

response = requests.get("https://pythoniatrails.test/trails/aspen-loop.html")
soup = BeautifulSoup(response.text, "html.parser")

# TODO: print the text inside the page's <title> tag
```

```python check
def check(ns, out):
    if not any(u.endswith("/trails/aspen-loop.html") for u in LOG):
        return False, "Request the Aspen Loop page with requests.get first."
    if "<title>" in out:
        return False, "Close! You printed the whole tag. Print only the text inside it."
    if "Aspen Loop" in out:
        return True, "That's the page. Now let's see what it claims about the trail."
    return False, "I don't see the page title in your output yet."
```

## Hints

- `soup.title` gives you the whole tag.
- Add `.get_text()` (or `.string`) to get only the words inside it.
