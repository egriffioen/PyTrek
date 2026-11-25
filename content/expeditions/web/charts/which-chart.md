---
id: charts-05
version: 1
title: Which chart?
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/data-visualization#why-visualize
  - rq/data-visualization#scatter-plots
  - rq/data-visualization#histograms
  - rq/data-visualization#bar-charts
  - lab/data-visualization#Q2
  - lab/data-visualization#Q3
  - lab/data-visualization#Q9
  - lecture/l22
choices:
  - text: "A line chart with both series on the same axes, so the board can see whether check-ins rise after each wave of edits."
    correct: true
    feedback: "Right. Line charts show change over time, and putting both lines together makes the timing easy to compare."
  - text: "A pie chart of the total edits and total check-ins."
    feedback: "Totals hide the timing. The question is *when* the jumps happen, which needs time on an axis."
  - text: "A histogram of the check-in numbers."
    feedback: "A histogram shows how often each value occurs (its spread), but it throws away the dates entirely."
  - text: "A bar chart with one bar for edits and one for check-ins."
    feedback: "Two bars compare totals. To see one thing following another, you need both over time."
remember:
  title: "Choosing a chart"
  question: "When would you choose a bar chart, a line chart, a scatter plot, or a histogram?"
---

## Story

Ruth has two daily series: our automatic edits, and TrailTalk's check-ins. "I
want the board to see that one follows the other. What do I show them?"

## Learn

Different charts answer different questions: **line** charts show change over
time, **bar** charts compare categories, **scatter** plots show whether two
measurements move together, and **histograms** show how values are spread
out.

## Task

Which chart best shows whether TrailTalk's check-ins jump after each wave of
edits?
