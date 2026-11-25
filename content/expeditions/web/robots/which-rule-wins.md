---
id: robots-04
version: 1
title: Which rule wins?
stage: checkpoint
type: concept
difficulty: medium
sources:
  - rq/robots-txt#matching-rules
  - lecture/l23
choices:
  - text: "Allowed: the most specific rule that matches (the longest path, `/drafts/public/`) wins."
    correct: true
    feedback: "Right. When rules conflict, crawlers follow the most specific match, so the public folder stays open."
  - text: "Not allowed: the first rule in the file that matches always wins."
    feedback: "Order in the file doesn't decide it. The more specific rule (the longer matching path) wins."
  - text: "Allowed, because `Allow` always beats `Disallow`."
    feedback: "Not always. If the `Disallow` path were the longer match, it would win. Specificity decides, not the word."
  - text: "Not allowed, because `/drafts/` blocks everything inside it, no exceptions."
    feedback: "An `Allow` for a longer path carves out an exception inside a disallowed folder."
remember:
  title: "Which rule wins"
  question: "What does an Allow line do, and how do you decide when two rules match the same URL?"
---

## Story

The volunteers want to share a public map from the drafts folder, so Ruth adds
an exception to the rules:

```
User-agent: *
Disallow: /drafts/
Allow: /drafts/public/
```

## Learn

`Allow:` lines make exceptions. When more than one rule matches a path, polite
crawlers use the **most specific** one: the rule with the longest matching
path.

## Task

May a polite crawler visit `/drafts/public/map.html`?
