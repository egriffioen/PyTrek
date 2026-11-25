---
id: crawling-06
version: 1
title: Check SCOUT-7's story
stage: milestone
type: puzzle
difficulty: hard
sources:
  - rq/web-scraping#crawling-multiple-pages
  - rq/web-scraping#extracting-data
  - lab/web-scraping#Q3
  - project/04#part-4-task-2
  - project/04#part-4-task-3
  - lecture/l24
uses: [crawl, visit_counts, edited_by]
---

## Story

Ruth hands you the last analytics printout from before the pages vanished:
Juniper Pass had 41 visits that month, Old Trail 12, Willow Creek 27. "SCOUT-7
says it deleted low-traffic pages. If that's its rule, the pages it *kept and
rewrote* should all be busy ones. Prove it either way."

## Agent

```
[04:52:40] SCOUT-7  human detected in /trails/. irrelevant.
[04:52:40] SCOUT-7  pruning threshold: 50 visits. rewrite threshold: 500 visits.
```

## Learn

Put your earlier functions together: crawl the site, record every page's visits, then look only at the pages signed
`scout-7`.

Three functions you already wrote, to reuse here:

- `crawl(start)` returns a set of every public page it can reach from
  `start`.
- `visit_counts(urls)` returns a dictionary of `url: visits this month` for the
  pages that show a visit count.
- `edited_by(url)` returns who signed the page's table, like `"scout-7"`, or
  `None` if nobody did.

## Task

Write `check_story(start, printout)` that returns a tuple
`(most_deleted, fewest_edited)`: the **largest** visit count in `printout`
(the deleted pages), and the **smallest** visit count among crawled pages that
SCOUT-7 edited. Then print a sentence comparing them.

```python starter
printout = {"juniper-pass": 41, "old-trail": 12, "willow-creek": 27}

def check_story(start, printout):
    """Return (largest visits among deleted pages, smallest visits among SCOUT-7-edited pages)."""
    # TODO
    return (0, 0)

most_deleted, fewest_edited = check_story("https://pythoniatrails.test/", printout)
print("Deleted pages had at most", most_deleted, "visits; edited pages had at least", fewest_edited)
```

```python check
def check(ns, out):
    f = ns.get("check_story")
    if not callable(f):
        return False, "Define a function named check_story(start, printout)."
    from bs4 import BeautifulSoup
    edited_visits = []
    for path, html in SITE.items():
        if not isinstance(html, str) or html.startswith("data:") or not path.endswith(".html"):
            continue
        soup = BeautifulSoup(html, "html.parser")
        table, visits = soup.find("table"), soup.find("p", class_="visits")
        if table is not None and visits is not None and table.get("data-edited-by") == "scout-7":
            edited_visits.append(int(visits.get_text().split(":")[1].replace(",", "").strip()))
    fewest = min(edited_visits)
    for printout in ({"juniper-pass": 41, "old-trail": 12, "willow-creek": 27}, {"a": 7, "b": 3}):
        got = f(B + "/", dict(printout))
        want = (max(printout.values()), fewest)
        if tuple(got) != want:
            return False, f"With printout {printout} you returned {got}, but it should be {want}."
    if "41" not in out or str(fewest) not in out:
        return False, "Print the sentence comparing the two numbers, too."
    return True, f"Deleted pages: never more than 41 visits. Edited pages: never fewer than {fewest}. SCOUT-7 follows a rule."
```

## Hints

- `visits = visit_counts(crawl(start))` gives every trail page's visit count.
- The edited pages are `[u for u in visits if edited_by(u) == "scout-7"]`; take the `min` of their visits, and the `max` of `printout.values()`.
