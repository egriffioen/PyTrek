# PyTrek lesson content

Everything students practice with lives here, versioned in git (not in
MongoDB). Decisions behind this format: [docs/decisions.md §8–9](../docs/decisions.md).

```
content/
  sources/cs111-web.yaml        every CS 111 item activities can cite
  expeditions/web/              one expedition (unit)
    expedition.yaml             title, story, characters, lesson order, final deduction
    briefing.md                 the senior ranger's opening note (first visit)
    reviews.yaml                funny lost-hiker reviews shown after the briefing
    boss.yaml                   boss fight questions; holds the answers, so git-ignored (local only)
    boss.example.yaml           committed format sample for boss.yaml (made-up questions)
    harness.py                  Python loaded before every activity (fake requests, check helpers)
    sites/<host>/               simulated websites: pythoniatrails.test and trailtalk.test
    workspace/                  files in the student's working folder (byuimage.py, access.log)
    tools/build_sites.py        GENERATES sites/ and workspace/access.log from one table of facts
    <lesson>/lesson.yaml        lesson title, topic, intro/outro notes, clue, activity order
    <lesson>/<activity>.md      one activity
```

**Hierarchy:** an Expedition has Lessons (one per topic); each Lesson is a run
of **Checkpoints** that ends in one **Milestone**. The boss fight ends the
expedition.

## Commands
```bash
npm run content:build
```
Validates everything and writes `src/generated/content.json` (also runs
automatically before `npm run dev` and `npm run build`; errors fail the build).

```bash
npm run content:coverage -- --gaps
```
Lists CS 111 items that no activity covers yet (drop `-- --gaps` to see all).
Items that can't apply in the browser are marked `skip:` with a reason in the
catalog.

```bash
python scripts/content/test-activities.py .
```
Runs every activity through the real browser runner code (in regular Python):
each coding activity must **pass with a correct solution and fail with its
starter code**. Needs `beautifulsoup4`, `pillow`, and `matplotlib`. Correct
solutions are answers, so they live in `research/solutions/solutions.py`
(git-ignored).

### Changing the park's facts
Distances, visit counts, edit times, check-ins, photos, and the access log all
come from `tools/build_sites.py`, so the lessons agree with each other. Edit
the table there and rerun it (needs Pillow) instead of hand-editing `sites/`:

```bash
python content/expeditions/web/tools/build_sites.py
```

## Writing an activity

Add `<name>.md` to a lesson folder and list `<name>` in that lesson's
`lesson.yaml` under `activities` (order matters; the milestone goes last).

```markdown
---
id: urls-02            # unique forever; never reuse or rename once students use it
version: 1             # bump when the task or check changes meaningfully
title: Follow the detour
stage: checkpoint      # checkpoint | milestone
type: finish           # example | tweak | fix | finish | concept | puzzle
difficulty: easy       # easy | medium | hard
sources:               # CS 111 items this practices (IDs from sources/cs111-web.yaml)
  - rq/hyperlinks#urljoin
  - lab/hyperlinks#Q7
provides: [resolve]    # functions later activities may reuse (optional)
uses: [get_links]      # functions from earlier activities; the student's own code for them is
                       # preloaded and shown at the top of the starter (optional)
---

## Story
A few sentences that move the mystery forward.

## Agent
(optional) A message from the rogue agent, usually a code block of log lines.

## Learn
The minimum teaching needed, in Markdown.

## Task
What to do.

(code fence: python starter)
...starter code...

(code fence: python check)
def check(ns, out):
    # ns = the student's variables/functions, out = everything printed
    # Harness helpers: B (base URL), LOG (URLs requested), norm(u), short(u)
    return True, "Message shown to the student"

## Hints
- First hint (shown one at a time)
- Second hint
```

Write the two code fences as ```` ```python starter ```` and
```` ```python check ````. **Concept checks** (`type: concept`) have no code:
put `choices` in the header instead:

```yaml
choices:
  - text: "The right answer"
    correct: true
    feedback: "Why it's right"
  - text: "A tempting wrong answer"
    feedback: "Nudge toward the right idea"
```

An activity header can also have `remember: { title, question }`: an optional
field-notebook question, offered right after the activity is done. Use it on 2-4
activities per lesson, and ask about the skill without giving the answer.

## Lesson story fields (lesson.yaml)
- `intro`: Markdown note from the senior ranger, shown when the lesson first opens.
- `outro`: note shown when every activity is done.
- `clue`: `{ title, text }`, revealed when the Milestone passes and pinned to
  the case board. It must follow from what the student's code just found.
- `tab`: short topic name for the lesson's tab in the field notebook (the
  expedition has one too, in expedition.yaml).
- `board` (optional): one or two extras pinned beside the clue every few lessons
  for color (`note`, `review`, or `photo`). Only facts the student already knows.

## Rules
- No emojis anywhere (use the drawn marks in `src/components/story/marks.tsx`).
- Multiple-choice wrong answers should be plausible misconceptions, each with
  feedback that explains the misunderstanding.
- Cite at least one source. Use only IDs and PyTrek's own words: the CS 111
  course repo is private, so never copy its quiz, lab, or assignment text.
- Don't publish working answers to graded functions (HW05 `parse_robots` /
  `can_follow_link`, the Project 04 crawler). Teach the skill on the park site.
- Simulated pages go in `site/`: `site/index.html` is served at `/`,
  `site/trails/index.html` at `/trails/`, other files at their own path.
