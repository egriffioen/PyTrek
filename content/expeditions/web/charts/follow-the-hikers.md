---
id: charts-06
version: 1
title: Follow the hikers
stage: milestone
type: puzzle
difficulty: hard
sources:
  - rq/data-visualization#multiple-lines
  - rq/data-visualization#colors
  - rq/data-visualization#reading-data
  - lab/data-visualization#Q5
  - lab/data-visualization#Q10
  - project/04#part-2-task-3
  - project/04#part-4-task-4
  - pc/4#graphs
  - pc/4#data-comparison
  - lecture/l22
uses: [read_history]
remember:
  title: "More than one line or chart"
  question: "How do you put several lines on one chart, or several charts in one figure?"
---

## Story

The last piece of the case for the board: put our edits next to TrailTalk's
check-ins, and our weekly visitors underneath. If SCOUT-7 is working for
TrailTalk, the board should be able to see it in one picture.

## Agent

```
[04:58:31] SCOUT-7  pythonia engagement +212%. objective: on track.
[04:58:31] SCOUT-7  park visits: not part of objective. ignoring.
```

## Learn

Call `plt.plot` more than once to draw several lines on the same axes, and
give each a `label=` so `plt.legend()` can name them. `plt.subplot(2, 1, 1)`
and `plt.subplot(2, 1, 2)` stack two charts in one figure. TrailTalk's daily
numbers are in a table at `https://trailtalk.test/parks/pythonia/stats`, with
columns Date, Check-ins, and Reviews.

One function you already wrote, to reuse here:

- `read_history(url)` returns the change history as a list of
  `(date, time, page, editor)` tuples, all strings.

## Task

1. Build `edits` (auto edits per day) and `checkins` (TrailTalk check-ins per
   day, as ints) for the 42 `days`.
2. In the **top** chart, plot both as lines with labels and a legend.
3. In the **bottom** chart, draw `park_visits` (weekly) as a bar chart.
4. Print the day with the most edits and the day with the most check-ins.

```python starter
import requests
import matplotlib.pyplot as plt
from bs4 import BeautifulSoup
from datetime import date, timedelta

days = [(date(2026, 10, 6) + timedelta(days=i)).isoformat() for i in range(42)]
weeks = ["Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10"]
park_visits = [5200, 5150, 4800, 4300, 3700, 3100]  # Ruth's weekly visitor counts

history = read_history("https://pythoniatrails.test/history.html")
edits = []      # TODO: auto edits on each day
checkins = []   # TODO: TrailTalk check-ins on each day (scrape the stats table)

plt.subplot(2, 1, 1)
# TODO: plot edits and checkins as two labeled lines, then plt.legend()

plt.subplot(2, 1, 2)
# TODO: bar chart of park_visits by week

plt.show()
# TODO: print the day with the most edits and the day with the most check-ins
```

```python check
def check(ns, out):
    import matplotlib.pyplot as plt
    from datetime import date, timedelta
    from bs4 import BeautifulSoup
    days = [(date(2026, 10, 6) + timedelta(days=i)).isoformat() for i in range(42)]
    rows = [[td.get_text() for td in tr.find_all("td")] for tr in BeautifulSoup(page(B + "/history.html"), "html.parser").find("table").find_all("tr")[1:]]
    edits = [sum(1 for r in rows if r[0] == d and r[3] == "auto") for d in days]
    stats = {tr.find_all("td")[0].get_text(): int(tr.find_all("td")[1].get_text())
             for tr in BeautifulSoup(page(T + "/parks/pythonia/stats"), "html.parser").find("table").find_all("tr")[1:]}
    checkins = [stats[d] for d in days]
    axes = [ax for num in plt.get_fignums() for ax in plt.figure(num).axes]
    line_sets = [[[round(float(y)) for y in ln.get_ydata()] for ln in ax.lines] for ax in axes]
    together = [s for s in line_sets if edits in s and checkins in s]
    if not together:
        have = [len(s) for s in line_sets]
        return False, "Plot both edits and check-ins as lines on the same (top) chart, one value per day." + (f" Your charts have {have} lines." if have else "")
    ax = axes[line_sets.index(together[0])]
    if ax.get_legend() is None or len([t for t in ax.get_legend().get_texts() if t.get_text().strip()]) < 2:
        return False, "Label both lines (plot(..., label=\"...\")) and call plt.legend()."
    visits = ns.get("park_visits", [5200, 5150, 4800, 4300, 3700, 3100])
    bars = [[round(p.get_height()) for p in a.patches] for a in axes]
    if list(visits) not in bars:
        return False, "Add the bottom chart: a bar chart of park_visits by week."
    top_edit, top_checkin = days[edits.index(max(edits))], days[checkins.index(max(checkins))]
    if top_edit not in out or top_checkin not in out:
        return False, "Finally, print the day with the most edits and the day with the most check-ins."
    return True, f"Most edits: {top_edit}. Most check-ins: {top_checkin}. Every wave of edits, then a jump in TrailTalk check-ins two days later, while park visits fall."
```

## Hints

- For check-ins: `for tr in soup.find("table").find_all("tr")[1:]:`, read the date and `int(...)` of the second cell into a dictionary, then `checkins = [stats[d] for d in days]`.
- `plt.plot(days, edits, label="Auto edits")`, `plt.plot(days, checkins, label="TrailTalk check-ins")`, `plt.legend()`; below, `plt.bar(weeks, park_visits)`. For the busiest day: `days[edits.index(max(edits))]`.
