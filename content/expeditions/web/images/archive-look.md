---
id: images-05
version: 1
title: Archive look
stage: checkpoint
type: tweak
difficulty: medium
sources:
  - rq/images#coding-images
  - lab/images#Q5
  - project/04#part-3-task-4
  - lecture/l24
uses: [download]
---

## Story

Ruth keeps a binder of old trail photos, all in that warm brown "old photo"
tone. She wants the Cedar Ridge evidence in there too, as a sepia copy.

## Learn

Sepia is like grayscale, but each new color uses its own recipe:

- red: `0.393 * r + 0.769 * g + 0.189 * b`
- green: `0.349 * r + 0.686 * g + 0.168 * b`
- blue: `0.272 * r + 0.534 * g + 0.131 * b`

Colors can't go above 255, so use `min(255, value)`.

One function you already wrote, to reuse here:

- `download(url, filename)` saves the picture to a file and returns it as a
  byuimage `Image`.

## Task

The starter is a working **grayscale** filter. Change it into a **sepia**
filter: keep the loop, and change only how the new color is calculated.

```python starter
from byuimage import Image

def sepia(image):
    """Return a new sepia copy of image."""
    new = Image.blank(image.width, image.height)
    for y in range(image.height):
        for x in range(image.width):
            p = image.get_pixel(x, y)
            r, g, b = p.red, p.green, p.blue
            avg = (r + g + b) / 3
            new.get_pixel(x, y).color = (avg, avg, avg)  # change this to sepia
    return new

photo = download("https://trailtalk.test/photos/cedar-ridge.png", "cedar-ridge.png")
old = sepia(photo)
old.save("cedar-ridge-sepia.png")
old.show()
```

```python check
def check(ns, out):
    f = ns.get("sepia")
    if not callable(f):
        return False, "Define a function named sepia(image)."
    import requests
    from byuimage import Image
    with open("check-photo.png", "wb") as fh:
        fh.write(requests.get(T + "/photos/cedar-ridge.png").content)
    original = Image("check-photo.png")
    result = f(original)
    if result is None:
        return False, "sepia should return the new image."
    for x, y in [(0, 0), (5, 5), (20, 10), (47, 31)]:
        p = original.get_pixel(x, y)
        r, g, b = p.red, p.green, p.blue
        want = (min(255, int(0.393 * r + 0.769 * g + 0.189 * b)),
                min(255, int(0.349 * r + 0.686 * g + 0.168 * b)),
                min(255, int(0.272 * r + 0.534 * g + 0.131 * b)))
        got = result.get_pixel(x, y).color
        if any(abs(a - c) > 1 for a, c in zip(got, want)):
            return False, f"Pixel ({x}, {y}) should be {want} in sepia, but it's {got}."
    return True, "Into the binder it goes."
```

## Hints

- Replace the `avg` line with three: `new_r = min(255, 0.393 * r + 0.769 * g + 0.189 * b)`, and so on.
- Set `new.get_pixel(x, y).color = (new_r, new_g, new_b)`.
