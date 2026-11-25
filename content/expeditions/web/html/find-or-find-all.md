---
id: html-02
version: 1
title: find or find_all?
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/html-tags-and-attributes#finding-elements
  - rq/web-scraping#beautifulsoup-basics
  - lab/html-tags-and-attributes#Q1
  - lecture/l21
choices:
  - text: "`soup.find(\"td\")` gives the **first** `<td>` tag (or `None` if there isn't one); `soup.find_all(\"td\")` gives a **list** of every `<td>` tag."
    correct: true
    feedback: "Right. `find` stops at the first match; `find_all` collects them all in a list (an empty list if there are none)."
  - text: "`soup.find(\"td\")` gives the text inside the first `<td>`, like `\"2.1 mi\"`; `find_all` gives the tags."
    feedback: "Both return **tags**, not text. You still need `.get_text()` to get the words out of a tag."
  - text: "`soup.find_all(\"td\")` gives only the first match; `soup.find(\"td\")` searches the whole page."
    feedback: "It's the other way around: `find_all` searches everywhere and collects every match."
  - text: "They do the same thing; `find_all` is just the newer name."
    feedback: "They return different things: one tag (or `None`) versus a list of tags. Mixing them up is a common source of errors."
remember:
  title: "find and find_all"
  question: "When do you use find, and when do you use find_all? What does each give back when nothing matches?"
---

## Story

Ruth reads over your shoulder. "Can it get me *the* distance, or *every*
number on the page? I need to know which I'm looking at."

## Learn

BeautifulSoup searches a page by tag name. Trail pages keep their facts in a
`<table>`, where each `<tr>` is a row and each `<td>` is a cell.

## Task

What's the difference between `soup.find("td")` and `soup.find_all("td")`?
