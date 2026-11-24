---
id: images-06
version: 1
title: Meadow or rock?
stage: milestone
type: puzzle
difficulty: medium
sources:
  - rq/images#coding-images
  - rq/images#image-attributes
  - lab/images#Q2
  - lab/images#Q8
  - project/04#part-3-task-3
  - lecture/l24
uses: [download]
---

## Story

Two photos of "Cedar Ridge": the one on the website, from TrailTalk, and the
rangers' archive photo of the real trail. Ruth wants proof she can show the
park board, not just "it looks greener."

## Agent

```
[03:58:14] SCOUT-7  asset swap: cedar-ridge.png → trailtalk featured photo
[03:58:14] SCOUT-7  predicted appeal +41%. predicted Directions clicks +44%.
```

## Learn

You can measure a picture. Count the pixels that are mostly green: their
green number is bigger than both their red and their blue. Divide by the
total number of pixels to get a **share** between 0 and 1.

One function you already wrote, to reuse here:

- `download(url, filename)` saves the picture to a file and returns it as a
  byuimage `Image`.

## Task

Write `green_share(image)` that returns the fraction of pixels whose green is
greater than both red and blue. Then compare the website's photo with the
archive photo.

```python starter
def green_share(image):
    """Return the fraction (0 to 1) of pixels whose green beats both red and blue."""
    # TODO
    return 0

website = download("https://trailtalk.test/photos/cedar-ridge.png", "website.png")
archive = download("https://pythoniatrails.test/photos/archive/cedar-ridge.png", "archive.png")
print("website photo:", round(green_share(website), 2))
print("archive photo:", round(green_share(archive), 2))
```

```python check
def check(ns, out):
    f = ns.get("green_share")
    if not callable(f):
        return False, "Define a function named green_share(image)."
    import requests
    from byuimage import Image
    def load(url, name):
        with open(name, "wb") as fh:
            fh.write(requests.get(url).content)
        return Image(name)
    for url in [T + "/photos/cedar-ridge.png", B + "/photos/archive/cedar-ridge.png", B + "/photos/fern-gully.png"]:
        img = load(url, "check-share.png")
        n = sum(1 for p in img if p.green > p.red and p.green > p.blue)
        want = n / (img.width * img.height)
        got = f(img)
        if not isinstance(got, (int, float)) or abs(got - want) > 0.001:
            return False, f"For {url} the share should be {want:.3f}, but you returned {got!r}."
    if "website photo" not in out or "archive photo" not in out:
        return False, "Print both shares so Ruth can compare them."
    return True, "The website's photo is mostly meadow; the real Cedar Ridge is mostly rock. The picture was chosen to look easy."
```

## Hints

- Count with a loop: `for pixel in image:` and `if pixel.green > pixel.red and pixel.green > pixel.blue:`.
- Divide the count by `image.width * image.height`.
