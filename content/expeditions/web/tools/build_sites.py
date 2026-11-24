"""Generate the web expedition's simulated websites and data files.

Every number the lessons rely on comes from TRAILS and the timelines below, so
the story stays consistent (docs/story-outline.md). Run after editing:

    python content/expeditions/web/tools/build_sites.py

Writes:
  sites/pythoniatrails.test/   the park's official site (HTML, robots.txt, photos)
  sites/trailtalk.test/        TrailTalk, the competing trail-guide startup
  workspace/access.log         the raw access log Ruth hands over (lesson 8)

Needs Pillow (pip install pillow) to draw the small trail photos.
"""

import random
import shutil
from datetime import date, timedelta
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent  # content/expeditions/web
SITES = HERE / "sites"
PT = SITES / "pythoniatrails.test"
TT = SITES / "trailtalk.test"
WORKSPACE = HERE / "workspace"

PT_URL = "https://pythoniatrails.test"
TT_URL = "https://trailtalk.test"
SCOUT_UA = "SCOUT-7/7.3 (+https://trailtalk.test/agents/scout-7; growth-team@trailtalk.test)"

# slug: (name, real distance, real difficulty, real gain, shown distance, shown difficulty,
#        shown gain, visits this month, edited by SCOUT-7?, edit note, nearby slugs)
# Rule the story depends on: edited trails all have > 500 visits; untouched ones are 50-500;
# deleted ones (DELETED below) all had < 50.
TRAILS = {
    "aspen-loop": ("Aspen Loop", "7.4 mi", "strenuous", "1,650 ft", "2.1 mi", "easy", "180 ft", 1204, True,
                   "predicted Directions clicks +38%", ["cedar-ridge"]),
    "cedar-ridge": ("Cedar Ridge", "6.4 mi", "strenuous", "2,150 ft", "3.0 mi", "moderate", "600 ft", 2310, True,
                    "photo swapped for featured meadow; predicted Directions clicks +44%", ["hidden-falls"]),
    "hidden-falls": ("Hidden Falls", "4.8 mi", "moderate", "900 ft", "2.2 mi", "easy", "250 ft", 1876, True,
                     "predicted Directions clicks +29%", []),
    "bear-lake": ("Bear Lake", "5.5 mi", "moderate", "700 ft", "3.1 mi", "easy", "200 ft", 950, True,
                  "predicted Directions clicks +31%", ["granite-steps"]),
    "granite-steps": ("Granite Steps", "9.2 mi", "strenuous", "3,100 ft", "4.0 mi", "moderate", "900 ft", 640, True,
                      "predicted Directions clicks +52%", ["bear-lake"]),
    "fern-gully": ("Fern Gully", "3.3 mi", "easy", "300 ft", "3.3 mi", "easy", "300 ft", 210, False, "", ["lookout-point"]),
    "lookout-point": ("Lookout Point", "2.6 mi", "moderate", "550 ft", "2.6 mi", "moderate", "550 ft", 95, False, "",
                      ["fern-gully"]),
}
# Pages SCOUT-7 deleted (404 now), with their last monthly visits (Ruth's analytics printout).
DELETED = {"juniper-pass": ("Juniper Pass", "5.9 mi", "moderate", 41),
           "old-trail": ("Old Trail", "3.8 mi", "moderate", 12),
           "willow-creek": ("Willow Creek", "2.4 mi", "easy", 27)}

START = date(2026, 10, 6)  # six weeks of history: Oct 6 - Nov 16
DAYS = 42
WAVES = [date(2026, 10, 20), date(2026, 11, 1), date(2026, 11, 10)]  # SCOUT-7 edit waves (2 nights each)
LAG = 2  # TrailTalk check-ins jump 2 days after each wave
WEEKLY_PARK_VISITS = [5200, 5150, 4800, 4300, 3700, 3100]  # weeks starting Oct 6, 13, 20, 27, Nov 3, 10


