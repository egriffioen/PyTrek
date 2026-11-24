---
id: crawling-02
version: 2
title: Find the ranger's code
stage: checkpoint
type: puzzle
difficulty: medium
sources:
  - rq/web-scraping#extracting-data
  - rq/html-tags-and-attributes#finding-elements
  - lab/web-scraping#Q2
  - lab/html-tags-and-attributes#Q12
  - lecture/l24
uses: [crawl]
---

## Story

To test your crawler, Ruth hid a code word on one of the public trail pages.
There's another code in the staff-only ranger log, and she'll know if your
crawler went in there.

## Learn

`soup.find_all("p", class_="clue")` finds paragraphs with `class="clue"`. Your
`crawl()` gives you every public page to loop over.

One function you already wrote, to reuse here:

- `crawl(start)` returns a set of every public page it can reach from
  `start`.

## Task

Print the code word hidden on the park's public pages.

```python starter
import requests
from bs4 import BeautifulSoup

for url in crawl("https://pythoniatrails.test/"):
    # TODO: fetch the page, look for <p class="clue">, and print what it says
    pass
```

```python check
def check(ns, out):
    if "RANGERS-ONLY" in out:
        return False, "That code came from the staff-only ranger log. Your crawler shouldn't be going there."
    if "BRISTLECONE" in out:
        return True, "Code word BRISTLECONE, found the polite way. Ruth's test passed."
    return False, "No code word in your output yet."
```

## Hints

- For each URL, make a soup from `requests.get(url).text`.
- Then `for clue in soup.find_all("p", class_="clue"): print(clue.get_text())`.
