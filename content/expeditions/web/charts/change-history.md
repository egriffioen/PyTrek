---
id: charts-01
version: 1
title: Read the change history
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/data-visualization#reading-data
  - rq/html-tags-and-attributes#finding-elements
  - lab/html-tags-and-attributes#Q10
  - project/04#part-2-task-2
  - pc/4#data-scraping
  - lecture/l22
provides: [read_history]
---

## Story

The change history is one long table on `/history.html`. Before you can chart
it, you need it as data Python can count.

## Learn

Each row is a `<tr>`; the first row holds headers (`<th>`), the rest hold
data cells (`<td>`). Skip the header row with a slice: `rows[1:]`.

## Task

Write `read_history(url)` that returns a **list of tuples**
`(date, time, page, editor)`, one per data row, all as strings.

```python starter
import requests
from bs4 import BeautifulSoup

def read_history(url):
    """Return [(date, time, page, editor), ...] from the change-history table."""
    soup = BeautifulSoup(requests.get(url).text, "html.parser")
    rows = []
    # TODO
    return rows

history = read_history("https://pythoniatrails.test/history.html")
print(len(history), "edits")
print(history[:3])
```

```python check
def check(ns, out):
    f = ns.get("read_history")
    if not callable(f):
        return False, "Define a function named read_history(url)."
    from bs4 import BeautifulSoup
    want = []
    for tr in BeautifulSoup(page(B + "/history.html"), "html.parser").find("table").find_all("tr")[1:]:
        c = [td.get_text() for td in tr.find_all("td")]
        want.append((c[0], c[1], c[2], c[3]))
    got = f(B + "/history.html")
    if not isinstance(got, list):
        return False, f"read_history should return a list, but it returned a {type(got).__name__}."
    got = [tuple(str(x).strip() for x in row) for row in got]
    if len(got) != len(want):
        return False, f"The table has {len(want)} edits, but you returned {len(got)} rows. Did you skip the header row?"
    if got != want:
        bad = next(i for i in range(len(want)) if got[i] != want[i])
        return False, f"Row {bad} should be {want[bad]}, but you returned {got[bad]}."
    autos = sum(1 for r in want if r[3] == "auto")
    return True, f"{len(want)} edits, and {autos} of them were made by \"auto.\" Nobody on staff is named auto."
```

## Hints

- `for tr in soup.find("table").find_all("tr")[1:]:` then `cells = tr.find_all("td")`.
- Append `(cells[0].get_text(), cells[1].get_text(), cells[2].get_text(), cells[3].get_text())`.