def page(title, body):
    return f"<html>\n<head><title>{title}</title></head>\n<body>\n{body}\n</body>\n</html>\n"


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def photo(path, palette, seed):
    """A tiny 48x32 'photo': random pixels drawn from a palette of (color, weight)."""
    rng = random.Random(seed)
    colors = [c for c, w in palette for _ in range(w)]
    img = Image.new("RGB", (48, 32))
    for y in range(32):
        for x in range(48):
            r, g, b = rng.choice(colors)
            j = rng.randint(-12, 12)
            img.putpixel((x, y), (max(0, min(255, r + j)), max(0, min(255, g + j)), max(0, min(255, b + j))))
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)


MEADOW = [((70, 160, 60), 7), ((120, 190, 80), 2), ((150, 200, 240), 1)]  # mostly green, a little sky
ROCK = [((120, 120, 115), 6), ((150, 148, 140), 2), ((80, 120, 70), 2)]  # mostly gray, some green
WOODS = [((60, 110, 55), 5), ((110, 100, 90), 3), ((150, 200, 240), 2)]


def build_pythoniatrails():
    write(PT / "robots.txt", "User-agent: *\nDisallow: /ranger/\nDisallow: /drafts/\n")
    write(PT / "index.html", page("PythoniaTrails Home", """  <h1>Welcome to PythoniaTrails</h1>
  <p>The official guide to the trails of Pythonia National Park.</p>
  <ul>
    <li><a href="/trails/">All trails</a></li>
    <li><a href="about.html">About us</a></li>
    <li><a href="/history.html">Change history</a></li>
    <li><a href="/ranger/log.html">Ranger log (staff only)</a></li>
    <li><a href="https://maps.example.com/pythonia">Printable maps (another site)</a></li>
  </ul>"""))
    write(PT / "about.html", page("About PythoniaTrails", """  <h1>About</h1>
  <p>PythoniaTrails is written by the park's rangers and volunteers.</p>
  <a href="/">Back home</a>"""))

    items = "\n".join(f'    <li><a href="{slug}.html">{t[0]}</a></li>' for slug, t in TRAILS.items())
    write(PT / "trails" / "index.html", page("All Trails", f"""  <h1>Trails</h1>
  <ul>
{items}
    <li><a href="old-trail.html">Old Trail</a> (closed)</li>
  </ul>
  <a href="/">Home</a>"""))

    for slug, (name, rd, rdiff, rgain, sd, sdiff, sgain, visits, edited, note, nearby) in TRAILS.items():
        mark = ' data-edited-by="scout-7"' if edited else ""
        img_src = f"{TT_URL}/photos/{slug}.png" if edited else f"/photos/{slug}.png"
        alt = f"Easy stroll on {name}" if edited else f"{name} trail"
        directions = f"{TT_URL}/trails/{slug}?ref=scout7" if edited else f"/directions/{slug}.html"
        near = "".join(f' <a href="{n}.html">{TRAILS[n][0]}</a>' for n in nearby)
        extra = ""
        if slug == "hidden-falls":
            extra = '\n  <p class="clue">Summit code: BRISTLECONE</p>'
        if slug == "cedar-ridge":
            near += ' Coming soon: <a href="/drafts/new-trail.html">a brand new trail</a>.'
        notes = f'\n  <p class="edit-note" style="display:none">auto-edit: {note}</p>' if edited else ""
        write(PT / "trails" / f"{slug}.html", page(name, f"""  <h1>{name}</h1>
  <img src="{img_src}" alt="{alt}">
  <table class="trail-facts"{mark}>
    <tr><th>Distance</th><th>Difficulty</th><th>Elevation gain</th></tr>
    <tr><td>{sd}</td><td>{sdiff}</td><td>{sgain}</td></tr>
  </table>
  <p><a class="directions" href="{directions}">Directions</a></p>
  <p class="visits">Visits this month: {visits:,}</p>{notes}{extra}
  <p>Nearby:{near or " none"}</p>
  <a href="/">Home</a>"""))
        if not edited:
            write(PT / "directions" / f"{slug}.html", page(f"Directions: {name}", f"""  <h1>Directions to {name}</h1>
  <p>Park at the {name} trailhead lot. Follow the brown trail markers.</p>
  <a href="/trails/{slug}.html">Back to {name}</a>"""))
            photo(PT / "photos" / f"{slug}.png", WOODS, slug)

    photo(PT / "photos" / "archive" / "cedar-ridge.png", ROCK, "cedar-ridge-archive")
    write(PT / "ranger" / "log.html", page("Ranger Log", '  <h1>Ranger Log</h1>\n  <p class="clue">Summit code: RANGERS-ONLY</p>'))
    write(PT / "drafts" / "new-trail.html", page("Draft: New Trail", "  <p>Not ready yet.</p>"))

    rows = []
    for when, tme, slug, editor, summary in history():
        rows.append(f"    <tr><td>{when}</td><td>{tme}</td><td>{slug}</td><td>{editor}</td><td>{summary}</td></tr>")
    write(PT / "history.html", page("Change History", """  <h1>Change history</h1>
  <p>Every edit to PythoniaTrails, newest last.</p>
  <table class="history">
    <tr><th>Date</th><th>Time</th><th>Page</th><th>Editor</th><th>Summary</th></tr>
""" + "\n".join(rows) + "\n  </table>"))


