---
id: crawling-03
version: 1
title: How a crawler thinks
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/web-scraping#applications
  - rq/web-scraping#web-scraping-pipeline
  - rq/web-scraping#crawling-multiple-pages
  - lecture/l24
choices:
  - text: "It keeps a list of pages **to visit** and a set of pages **already visited**: take a page off the list, skip it if it's been seen, fetch it, and add its links to the list."
    correct: true
    feedback: "Right. The visited set is what keeps it from going around in circles forever."
  - text: "It downloads the whole website in one request, then searches through it."
    feedback: "A website isn't one file. A crawler has to request each page and follow the links between them."
  - text: "It follows every link it finds right away, so it doesn't need to remember anything."
    feedback: "Pages link back to each other (Home links everywhere). Without remembering what it has visited, it would loop forever."
  - text: "It guesses page addresses by trying every possible URL."
    feedback: "That would never finish. Crawlers find pages by following the links on pages they've already visited."
remember:
  title: "How a crawler works"
  question: "What steps does a crawler repeat, and when does it stop?"
---

## Story

Ruth draws on the whiteboard: the homepage, arrows to the trail list, arrows
from every trail back home. "If your program follows every arrow," she asks,
"how does it ever stop?"

## Learn

A **crawler** visits a page, collects its links, and then visits those pages
too, until it runs out of new pages. The pages and links form a web (that's
where the name comes from), full of loops.

## Task

How does a crawler visit every page without going in circles?
