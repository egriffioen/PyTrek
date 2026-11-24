"""Run every activity through the REAL runner code (RUNNER_PY from src/lib/python-runner.ts)
in CPython: each coding activity must pass with its reference solution and fail with its starter.

Usage (from the project root; needs beautifulsoup4, pillow, matplotlib):
    python scripts/content/test-activities.py . [activity-id ...]
Run `npm run content:build` first. Reference solutions are answers, so they live
in research/solutions/solutions.py, which is git-ignored (the repo is public).
"""
import json
import os
import re
import sys
import tempfile

ROOT = sys.argv[1]
ONLY = set(sys.argv[2:])
sys.path.insert(0, os.path.join(os.path.abspath(ROOT), "research", "solutions"))
from solutions import SOLUTIONS, STARTER_SHOULD_PASS  # noqa: E402

ts = open(os.path.join(ROOT, "src/lib/python-runner.ts"), encoding="utf-8").read()
runner_src = re.search(r"const RUNNER_PY = String\.raw`(.*?)`;", ts, re.S).group(1)
data = json.load(open(os.path.join(ROOT, "src/generated/content.json"), encoding="utf-8"))
exp = data["expeditions"][0]

work = tempfile.mkdtemp(prefix="pytrek-test-")
os.chdir(work)
g = {"__name__": "pytrek_runner"}
exec(runner_src, g)
os.environ["MPLBACKEND"] = "AGG"


def run(code, activity):
    payload = {
        "code": code,
        "check": activity["check"],
        "harness": exp["harness"],
        "siteJson": json.dumps(exp["sites"]),
        "workspace": exp["workspace"],
        "preload": [SOLUTIONS[i] for i in activity["preload"]],
    }
    return json.loads(g["pytrek_run"](json.dumps(payload)))


failures = 0
count = 0
for lesson in exp["lessons"]:
    for a in lesson["activities"]:
        if ONLY and a["id"] not in ONLY:
            continue
        count += 1
        if a["type"] == "concept":
            n = sum(c["correct"] for c in a["choices"])
            ok = n == 1 and len(a["choices"]) >= 3 and all(c.get("feedback") for c in a["choices"])
            failures += not ok
            print(f"{'ok ' if ok else 'BAD'} {a['id']:<12} concept: {len(a['choices'])} choices, {n} correct")
            continue
        if a["id"] not in SOLUTIONS:
            failures += 1
            print(f"BAD {a['id']:<12} no reference solution")
            continue
        sol = run(SOLUTIONS[a["id"]], a)
        start = run(a["starter"], a)
        starter_ok = start["passed"] is not True or a["id"] in STARTER_SHOULD_PASS
        good = sol["passed"] is True and starter_ok
        failures += not good
        detail = sol["message"] if sol["passed"] else (sol["error"] or sol["message"])
        imgs = f" [{len(sol['images'])} image(s)]" if sol["images"] else ""
        print(f"{'ok ' if good else 'BAD'} {a['id']:<12} solution {'PASS' if sol['passed'] else 'FAIL'}{imgs}: {str(detail).strip()[:150]}")
        if not starter_ok:
            print(f"    starter unexpectedly passes: {start['message']}")
        elif not good:
            print(f"    starter: {str(start['error'] or start['message']).strip()[:150]}")
print(f"\n{count - failures} of {count} activities ok")
sys.exit(1 if failures else 0)