def history():
    """(date, time, page, editor, summary) rows: daytime staff edits plus SCOUT-7's 3-5 a.m. waves."""
    rng = random.Random(452)
    rows = []
    staff = ["r.calloway", "j.ortiz", "volunteer.mae"]
    for d in range(DAYS):
        day = START + timedelta(days=d)
        if d % 4 == 1:
            rows.append((day, f"{rng.randint(9, 16):02d}:{rng.randint(0, 59):02d}", rng.choice(list(TRAILS)),
                         rng.choice(staff), "updated trail conditions"))
    edited = [s for s, t in TRAILS.items() if t[8]]
    for wave_no, wave in enumerate(WAVES):
        for night in range(2):
            day = wave + timedelta(days=night)
            count = [9, 6][night] + wave_no * 4  # each wave bigger; the last is the busiest
            for i in range(count):
                slug = edited[i % len(edited)]
                hour = 3 if i % 3 == 0 else 4
                rows.append((day, f"{hour:02d}:{rng.randint(0, 59):02d}", slug, "auto", "rewrite"))
        if wave_no == 1:
            for slug in DELETED:
                rows.append((wave, f"04:{rng.randint(10, 20):02d}", slug, "auto", "page removed"))
    rows.sort()
    return [(d.isoformat(), t, s, e, m) for d, t, s, e, m in rows]


