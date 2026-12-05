# PyTrek: Final Report

**C S 452: Database Modeling Concepts (BYU), Fall 2026** · Solo project

- **Live site:** https://pytrek.org
- **Repo:** https://github.com/egriffioen/PyTrek
- **Share as an example for future students:** No, I might make the github private in the future

## Summary

PyTrek is a gamified, in-browser Python practice site for BYU's CS 111. Students
work through the web unit as a detective story (a rogue AI agent called SCOUT-7
is vandalizing a national park's website), solving coding and multiple-choice
checkpoints, keeping a field notebook, and finishing with a timed boss fight.
Python runs in the student's own browser with Pyodide, and progress is saved to
MongoDB Atlas through a Next.js app on Google Cloud Run.

## Demo

**Multiple-choice question:** a wrong answer gets specific feedback, then the
right one passes the checkpoint.

![Answering a multiple-choice checkpoint](images/demo/pytrek-multiple-choice.gif)

**Coding question:** the student's code runs as real Python in the browser
against a simulated website, and a hidden check gives feedback.

![Solving a coding checkpoint](images/demo/pytrek-coding-question.gif)

**Field notebook:** Ruth's sticky note adds a page to the notebook, filed under
the lesson's tab, where the student writes their own notes.

![Adding a page to the field notebook](images/demo/pytrek-notebook.gif)

**Entering the boss fight:** the summit on the trail map opens SCOUT-7's
monitor; "Shut it down" starts the fight against its eight systems.

![Entering the boss fight](images/demo/pytrek-boss-enter.gif)

**Boss fight questions:** easy (1 damage, 20 seconds), medium (2 damage, read
code, 60 seconds), and hard (3 damage, write code that real Python runs, 150
seconds).

![Easy, medium, and hard boss fight questions](images/demo/pytrek-boss-questions.gif)

## Diagrams

### System design

```mermaid
flowchart LR
    subgraph browser["Student's browser (untrusted)"]
        ui["Next.js React pages<br/>trail map, lessons, notebook,<br/>boss fight, certificate"]
        editor["Code editor<br/>(CodeMirror)"]
        subgraph worker["Web Worker"]
            pyodide["Pyodide<br/>(Python in the browser)"]
            fakeweb["Simulated web<br/>(fake requests + park site pages)"]
            checks["Answer checks"]
        end
        ui --> editor
        editor -->|"student code"| pyodide
        pyodide --> fakeweb
        pyodide --> checks
        checks -->|"pass / fail"| ui
    end

    subgraph gcp["Google Cloud Run (Docker container)"]
        direction TB
        next["Next.js server<br/>pages + static lesson content"]
        api["API routes<br/>progress, attempts, notes,<br/>boss runs, boss grading"]
        auth["Better Auth<br/>(email + password sessions)"]
        next --- api
        api --- auth
    end

    atlas[("MongoDB Atlas<br/>users, sessions, progress,<br/>attempts, notes, bossRuns")]
    secrets["Secret Manager<br/>(DB URI, auth secret, SMTP password)"]
    smtp["Email (SMTP)<br/>verification + password reset"]
    cdn["jsDelivr CDN<br/>(Pyodide runtime)"]
    domain["pytrek.org<br/>(Cloud Run domain mapping)"]
    canvas["Canvas<br/>(student uploads certificate<br/>screenshot; grades live here)"]

    browser -->|"HTTPS + session cookie"| domain
    domain -->|"maps to"| gcp
    gcp ==>|"MongoDB driver (TLS)"| atlas
    secrets -.->|"env at startup"| gcp
    gcp -->|"sign-in emails"| smtp
    worker -->|"download once, cached"| cdn
    browser -.->|"screenshot"| canvas
```

### Data model (as built)

Lesson content (expeditions, lessons, activities, boss questions, simulated
websites) is static files in the repo, not database documents; MongoDB refers to
it by ID. The full design, including the planned `sections`, `enrollments`, and
`warmups` collections for teacher stats and daily warm-ups, is in
[data-model.md](data-model.md).

```mermaid
erDiagram
    user ||--o{ session : "has (Better Auth)"
    user ||--o{ account : "sign-in methods (Better Auth)"
    user ||--|| progress : "has one"
    user ||--o{ attempts : "makes"
    user ||--o{ notes : "writes"
    user ||--o{ bossRuns : "fights"

    user {
        ObjectId _id
        string email "unique"
        string name "display username"
        bool emailVerified
        string timeZone
    }
    progress {
        ObjectId userId "unique"
        object expeditions "{ web: { activities, seen, boss } }"
        date updatedAt
    }
    attempts {
        ObjectId userId
        string activityId
        int activityVersion
        string expeditionId "copied from content"
        string lessonId "copied from content"
        string difficulty "copied from content"
        string activityType
        bool correct
        int hintsUsed
        string code "passing attempts only"
        date createdAt "server time"
    }
    notes {
        ObjectId userId
        string pageId "unique per user"
        object page "embedded notebook page"
        date updatedAt
    }
    bossRuns {
        ObjectId userId
        string runId "unique per user"
        string expeditionId
        string status "in-progress | won | lost | abandoned"
        array questions "embedded answers"
        object state "fight as the page keeps it"
        date startedAt
    }
```

More detail: [system-design.md](system-design.md), [data-model.md](data-model.md),
and every design decision with its reasons in [decisions.md](decisions.md).

## What I learned

1. **Running untrusted code safely by not running it on the server.** One of the issues I was concerned about is how to actually run the python for the students. I found pyodide, which runs each student's code on their own computer. It was cool to find and implement a resource that helps protect the safety and security of my website and the server. It also helps keep the costs low, and because Pyodide runs in a Web Worker, the page can stop the worker if code runs too long, which catches infinite loops.
2. **Deploying a real service on Google Cloud.** I created a docker image for my code/server, and used that with Cloud Run to host the site. I integrated the Google Secret Manager for important environment credentials that need to be protected. I bought a domain on porkbun and used custom domain mapping so that my site can be reached at pytrek.org.
3. **Coding with Claude puts me in the designer role.** Obviously agentic coding has changed how software engineers program. I learned that the importance of my role as an engineer is in design. I spent a long time deciding which technologies I wanted to use, and discussing how we should store our data. I also got to tap into my creativity in deciding the story, creating the maps, and designing the boss fight. It was awesome to be able to fully experience creating a project with Claude as a designer, and realizing how my software engineering knowledge helps me guide Claude to get the product I want. I have a lot more confidence that I can do whatever project in the future because of this.

## Does the project integrate with AI?

No. PyTrek doesn't call an AI model. All the questions, hints, and checks are written by hand in the lesson content. 

The idea of AI is part of the story instead: the villain,
SCOUT-7, is an AI agent that ignored `robots.txt` and chased an engagement
metric, which ties the web unit's topics (crawling politeness, HTTP, scraping)
to a current, real-world question about how bots should behave on the web.

In the future, I might integrate an AI chatbot for the hints, to give hints specific to the user's code, without giving the answer. I want to be careful of integrating AI on a site that's supposed to help students learn to code. I don't want students to depend on it.

## How I used AI to build the project

I built PyTrek with Claude Code as a pair programmer, while making the design
decisions myself (they are written down with reasons in
[decisions.md](decisions.md)). I used it to:

- **Compare options before deciding:** databases and hosting (MongoDB Atlas vs.
  Firebase, Cloud Run vs. others, with prices), email providers, layouts for the
  homepage, notebook, and boss fight entrance. With these UI options, Claude would create mock ups, and swappable prototypes so I could test and see what the site would look like depending on the choices I made.
- **Write and review code:** scaffolding the Next.js app and Docker build,
  Better Auth sign-in, the Pyodide worker, the lesson engine, the boss fight, and
  MongoDB saving; then running code reviews and fixing what they found (for
  example, 10 findings on the sign-in flow).
- **Write and check content:** mapping every CS 111 web-unit topic to its
  reading, lab, and homework, drafting 54 activities and 48 boss questions from
  that map, and a script that runs every activity's checks.
- **Deploy and operate:** Cloud Run, Secret Manager, the custom domain, and a
  read-only MongoDB connection so the AI could inspect real data without being
  able to change it.
- **Make this report's demo GIFs:** recorded by driving the live site in the
  browser.

## Why this project is interesting to me

I've had this project idea since the beginning of the semester. I graduate at the end of this semester, and I've realized that real coding practice helps me learn WAY more than lectures, which is why zyBooks can be helpful. But zyBooks can be boring and tedious to go through. I've had certain cs projects like the bomb and attack lab in CS 224 and the treasure hunt in CS 324 which made coding feel more like solving puzzles while I still learned. I feel passionate about making it easier to learn how to code. I didn't code until college because it felt so intimidating to me. I tried Codecademy once, but just got overwhelmed quickly. I want to give back and help other students on their coding journey. By using stories and games, it will hopefully lower the barrier of entry and encourage students to learn.

## Failover, scaling, performance, authentication, and concurrency

### Failover
- **Cloud Run** runs the app as stateless containers: if one crashes, Cloud Run
  replaces it, and any container can serve any request because all state is in
  MongoDB or the browser.
- **MongoDB Atlas** runs every cluster, including the free tier, as a
  three-node replica set; if the primary fails, a secondary is elected and the
  driver reconnects automatically.
- **A slow or failing server doesn't block a lesson.** Code runs and is checked
  in the browser, and pages read and write a browser copy of the student's
  progress first. Saves to the account go through a queue that retries a failed
  request three times with increasing waits, and sends anything still pending
  when the student leaves the page. The account in MongoDB stays the source of
  truth: it's loaded again whenever a page opens.
- **Secrets** live in Secret Manager, not in the image, so a redeploy or new
  revision can be rolled back in Cloud Run without touching credentials.

### Scaling
- **Student code costs the server nothing:** every student's Python runs on
  their own computer, so a whole class practicing at once doesn't add server
  compute.
- **Cloud Run scales automatically** from zero to many containers when a class
  logs in before a deadline (a cold start after idle takes a few seconds).
- **Lesson content is static** and ships with the app, so serving a lesson
  doesn't hit the database.
- **One database client per container** is reused across requests so new
  containers don't exhaust Atlas's connection limit.
- **Cost:** $0 for the pilot (Cloud Run and Atlas free tiers); for about 10,000
  active students, Atlas Flex (about $8–30/month) and pay-per-use Cloud Run,
  well under a cent per student per month.

### Performance
- Pyodide downloads once from a CDN and is cached by the browser;
  it starts in a Web Worker so the page stays responsive.
- Indexes match the queries: `progress.userId` (unique),
  `notes {userId, pageId}` (unique), `attempts {userId, activityId}`,
  `bossRuns {userId, expeditionId, startedAt}` and `{userId, runId}` (unique).
- A lesson page loads a student's whole expedition with one `progress` lookup
  plus the latest boss run.
- Typing in the notebook is batched: a change is sent after a moment of quiet,
  and only the newest version of each page is sent.

### Authentication
- **Better Auth** with email + password (Google sign-in was dropped because
  BYU may not allow requiring Google accounts). Passwords are hashed;
  email verification is required before sign-in; password reset by email
  revokes other sessions; sessions last 30 days in an httpOnly, Secure,
  SameSite cookie.
- **Rate limits** are stored in the database and keyed on the real client IP
  behind Cloud Run's proxy.
- **Authorization:** every API route reads the session and only touches the
  signed-in user's own documents.
- **Privacy:** grades never live in PyTrek. Students screenshot a certificate
  (display name, best score, server timestamp) and upload it to Canvas.
- **Answer security:** multiple-choice answers in the boss fight are graded on
  the server, so they never reach the page; lesson checks run in the browser,
  which is an accepted risk because grades come from the certificate's
  server-recorded score.

### Concurrency
- **Atomic, field-level updates** instead of read-modify-write: saving a
  passed activity uses `$set` on just that activity's path in the `progress`
  document, so two tabs saving different activities can't overwrite each other.
- **First-write-wins timestamps:** an activity's `completedAt` is set by an
  update filtered on `completedAt: {$exists: false}`, so the first pass's time
  is kept even if two passes arrive at once.
- **Best score only goes up:** the boss best score is updated with a filter
  that matches only when the new percent is higher, so a lower score finishing
  later can't replace a better one.
- **Upserts with unique indexes** (`progress.userId`, `notes {userId, pageId}`,
  `bossRuns {userId, runId}`) make retries and double-submits safe: a repeated
  save updates the same document instead of creating a duplicate.
- **Finished boss fights are never changed again**, and starting a new fight
  marks any unfinished one `abandoned`, so only one fight per student is live.

## Project log

Hours and what was done each day: [PROJECT_LOG.md](../PROJECT_LOG.md).
