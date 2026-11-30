# PyTrek data model (DRAFT for review)

PyTrek uses **MongoDB Atlas**. Each box below is a collection. Fields shown as
`{...}` or `[...]` are **embedded** inside the document; lines between boxes are
**references** (one document stores another's `_id`).

Lesson content is **not** in MongoDB: expeditions, lessons, activities, boss
questions, badge definitions, and the pretend web pages are static files that
ship with the app ([content/](../content/README.md)). MongoDB refers to them by ID (e.g. `activityId: "html-04"`).

**Names** (decided 11/19/2026, see [decisions.md §8](decisions.md#8-names-for-practice-activities-11192026)):
an **expedition** is a unit (e.g. `web`); it contains **lessons**; each lesson
is a run of short **checkpoint** activities ending in a larger **milestone**
activity. `stage` records which one an activity is; `activityType` records what
kind of task it is (a milestone can be a puzzle, for example).

```mermaid
erDiagram
    user ||--o{ session : "has (Better Auth)"
    user ||--o{ account : "sign-in methods (Better Auth)"
    user ||--|| progress : "has one"
    user ||--o{ enrollments : "has history"
    sections ||--o{ enrollments : "has history"
    sections ||--o{ user : "active members (activeSectionId)"
    user }o--o{ sections : "teaches (teacherIds)"
    user ||--o{ attempts : "makes"
    sections ||--o{ attempts : "made in (sectionId)"
    user ||--o{ bossRuns : "fights"
    user ||--o{ notes : "writes"
    user ||--o{ warmups : "completes"

    user {
        ObjectId _id
        string email "sign-in email, unique"
        string name "display username, free-form, shown on completion page"
        bool emailVerified "must be true to sign in"
        string role "student | teacher (TAs = teacher)"
        string timeZone "e.g. America/Denver"
        ObjectId activeSectionId "null for independent learners"
        object streak "{ current, longest, lastWarmupDate }"
        array badges "[{ badgeId, earnedAt }]"
        date createdAt
    }
    session {
        ObjectId _id
        ObjectId userId
        string token
        date expiresAt
    }
    account {
        ObjectId _id
        ObjectId userId
        string providerId "credential, or a later provider"
        string accountId "id within that provider"
    }
    sections {
        ObjectId _id
        string name "e.g. CS 111 Section 3"
        string term "e.g. Fall 2026"
        string joinCode "unique"
        array teacherIds "[userId]"
        bool archived
    }
    enrollments {
        ObjectId _id
        ObjectId userId
        ObjectId sectionId
        date joinedAt
        date leftAt "null while active"
    }
    progress {
        ObjectId _id
        ObjectId userId "unique, one per student"
        object expeditions "{ expeditionId: { activities, seen, boss } }"
        date updatedAt
    }
    attempts {
        ObjectId _id
        ObjectId userId
        ObjectId sectionId "section at time of attempt, or null"
        string activityId
        int activityVersion
        string expeditionId "copied from content"
        string lessonId "copied from content"
        string topic "copied from content"
        string difficulty "copied from content"
        string stage "checkpoint | milestone, copied from content"
        string activityType "example | tweak | fix | finish | concept | puzzle"
        bool correct
        int durationMs
        int hintsUsed
        string code "only if the activity opts in"
        date createdAt "server time"
    }
    notes {
        ObjectId _id
        ObjectId userId
        string pageId "unique per user"
        object page "{ id, title, text, question, stamp, section, createdAt }"
        date updatedAt
    }
    bossRuns {
        ObjectId _id
        ObjectId userId
        string runId "unique per user; set by the browser"
        ObjectId sectionId
        string expeditionId
        array questions "[{ questionId, level, right, timedOut, ms }]"
        string outcome "in-progress | won | lost | abandoned"
        object state "the fight as the page keeps it"
        float percentCorrect
        date startedAt
        date endedAt "server time"
    }
    warmups {
        ObjectId _id
        ObjectId userId
        string localDate "YYYY-MM-DD in the student's time zone"
        array questions "[{ questionId, version, kind, correct }]"
        int score
        date completedAt
    }
    holidays {
        ObjectId _id
        string date "YYYY-MM-DD"
        string name
    }
```

## Collections in detail

### `user` (Better Auth) + PyTrek profile fields
Better Auth creates `user`, `session`, `account` (the hashed password lives
here, `providerId: "credential"`), `verification` (email-verification and
password-reset tokens), and `rateLimit` (sign-in attempt counters shared across
Cloud Run copies). Better Auth's built-in `name` field is the student's
free-form **display username** (shown on the completion page). PyTrek adds:
| Field | Notes |
|---|---|
| `role` | `student` or `teacher` (TAs use `teacher`; same permissions for now) |
| `timeZone` | Detected from the browser; used for weekday streaks |
| `activeSectionId` | Current section (single source of truth); `null` for independent learners |
| `streak` (embedded) | `{ current, longest, lastWarmupDate }` |
| `badges` (embedded) | `[{ badgeId, earnedAt }]`; small, bounded list; badge definitions are content files |

### `sections`
`name`, `term`, unique `joinCode`, `teacherIds` (teachers and TAs), `archived`.
No member list: members are users whose `activeSectionId` matches.

### `enrollments`
One document per student per section joined: `userId`, `sectionId`,
`joinedAt`, `leftAt`. Keeps retake history and supports future Level 3 rosters.

### `progress` (one per student)
Organized by expedition so it can be split into one document per student per expedition
later if it grows too large:
```json
{
  "userId": "…",
  "expeditions": {
    "web": {
      "activities": {
        "html-04": { "version": 2, "completed": true, "completedAt": "…", "code": "def trail_facts(url): …" }
      },
      "seen": { "briefing:web": "…", "intro:web/http": "…" },
      "boss": { "bestPercent": 90, "bestRunId": "…", "completedAt": "…" }
    }
  },
  "updatedAt": "…"
}
```
`completedAt` is the first pass (server time); `code` is the latest passing
code, which later activities reuse. `seen` records story notes already read.
`boss.completedAt` is a **server timestamp**; the completion page shows it with
the display username, expedition, and best percent for the Canvas screenshot.

### `attempts`
Every try at an activity (unlimited). Expedition, lesson, topic, stage, and difficulty are
**copied** from the content file when the attempt is saved, so stats can be
grouped without a content catalog. `sectionId` is the section the student was
in at that moment. `code` is saved only on passing attempts (11/29/2026).

### `notes` (added 11/25/2026)
One document per field-notebook page (`pageId` unique per student). The page
is embedded as the browser keeps it, including its stamp (where it was
written) and section (which tab it's filed under).

### `bossRuns`
One document per boss fight, created at its first save and updated after
every answer until it ends (`in-progress` → `won` or `lost`; an unfinished
fight becomes `abandoned` when a new one starts). Each answer is embedded in
`questions` (a fight is short, so the list stays small), and `state` holds the
fight as the page keeps it, so leaving the page doesn't reset it. A finished
fight is never changed again. The best `percentCorrect` is the score shown
on the completion page.

### `warmups`
One per student per local day (`localDate` in the student's time zone): 5
embedded questions (3 concept, 2 coding/puzzle) and a score. The streak on
`user` is updated when a warm-up is completed; weekends and dates in
`holidays` don't break it.

### `holidays`
`date` and `name`; dates that don't break streaks (e.g. from the BYU academic
calendar).

## Indexes (planned)
| Collection | Index | Why |
|---|---|---|
| `user` | `activeSectionId` | Find a section's members |
| `sections` | `joinCode` (unique) | Join a section by code |
| `enrollments` | `{ userId, sectionId }` | Enrollment history lookups |
| `progress` | `userId` (unique) | One progress document per student |
| `attempts` | `{ sectionId, topic }` | Teacher stats |
| `attempts` | `{ userId, activityId }` | A student's history on an activity |
| `bossRuns` | `{ userId, expeditionId }` | Best run per expedition |
| `warmups` | `{ userId, localDate }` (unique) | One warm-up per day |

## The teacher view query (anonymous, minimum group of 5)
Pass rate per topic for one section, hiding any topic with fewer than 5 students:
```js
db.attempts.aggregate([
  { $match: { sectionId: SECTION_ID } },
  { $group: {
      _id: "$topic",
      students: { $addToSet: "$userId" },
      attempts: { $sum: 1 },
      correct: { $sum: { $cond: ["$correct", 1, 0] } }
  } },
  { $project: {
      topic: "$_id",
      studentCount: { $size: "$students" },
      passRate: { $divide: ["$correct", "$attempts"] }
  } },
  { $match: { studentCount: { $gte: 5 } } }   // hide small groups
])
```
Only these totals are sent to the teacher's browser; no user IDs leave the server.
