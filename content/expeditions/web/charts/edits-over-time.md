---
id: charts-04
version: 1
title: Edits over time
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/data-visualization#basic-line-plots
  - lab/data-visualization#Q1
  - lab/data-visualization#Q7
  - lecture/l22
uses: [read_history]
---

## Story

When did this start, and is it slowing down? Ruth wants the automatic edits
day by day, across all six weeks of history.

## Learn

A **line chart** shows how something changes over time: `plt.plot(xs, ys)`.
The starter builds `days`, a list of the 42 dates in the history (as strings
like `"2026-10-06"`). Days with no edits still count: their value is 0.

One function you already wrote, to reuse here:

- `read_history(url)` returns the change history as a list of
  `(date, time, page, editor)` tuples, all strings.

## Task

Build `counts`, the number of `"auto"` edits on each date in `days` (same
order), and plot it with `plt.plot(days, counts)`.

```python starter
import matplotlib.pyplot as plt
from datetime import date, timedelta

days = [(date(2026, 10, 6) + timedelta(days=i)).isoformat() for i in range(42)]
history = read_history("https://pythoniatrails.test/history.html")

counts = []
# TODO: for each day in days, count the auto edits on that date

plt.plot(days, counts)
plt.xticks(days[::7])
plt.title("Automatic edits per day")
plt.show()
```

```python check
def check(ns, out):
    import matplotlib.pyplot as plt
    from datetime import date, timedelta
    from bs4 import BeautifulSoup
    days = [(date(2026, 10, 6) + timedelta(days=i)).isoformat() for i in range(42)]
    rows = [[td.get_text() for td in tr.find_all("td")] for tr in BeautifulSoup(page(B + "/history.html"), "html.parser").find("table").find_all("tr")[1:]]
    want = [sum(1 for r in rows if r[0] == d and r[3] == "auto") for d in days]
    lines = [ln for num in plt.get_fignums() for ax in plt.figure(num).axes for ln in ax.lines]
    if not lines:
        return False, "Draw a line chart with plt.plot(days, counts)."
    got = [round(float(y)) for y in lines[0].get_ydata()]
    if len(got) != 42:
        return False, f"Your line has {len(got)} points; it needs one for each of the 42 days, including days with 0 edits."
    if got != want:
        bad = next(i for i in range(42) if got[i] != want[i])
        return False, f"On {days[bad]} there were {want[bad]} auto edits, but your line says {got[bad]}."
    waves = sum(1 for i in range(42) if want[i] and (i == 0 or not want[i - 1]))
    return True, f"Quiet for two weeks, then {waves} waves of edits, each bigger than the last."
```

## Hints

- `for d in days:` then count with `sum(1 for row in history if row[0] == d and row[3] == "auto")`.
- Append each count to `counts`, so it lines up with `days`.
