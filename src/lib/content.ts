import "server-only";
// Lesson content, built from content/ by scripts/content/build-content.mjs
// (runs before `npm run dev` and `npm run build`). Format: content/README.md.
import data from "@/generated/content.json";

export type Stage = "checkpoint" | "milestone";
export type ActivityType = "example" | "tweak" | "fix" | "finish" | "concept" | "puzzle";
export type Difficulty = "easy" | "medium" | "hard";

/** `text` and `feedback` are inline HTML. */
export type Choice = { text: string; correct: boolean; feedback?: string };

export type Activity = {
  id: string;
  version: number;
  title: string;
  stage: Stage;
  type: ActivityType;
  difficulty: Difficulty;
  /** CS 111 source IDs, e.g. "lab/hyperlinks#Q8" (content/sources/cs111-web.yaml). */
  sources: string[];
  /** Python functions this activity defines for later activities. */
  provides: string[];
  /** Python functions from earlier activities that this activity calls. */
  uses: string[];
  /** Earlier activity IDs whose passing code runs first, in order (includes what those use). */
  preload: string[];
  lessonId: string;
  /** HTML (converted from the Markdown in content/ at build time). */
  story: string | null;
  /** HTML: a message from the rogue agent (shown in its terminal font). */
  agent: string | null;
  learn: string | null;
  task: string;
  hints: string[];
  /** Python; null for concept checks. */
  starter: string | null;
  /** Python defining check(ns, out) -> (passed, message); null for concept checks. */
  check: string | null;
  choices: Choice[] | null;
  /** An optional question for the field notebook, offered once the activity is done. */
  remember?: { title: string; question: string };
};

export type Lesson = {
  id: string;
  title: string;
  topic: string;
  /** Short label for the field notebook's tab. */
  tab: string;
  summary: string;
  /** HTML ranger notes: when the lesson first opens / when it's complete. */
  intro: string | null;
  outro: string | null;
  /** Revealed when the Milestone is passed (text is HTML). */
  clue: { title: string; text: string } | null;
  /** Extra things pinned to the case board along with the clue. */
  board: BoardExtra[];
  activities: Activity[];
};

export type BoardExtra =
  | { kind: "note"; text: string; from: string }
  | { kind: "review"; author: string; rating: number; text: string }
  /** `image` is host/path in the simulated sites; `drawing` is a built-in sketch. */
  | { kind: "photo"; caption: string; image?: string; drawing?: "goats" };

export type Characters = {
  mentor: { name: string; role: string };
  agent: { name: string };
};

export type Briefing = { title: string; signoff: string; /** HTML */ body: string };

export type Review = {
  author: string;
  rating: number;
  trail: string;
  date: string;
  /** inline HTML */
  text: string;
  /** A reply from the review site itself (inline HTML text). */
  reply: { from: string; text: string } | null;
};
export type Reviews = { site: string; tagline: string; reviews: Review[] };

export type BossQuestion = {
  id: string;
  ask: string;
  code?: string;
  /** The right choice is exactly what the code prints. */
  prints: boolean;
  /** Multiple choice; the first is right (shuffled before students see it). */
  choices?: string[];
  /** Typed code: Python expressions that must be true after it runs. */
  tests?: string[];
  solution?: string;
};
export type BossContent = {
  address: string;
  opening: string;
  /** First-visit taunt; `clues` lines are skipped for students who haven't found every clue. */
  greeting: { line: string; clues: boolean }[];
  /** What it says on later visits. */
  again: string;
  /** Said when a student gives up on a code question. */
  giveUp: string;
  /** Typed out when the student wins, before the screen powers off. */
  shutdown: string[];
  /** Typed out when the student loses. */
  gameOver: string[];
  hurt: string;
  wrong: string;
  timeout: string;
  victory: string;
  defeat: string;
  closing: { title: string; html: string };
  systems: ({ lesson: string; name: string; taunt: string; offline: string } & Record<Difficulty, BossQuestion[]>)[];
};

export type Expedition = {
  boss: BossContent | null;
  id: string;
  title: string;
  /** Short label for the field notebook's tab. */
  tab: string;
  summary: string;
  story: string | null;
  characters: Characters | null;
  briefing: Briefing | null;
  reviews: Reviews | null;
  /** HTML: the full deduction, shown once every clue is found. */
  deduction: string | null;
  lessons: Lesson[];
  /** Simulated websites: host → path → text or data: URL. */
  sites: Record<string, Record<string, string>>;
  /** Files placed in the student's working folder every run. */
  workspace: Record<string, string>;
  /** Python loaded before every activity (fake requests, check helpers). */
  harness: string;
};

const expeditions = (data as { expeditions: Expedition[] }).expeditions;

export function getExpeditions(): Expedition[] {
  return expeditions;
}

export function getExpedition(id: string): Expedition | undefined {
  return expeditions.find((e) => e.id === id);
}

/** The field notebook's tabs: every expedition and its lessons. */
export type NotebookTabs = { id: string; title: string; tab: string; lessons: { id: string; title: string; tab: string }[] }[];

export function getNotebookTabs(): NotebookTabs {
  return expeditions.map((e) => ({
    id: e.id,
    title: e.title,
    tab: e.tab,
    lessons: e.lessons.map((l) => ({ id: l.id, title: l.title, tab: l.tab })),
  }));
}

export function getLesson(expeditionId: string, lessonId: string): Lesson | undefined {
  return getExpedition(expeditionId)?.lessons.find((l) => l.id === lessonId);
}

/** Every activity in an expedition, in recommended order (for progress bars). */
export function getActivities(expeditionId: string): Activity[] {
  return getExpedition(expeditionId)?.lessons.flatMap((l) => l.activities) ?? [];
}