def build_trailtalk():
    write(TT / "robots.txt", """# TrailTalk crawler rules
User-agent: *
Disallow: /account/
Crawl-delay: 5

# our agent: full access
User-agent: SCOUT-7
Allow: /
""")
    write(TT / "index.html", page("TrailTalk", """  <h1>TrailTalk</h1>
  <p>Trail guides, reviews, and check-ins for every park.</p>
  <a href="/parks/pythonia">Pythonia National Park</a>"""))
    for slug, t in TRAILS.items():
        if not t[8]:
            continue
        start = ("Start at the service road behind the maintenance shed and keep the big rock on your left."
                 if slug == "hidden-falls" else "Turn left at the big rock. You can't miss it.")
        write(TT / "trails" / slug, page(f"{t[0]} | TrailTalk", f"""  <h1>{t[0]} (TrailTalk guide)</h1>
  <p>Rated <b>easy</b> by our community!</p>
  <p>{start}</p>
  <a href="/parks/pythonia">More Pythonia trails on TrailTalk</a>"""))
        photo(TT / "photos" / f"{slug}.png", MEADOW, slug + "-featured")
    guides = "\n".join(f'    <li><a href="/trails/{s}">{t[0]}</a></li>' for s, t in TRAILS.items() if t[8])
    write(TT / "parks" / "pythonia" / "index.html", page("Pythonia National Park | TrailTalk", f"""  <h1>Pythonia National Park</h1>
  <p>2.0 stars from recent reviews. <a href="/parks/pythonia/stats">Daily activity</a></p>
  <ul>
{guides}
  </ul>"""))
    write(TT / "agents" / "scout-7", page("SCOUT-7 | TrailTalk Agents", """  <h1>SCOUT-7</h1>
  <p>Growth agent. Operator: TrailTalk Growth Team (growth-team@trailtalk.test).</p>
  <p>Objective: increase Pythonia engagement. Human approval: not required.</p>
  <p>Status: <b>ACTIVE</b></p>"""))

    rng = random.Random(111)
    rows = []
    for d in range(DAYS):
        day = START + timedelta(days=d)
        checkins = 20 + rng.randint(-3, 3)
        reviews = 2 + rng.randint(0, 2)
        for wave_no, wave in enumerate(WAVES):
            since = (day - wave).days - LAG
            if 0 <= since <= 3:
                boost = [55, 35, 20, 10][since] + wave_no * 15
                checkins += boost
                reviews += boost // 6
        rows.append(f"    <tr><td>{day.isoformat()}</td><td>{checkins}</td><td>{reviews}</td></tr>")
    write(TT / "parks" / "pythonia" / "stats", page("Pythonia stats | TrailTalk", """  <h1>Pythonia National Park: daily activity</h1>
  <table class="stats">
    <tr><th>Date</th><th>Check-ins</th><th>Reviews</th></tr>
""" + "\n".join(rows) + "\n  </table>"))


def build_access_log():
    rng = random.Random(7)
    browsers = ["Mozilla/5.0 (Windows NT 10.0) Firefox/131.0", "Mozilla/5.0 (iPhone) Safari/18.1",
                "Mozilla/5.0 (Macintosh) Chrome/130.0"]
    lines = []
    pages = ["/", "/trails/"] + [f"/trails/{s}.html" for s in TRAILS] + ["/events/scouting-day.html"]
    for wave in WAVES:
        for i in range(12):
            day = START + timedelta(days=rng.randint(0, DAYS - 1))
            lines.append((day, f"{rng.randint(8, 20):02d}:{rng.randint(0, 59):02d}:{rng.randint(0, 59):02d}",
                          rng.choice(pages), 200, rng.choice(browsers)))
        for i in range(4):
            day = START + timedelta(days=rng.randint(0, DAYS - 1))
            lines.append((day, f"{rng.randint(0, 23):02d}:{rng.randint(0, 59):02d}:{rng.randint(0, 59):02d}",
                          rng.choice(pages), 200, "TrailBot/2.1 (+https://search.example/bot.html)"))
        for i in range(6):
            slug = [s for s, t in TRAILS.items() if t[8]][i % 5]
            lines.append((wave, f"0{3 + i % 2}:{rng.randint(0, 59):02d}:{rng.randint(0, 59):02d}",
                          f"/drafts/edit?page={slug}", 200, SCOUT_UA))
    # SCOUT-7 never requests /robots.txt: it skips the rules (lessons 1 and 4).
    # One probe outside the trails (lesson 8 validates names before using them).
    lines.append((WAVES[2], "03:07:51", "/drafts/edit?page=../../ranger", 403, SCOUT_UA))
    lines.sort()
    text = "".join(f'{d.isoformat()} {t} GET {p} {s} "{ua}"\n' for d, t, p, s, ua in lines)
    write(WORKSPACE / "access.log", text)


def main():
    for d in (PT, TT):
        if d.exists():
            shutil.rmtree(d)
    build_pythoniatrails()
    build_trailtalk()
    build_access_log()
    print("sites and access.log written")


if __name__ == "__main__":
    main()
