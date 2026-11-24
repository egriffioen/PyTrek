---
id: html-03
version: 1
title: Read the trail card
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/html-tags-and-attributes#common-tags
  - rq/html-tags-and-attributes#finding-elements
  - rq/html-tags-and-attributes#getting-content
  - lab/html-tags-and-attributes#Q10
  - project/04#part-2-task-2
  - pc/4#data-scraping
  - lecture/l22
provides: [trail_facts]
---

## Story

Ruth's card for Aspen Loop, in pencil: **7.4 mi, strenuous**. Time to see what
the website says.

## Learn

Every trail page has a facts table: a header row, then one row of data.

```
<table class="trail-facts">
  <tr><th>Distance</th><th>Difficulty</th><th>Elevation gain</th></tr>
  <tr><td>2.1 mi</td><td>easy</td><td>180 ft</td></tr>
</table>
```

`soup.find("table")` finds the table; `.find_all("tr")` lists its rows; a
row's `.find_all("td")` lists its cells. Lists start at index 0, so the data
row is `rows[1]`.

## Task

Write `trail_facts(url)` that returns a dictionary with the page's
`"distance"` and `"difficulty"`, for example
`{"distance": "2.1 mi", "difficulty": "easy"}`.

```python starter
import requests
from bs4 import BeautifulSoup

def trail_facts(url):
    """Return {"distance": ..., "difficulty": ...} from a trail page's facts table."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    # TODO: find the table, take the data row, and read its first two cells
    return {}

print(trail_facts("https://pythoniatrails.test/trails/aspen-loop.html"))
```

```python check
def check(ns, out):
    f = ns.get("trail_facts")
    if not callable(f):
        return False, "Define a function named trail_facts(url)."
    from bs4 import BeautifulSoup
    for slug in ["aspen-loop", "fern-gully", "granite-steps"]:
        url = f"{B}/trails/{slug}.html"
        cells = BeautifulSoup(page(url), "html.parser").find("table").find_all("tr")[1].find_all("td")
        want = {"distance": cells[0].get_text(), "difficulty": cells[1].get_text()}
        got = f(url)
        if not isinstance(got, dict):
            return False, f"trail_facts should return a dictionary, but it returned a {type(got).__name__}."
        got = {k: str(v).strip() for k, v in got.items()}
        if got != want:
            return False, f"For {slug} you returned {got}, but the page says {want}."
    return True, "The website says 2.1 mi and easy. Ruth's card says 7.4 mi and strenuous. Someone changed it."
```

## Hints

- `rows = soup.find("table").find_all("tr")`, then `cells = rows[1].find_all("td")`.
- Return `{"distance": cells[0].get_text(), "difficulty": cells[1].get_text()}`.
