---
id: urls-04
version: 1
title: What's a referral tag?
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/hyperlinks#url-structure
  - rq/hyperlinks#urlparse
  - lecture/l23
choices:
  - text: "It tells TrailTalk who sent the visitor, so TrailTalk can count (and credit) the visits SCOUT-7 sends."
    correct: true
    feedback: "Right. Sites add tags like `?ref=...` to links so they can count where visitors came from."
  - text: "It's a password that lets the link open TrailTalk's page."
    feedback: "Query strings aren't passwords. The page would open without it; the tag just rides along so the site can read it."
  - text: "It changes which page you see: without `ref=scout7` you'd get a different trail."
    feedback: "The path (`/trails/hidden-falls`) picks the page. The query adds information about the visit."
  - text: "Every link needs a query or the browser won't follow it."
    feedback: "Most links have no query at all, like `/trails/fern-gully.html`. It's optional."
---

## Story

"So it's TrailTalk's page," Ruth says. "But why does the address end with
`?ref=scout7`?"

## Learn

The **query** is the part after `?`. It's a set of `name=value` pairs the
website can read. One common use is a **referral tag**: a label added to links
so the receiving site knows where its visitors came from.

## Task

What does `?ref=scout7` most likely do?
