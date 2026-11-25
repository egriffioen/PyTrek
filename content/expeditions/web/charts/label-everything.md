---
id: charts-03
version: 1
title: Label everything
stage: checkpoint
type: tweak
difficulty: easy
sources:
  - rq/data-visualization#labels-titles
  - rq/data-visualization#colors
  - lab/data-visualization#Q6
  - lab/data-visualization#Q8
  - lecture/l22
uses: [read_history]
remember:
  title: "Bar charts and labels"
  question: "How do you draw a bar chart with a title and axis labels?"
---

## Story

Ruth squints at your bar chart. "Hours of what? Edits by whom? The park board
will ask. Put it on the chart."

## Learn

`plt.title("...")` names the chart, and `plt.xlabel("...")` and
`plt.ylabel("...")` name the axes. `plt.bar(..., color="darkgreen")` sets the
bar color.

One function you already wrote, to reuse here:

- `read_history(url)` returns the change history as a list of
  `(date, time, page, editor)` tuples, all strings.

## Task

The chart is drawn for you. Add a **title**, an **x-axis label**, and a
**y-axis label**, and make the bars a color of your choice.

```python starter
import matplotlib.pyplot as plt

counts = [0] * 24
for date, time, page, editor in read_history("https://pythoniatrails.test/history.html"):
    if editor == "auto":
        counts[int(time.split(":")[0])] += 1

plt.bar(range(24), counts)
# TODO: add a title, an x-axis label, a y-axis label, and a bar color
plt.show()
```

```python check
def check(ns, out):
    import matplotlib.pyplot as plt
    axes = [ax for num in plt.get_fignums() for ax in plt.figure(num).axes if ax.patches]
    if not axes:
        return False, "Keep the bar chart from the starter code."
    ax = axes[0]
    missing = [name for name, text in (("title", ax.get_title()), ("x-axis label", ax.get_xlabel()), ("y-axis label", ax.get_ylabel())) if not text.strip()]
    if missing:
        return False, "Still missing: " + ", ".join(missing) + "."
    default_blue = (0.12156862745098039, 0.4666666666666667, 0.7058823529411765)
    if all(tuple(round(c, 3) for c in p.get_facecolor()[:3]) == tuple(round(c, 3) for c in default_blue) for p in ax.patches):
        return False, "Labels look good. Now give the bars a color with plt.bar(..., color=\"...\")."
    return True, "Ruth can hand that to the board without explaining a thing."
```

## Hints

- `plt.title("Automatic edits by hour")`, `plt.xlabel("Hour of day")`, `plt.ylabel("Edits")`.
- Change the bar line to `plt.bar(range(24), counts, color="darkgreen")`.
