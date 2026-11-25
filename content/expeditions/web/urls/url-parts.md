---
id: urls-02
version: 1
title: Parts of an address
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/hyperlinks#url-structure
  - lab/hyperlinks#Q1
  - lecture/l23
choices:
  - text: "The domain is `trailtalk.test`: the link leads to TrailTalk's website, not PythoniaTrails."
    correct: true
    feedback: "Right. The domain (after `https://` and before the next `/`) names the website. This link leaves the park's site."
  - text: "The domain is `/trails/hidden-falls`, because that's the trail it's about."
    feedback: "That's the **path**: the page within a website. The domain is the website itself."
  - text: "The domain is `ref=scout7`, the part after the question mark."
    feedback: "That's the **query**: extra information passed along to the page. It comes after `?`."
  - text: "The domain is `https`, the first part of the address."
    feedback: "That's the **scheme**: how to connect (`https` means a secure web connection), not which website."
remember:
  title: "Parts of a URL"
  question: "Write down an example URL and label its scheme, domain, path, and query."
---

## Story

Ruth reads the Hidden Falls "Directions" link aloud, slowly:
`https://trailtalk.test/trails/hidden-falls?ref=scout7`. "That's not our
website. Is it?"

## Learn

A URL has parts: **scheme** (`https`), **domain** (the website, like
`pythoniatrails.test`), **path** (the page, like `/trails/hidden-falls`), and
an optional **query** after a `?` (like `ref=scout7`).

## Task

Which part of `https://trailtalk.test/trails/hidden-falls?ref=scout7` is the
domain, and what does it tell you?
