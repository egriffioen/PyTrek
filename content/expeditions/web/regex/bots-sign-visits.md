---
id: regex-04
version: 1
title: Bots sign their visits
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/regex#regex-overview
  - rq/robots-txt#robots-structure
  - rq/intro-to-www#http-requests
  - lecture/l20
choices:
  - text: "It's the User-Agent: who's visiting. Polite bots name themselves and link to a page (and often an email) so site owners can contact whoever runs them."
    correct: true
    feedback: "Right. Real crawlers do this (search-engine bots link to a page about themselves). It's how a site knows whom to ask about a misbehaving bot."
  - text: "It's a password the bot uses to log in to PythoniaTrails."
    feedback: "Nothing in it proves who you are; anyone can type any name there. It's a self-description, not a login."
  - text: "Only web browsers send one, so this line must be a person using a browser."
    feedback: "Every HTTP client can send one: browsers, Python programs, and bots. TrailBot's line is a bot too."
  - text: "It's an error message the server writes when a request fails."
    feedback: "These requests succeeded (status 200). The quoted part came from the visitor, describing itself."
---

## Story

The last part of each log line, in quotes, looks different for every visitor:
`"Mozilla/5.0 (iPhone) Safari/18.1"`, or
`"TrailBot/2.1 (+https://search.example/bot.html)"`. Ruth asks what it is.

## Learn

Every HTTP request carries a **User-Agent** string: the visitor's own
description of itself. Browsers name the browser. Bots are *supposed to* name
themselves and include a link (and often an email) for their operators. Like
`robots.txt`, it's an honor system.

## Task

What is the quoted text at the end of each log line?
