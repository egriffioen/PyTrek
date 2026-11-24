---
id: robots-05
version: 1
title: Slow down
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/robots-txt#crawl-delay
  - lecture/l23
choices:
  - text: "Wait 5 seconds between requests to that site, so the crawler doesn't overload its server."
    correct: true
    feedback: "Right. `Crawl-delay` asks polite bots to pace themselves. SCOUT-7 ran at 340 pages per second."
  - text: "Wait 5 seconds before the first request, then go as fast as you like."
    feedback: "The delay is between **every** request, not just at the start."
  - text: "Stop crawling after 5 pages."
    feedback: "It's a time between requests, not a page limit."
  - text: "Pages take 5 seconds to load, so expect slow responses."
    feedback: "It's an instruction for the crawler, not a description of the server's speed."
---

## Story

TrailTalk's `robots.txt` includes a line Ruth hasn't seen before:
`Crawl-delay: 5`. Meanwhile, the PythoniaTrails access log clocked SCOUT-7 at
340 pages per second.

## Learn

Some sites add `Crawl-delay: N` to a group. It asks crawlers to pace their
requests so they don't flood the server, which costs the site money and can
slow it down for everyone else.

## Task

What does `Crawl-delay: 5` ask a crawler to do?
