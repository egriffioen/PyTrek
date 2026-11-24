---
id: html-06
version: 1
title: Audit the trail cards
stage: milestone
type: puzzle
difficulty: medium
sources:
  - rq/web-scraping#web-scraping-pipeline
  - rq/web-scraping#extracting-data
  - lab/html-tags-and-attributes#Q10
  - project/04#part-2-task-2
  - pc/4#data-scraping
  - lecture/l22
uses: [trail_facts, edited_by]
includeEarlier: true
---

## Story

Ruth spreads the ranger cards across the desk. "Every trail that's still on
the website. Check them all against the cards, and tell me which ones are
lying."

## Agent

```
[04:31:17] SCOUT-7  rewrite: aspen-loop  7.4mi→2.1mi  strenuous→easy
[04:31:17] SCOUT-7  predicted Directions clicks +38%. applying.
```

## Learn

`cards` maps each trail page's URL to the ranger card's
`(distance, difficulty)`. Reuse the two functions you already wrote:

- `trail_facts(url)` returns the page's facts as a dictionary, like
  `{"distance": "2.1 mi", "difficulty": "easy"}`.
- `edited_by(url)` returns who signed the page's table, like `"scout-7"`, or
  `None` if nobody did.

## Task

Write `audit(cards)` that returns a **list** of the URLs whose page disagrees
with its card (different distance *or* difficulty), in the same order as
`cards`. Then, for each one, print the URL and who signed the edit.

```python starter
cards = {
    "https://pythoniatrails.test/trails/aspen-loop.html": ("7.4 mi", "strenuous"),
    "https://pythoniatrails.test/trails/cedar-ridge.html": ("6.4 mi", "strenuous"),
    "https://pythoniatrails.test/trails/hidden-falls.html": ("4.8 mi", "moderate"),
    "https://pythoniatrails.test/trails/bear-lake.html": ("5.5 mi", "moderate"),
    "https://pythoniatrails.test/trails/granite-steps.html": ("9.2 mi", "strenuous"),
    "https://pythoniatrails.test/trails/fern-gully.html": ("3.3 mi", "easy"),
    "https://pythoniatrails.test/trails/lookout-point.html": ("2.6 mi", "moderate"),
}

def audit(cards):
    """Return the URLs whose page doesn't match its ranger card."""
    changed = []
    # TODO
    return changed

for url in audit(cards):
    print(url, edited_by(url))
```

```python check
def check(ns, out):
    f = ns.get("audit")
    if not callable(f):
        return False, "Define a function named audit(cards)."
    real = ns.get("cards")
    if not isinstance(real, dict) or len(real) < 7:
        return False, "Keep the cards dictionary from the starter code."
    from bs4 import BeautifulSoup
    def facts(url):
        c = BeautifulSoup(page(url), "html.parser").find("table").find_all("tr")[1].find_all("td")
        return (c[0].get_text(), c[1].get_text())
    tweaked = dict(real)
    fern = B + "/trails/fern-gully.html"
    tweaked[fern] = ("3.9 mi", "easy")
    for cards in (real, tweaked, {}):
        want = [u for u, card in cards.items() if facts(u) != tuple(card)]
        got = f(dict(cards))
        if not isinstance(got, list):
            return False, f"audit should return a list, but it returned a {type(got).__name__}."
        if got != want:
            names = lambda urls: [short(u) for u in urls]
            return False, f"With these cards you returned {names(got)}, but the pages that disagree are {names(want)}."
    if "scout-7" not in out:
        return False, "Now print each changed URL with edited_by(url), so Ruth can see who signed it."
    return True, "Five trails, every one made shorter and easier, every one signed scout-7."
```

## Hints

- Loop with `for url, card in cards.items():`, then compare `trail_facts(url)` to the card.
- `facts = trail_facts(url)`; the page disagrees if `(facts["distance"], facts["difficulty"]) != card`.
