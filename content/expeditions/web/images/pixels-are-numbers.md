---
id: images-03
version: 1
title: Pixels are just numbers
stage: checkpoint
type: concept
difficulty: easy
sources:
  - rq/images#coding-images
  - rq/images#image-attributes
  - lab/images#Q1
  - lecture/l24
choices:
  - text: "A grid of pixels, each with a red, green, and blue number from 0 to 255; this one has 48 × 32 = 1,536 of them."
    correct: true
    feedback: "Right. `image.get_pixel(x, y)` gives one pixel, and `.red`, `.green`, `.blue` are its three numbers."
  - text: "A list of color names, like \"green\" and \"gray,\" one per pixel."
    feedback: "Computers store colors as amounts of red, green, and blue light, not names. (0, 128, 0) is a green."
  - text: "Python sees the picture the way we do, as a meadow or a ridge."
    feedback: "Python only sees numbers. Deciding \"meadow or rock\" means writing code that looks at those numbers."
  - text: "One number per pixel: how bright it is."
    feedback: "That's a grayscale picture. Color pixels need three numbers: red, green, and blue."
remember:
  title: "Pixels"
  question: "What is a pixel made of, and how do you read one?"
---

## Story

"You keep saying *pixels*," Ruth says. "When Python opens that photo, what
does it actually have?"

## Learn

A digital image is a grid of tiny squares called **pixels**. Each pixel's
color is a mix of **red, green, and blue** light, each from 0 (none) to 255
(full). With byuimage, `image.get_pixel(x, y)` returns one pixel, where `x`
counts from the left and `y` from the top.

## Task

What does Python actually have when it opens the 48 × 32 Cedar Ridge photo?
