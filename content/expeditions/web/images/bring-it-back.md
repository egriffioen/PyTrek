---
id: images-02
version: 1
title: Bring it back to the station
stage: checkpoint
type: finish
difficulty: medium
sources:
  - rq/images#coding-images
  - rq/images#image-attributes
  - project/04#part-3-task-3
  - lecture/l24
provides: [download]
remember:
  title: "Downloading an image"
  question: "How do you download an image, save it, and open it in Python?"
---

## Story

Looking at an address isn't the same as looking at the picture. Download the
Cedar Ridge photo, save it at the station, and open it.

## Learn

For an image, `requests.get(url).content` holds the raw **bytes** (not
`.text`, which is for words). Write them to a file opened in binary mode,
`open(filename, "wb")`. Then BYU's library opens it:
`from byuimage import Image` and `Image(filename)`. An image has `.width` and
`.height` in pixels, and `image.show()` displays it below your output.

## Task

Write `download(url, filename)` that saves the image at `url` to `filename`
and returns it opened as a byuimage `Image`.

```python starter
import requests
from byuimage import Image

def download(url, filename):
    """Save the image at url to filename and return it as an Image."""
    # TODO: get the bytes, write them to filename in "wb" mode, open with Image(filename)
    return None

photo = download("https://trailtalk.test/photos/cedar-ridge.png", "cedar-ridge.png")
print(photo.width, photo.height)
photo.show()
```

```python check
def check(ns, out):
    f = ns.get("download")
    if not callable(f):
        return False, "Define a function named download(url, filename)."
    import os
    for url, name in [(B + "/photos/fern-gully.png", "check-fern.png"), (T + "/photos/bear-lake.png", "check-bear.png")]:
        img = f(url, name)
        if img is None or not hasattr(img, "get_pixel"):
            return False, "download should return the opened Image (from byuimage), not None."
        if not os.path.exists(name):
            return False, f"download didn't save the file {name}."
        if (img.width, img.height) != (48, 32):
            return False, f"The image from {url} should be 48 by 32 pixels, but yours is {img.width} by {img.height}."
    return True, "Got it: a small photo, 48 pixels wide and 32 tall. Time to look closer."
```

## Hints

- `data = requests.get(url).content`, then `with open(filename, "wb") as f: f.write(data)`.
- `return Image(filename)`
