---
id: robots-02
version: 1
title: What robots.txt is for
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/robots-txt#robots-structure
  - lecture/l23
choices:
  - text: "It's a public request: polite crawlers read it and stay out of the listed paths, but nothing forces a crawler to obey."
    correct: true
    feedback: "Right. `robots.txt` is a courtesy agreement. Well-behaved bots follow it; a bot that ignores it can still load the pages."
  - text: "It locks the listed folders so no program can load those pages."
    feedback: "Anyone can still request those pages. That's exactly how SCOUT-7 got into `/drafts/`. Real protection takes passwords or permissions."
  - text: "Only search engines like Google read it; other programs never see it."
    feedback: "Any crawler can (and should) read it, including the ones you write. It's just a text file at `/robots.txt`."
  - text: "It hides pages so they never show up in a browser."
    feedback: "Browsers ignore `robots.txt` completely. It's written for automated crawlers."
remember:
  title: "What robots.txt does"
  question: "What is robots.txt for, and what can't it do?"
---

## Story

A volunteer swears the drafts folder was safe: "It's in robots.txt! That locks
it." Ruth looks at you. "Does it?"

## Learn

`robots.txt` lives at the top of a website (`/robots.txt`). It lists rules for
automated programs (robots, crawlers, bots): which paths they should **not**
visit. Programs that follow it are called **polite** crawlers.

## Task

What does `robots.txt` actually do?
