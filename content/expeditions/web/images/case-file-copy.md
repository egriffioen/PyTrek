---
id: images-04
version: 1
title: Case-file copy
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/images#coding-images
  - rq/images#new-images
  - lab/images#Q3
  - lab/images#Q4
  - project/04#part-3-task-4
  - lecture/l24
uses: [download]
remember:
  title: "Filters"
  question: "How do you visit every pixel in an image, and how does a grayscale filter change each one?"
---

## Story

The evidence board's printer only does black and white. Ruth needs a
grayscale copy of the Cedar Ridge photo for the case file.

## Learn

A pixel is gray when its red, green, and blue are equal. To turn a color into
gray, average them: `avg = (pixel.red + pixel.green + pixel.blue) / 3`, then
set all three to `avg`. `for pixel in image:` visits every pixel.
`Image.blank(width, height)` makes a new white image, and
`new.get_pixel(x, y)` lets you fill it in without changing the original.

One function you already wrote, to reuse here:

- `download(url, filename)` saves the picture to a file and returns it as a
  byuimage `Image`.

## Task

Write `grayscale(image)` that returns a **new** grayscale image the same size
as `image` (leave the original unchanged).

```python starter
from byuimage import Image

def grayscale(image):
    """Return a new grayscale copy of image."""
    new = Image.blank(image.width, image.height)
    for y in range(image.height):
        for x in range(image.width):
            pixel = image.get_pixel(x, y)
            # TODO: average red, green, and blue, and set the new image's pixel to that gray
    return new

photo = download("https://trailtalk.test/photos/cedar-ridge.png", "cedar-ridge.png")
gray = grayscale(photo)
gray.save("cedar-ridge-gray.png")
gray.show()
```

```python check
def check(ns, out):
    f = ns.get("grayscale")
    if not callable(f):
        return False, "Define a function named grayscale(image)."
    import requests
    from byuimage import Image
    with open("check-photo.png", "wb") as fh:
        fh.write(requests.get(T + "/photos/cedar-ridge.png").content)
    original = Image("check-photo.png")
    before = original.get_pixel(5, 5).color
    gray = f(original)
    if gray is None:
        return False, "grayscale should return the new image."
    if original.get_pixel(5, 5).color != before:
        return False, "Your function changed the original photo. Fill in a new image instead."
    for x, y in [(0, 0), (5, 5), (20, 10), (47, 31)]:
        p = original.get_pixel(x, y)
        want = int((p.red + p.green + p.blue) / 3)
        g = gray.get_pixel(x, y)
        if abs(g.red - want) > 1 or g.red != g.green or g.green != g.blue:
            return False, f"Pixel ({x}, {y}) should be gray {want} in all three colors, but it's {g.color}."
    return True, "A grayscale copy for the case file. It still looks like a flat, easy meadow."
```

## Hints

- `avg = (pixel.red + pixel.green + pixel.blue) / 3`
- `new.get_pixel(x, y).color = (avg, avg, avg)` sets all three at once.
