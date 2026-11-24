---
id: images-07
version: 1
title: Evidence tape
stage: checkpoint
type: finish
difficulty: hard
sources:
  - rq/images#new-images
  - rq/images#image-attributes
  - lab/images#Q6
  - lab/images#Q7
  - project/04#part-3-task-4
  - lecture/l24
uses: [download]
---

## Story

Ruth marks every photo of evidence the same way: a stripe of yellow-and-black
"evidence tape" down the left side, so nobody mistakes it for an official
park photo.

## Learn

To add a border you need a **bigger** image: `Image.blank(width + weight,
height)`. Then:

1. Copy the old photo in, shifted right: the pixel at `(x, y)` goes to
   `(x + weight, y)`.
2. Color the new strip (`x` from `0` to `weight - 1`). Rows alternate, like
   tape: even rows (`y % 2 == 0`) yellow `(255, 215, 0)`, odd rows black
   `(0, 0, 0)`.

One function you already wrote, to reuse here:

- `download(url, filename)` saves the picture to a file and returns it as a
  byuimage `Image`.

## Task

Write `evidence_tape(image, weight)` that returns a new image, `weight`
pixels wider, with the striped tape on the left and the original photo to its
right.

```python starter
from byuimage import Image

def evidence_tape(image, weight):
    """Return a new image with a yellow/black striped strip `weight` pixels wide on the left."""
    new = Image.blank(image.width + weight, image.height)
    # TODO: copy the photo, shifted right by weight
    # TODO: color the strip: even rows yellow (255, 215, 0), odd rows black (0, 0, 0)
    return new

photo = download("https://trailtalk.test/photos/cedar-ridge.png", "cedar-ridge.png")
marked = evidence_tape(photo, 6)
marked.save("cedar-ridge-evidence.png")
marked.show()
```

```python check
def check(ns, out):
    f = ns.get("evidence_tape")
    if not callable(f):
        return False, "Define a function named evidence_tape(image, weight)."
    import requests
    from byuimage import Image
    with open("check-photo.png", "wb") as fh:
        fh.write(requests.get(T + "/photos/cedar-ridge.png").content)
    original = Image("check-photo.png")
    for weight in (6, 3):
        new = f(original, weight)
        if new is None:
            return False, "evidence_tape should return the new image."
        if (new.width, new.height) != (original.width + weight, original.height):
            return False, f"With weight {weight} the new image should be {original.width + weight} by {original.height}, but it's {new.width} by {new.height}."
        for x, y in [(0, 0), (weight - 1, 1), (2, 6), (1, 31)]:
            want = (255, 215, 0) if y % 2 == 0 else (0, 0, 0)
            if new.get_pixel(x, y).color != want:
                return False, f"Tape pixel ({x}, {y}) should be {want}, but it's {new.get_pixel(x, y).color}."
        for x, y in [(0, 0), (10, 5), (47, 31)]:
            if new.get_pixel(x + weight, y).color != original.get_pixel(x, y).color:
                return False, f"The photo's pixel ({x}, {y}) should appear at ({x + weight}, {y}) in the new image."
    return True, "Marked as evidence. Nobody will mistake this for one of our photos."
```

## Hints

- Copy: loop over the original's `x` and `y`, and set `new.get_pixel(x + weight, y).color = image.get_pixel(x, y).color`.
- Tape: loop `x` in `range(weight)` and `y` in `range(image.height)`, choosing the color with `if y % 2 == 0:`.
