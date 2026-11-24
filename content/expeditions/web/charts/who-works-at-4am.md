---
id: charts-02
version: 1
title: Who works at 4 a.m.?
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/data-visualization#why-visualize
  - rq/data-visualization#bar-charts
  - lab/data-visualization#Q4
  - lecture/l22
uses: [read_history]
---

## Story

The briefing said the changes came "at odd hours." How odd? Count the
automatic edits by the hour of the day they happened.

## Learn

matplotlib draws charts: `import matplotlib.pyplot as plt`. A **bar chart**
compares amounts across categories: `plt.bar(xs, heights)`. Here the
categories are the 24 hours (0 to 23), and each bar's height is how many edits
happened in that hour. The hour is the start of a time like `"04:12"`:
`int(time.split(":")[0])`.

One function you already wrote, to reuse here:

- `read_history(url)` returns the change history as a list of
  `(date, time, page, editor)` tuples, all strings.

## Task

Count the edits whose editor is `"auto"` in each hour (a list of 24 counts),
then draw them as a bar chart with `plt.bar(range(24), counts)`.

```python starter
import matplotlib.pyplot as plt

history = read_history("https://pythoniatrails.test/history.html")
counts = [0] * 24
# TODO: for each auto edit, add 1 to counts[its hour]

plt.bar(range(24), counts)
plt.show()
```

```python check
def check(ns, out):
    import matplotlib.pyplot as plt
    from bs4 import BeautifulSoup
    rows = [[td.get_text() for td in tr.find_all("td")] for tr in BeautifulSoup(page(B + "/history.html"), "html.parser").find("table").find_all("tr")[1:]]
    want = [0] * 24
    for r in rows:
        if r[3] == "auto":
            want[int(r[1].split(":")[0])] += 1
    bars = [p for num in plt.get_fignums() for ax in plt.figure(num).axes for p in ax.patches]
    if not bars:
        return False, "Draw a bar chart with plt.bar(range(24), counts)."
    heights = [round(b.get_height()) for b in bars]
    if heights != want:
        return False, f"Your bars are {heights}, but the auto edits per hour are {want}. Only count editor \"auto\"."
    peak = want.index(max(want))
    return True, f"Almost all {sum(want)} automatic edits happened between 3 and 5 a.m. (busiest hour: {peak}:00). No staff are on duty then."
```

## Hints

- Loop `for date, time, page, editor in history:` and check `if editor == "auto":`.
- `hour = int(time.split(":")[0])`, then `counts[hour] += 1`.
