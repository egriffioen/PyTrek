import "server-only";
import { ObjectId, type Collection } from "mongodb";
import { getDb } from "./mongodb";

/**
 * Each student's saved work in MongoDB (docs/data-model.md):
 *   progress  one per student: finished activities (with the passing code later
 *             activities reuse), story notes read, and the boss fight
 *   attempts  every run of an activity
 *   notes     field-notebook pages
 *   bossRuns  every boss fight, from its first question, with each answer
 * Lesson content stays in content/; documents refer to it by id.
 */

type ActivityDone = { version: number; completed: true; completedAt: Date; code?: string };
type ExpeditionProgress = {
  activities?: Record<string, ActivityDone>;
  seen?: Record<string, Date>;
  boss?: { bestPercent?: number; bestRunId?: string; completedAt?: Date };
};
type ProgressDoc = { userId: ObjectId; expeditions?: Record<string, ExpeditionProgress>; createdAt: Date; updatedAt: Date };

export type NotePage = {
  id: string;
  title: string;
  text: string;
  question?: string;
  stamp: Record<string, unknown>;
  section?: Record<string, unknown>;
  createdAt: string;
};
type NoteDoc = { userId: ObjectId; pageId: string; page: NotePage; updatedAt: Date };

const progress = (): Collection<ProgressDoc> => getDb().collection<ProgressDoc>("progress");
const notes = (): Collection<NoteDoc> => getDb().collection<NoteDoc>("notes");
const attempts = () => getDb().collection("attempts");
const bossRuns = () => getDb().collection("bossRuns");

/** Create indexes once per server process (createIndex does nothing if they exist). */
let indexes: Promise<unknown> | null = null;
function ensureIndexes() {
  indexes ??= Promise.all([
    progress().createIndex({ userId: 1 }, { unique: true }),
    notes().createIndex({ userId: 1, pageId: 1 }, { unique: true }),
    attempts().createIndex({ userId: 1, activityId: 1 }),
    bossRuns().createIndex({ userId: 1, expeditionId: 1, startedAt: -1 }),
    bossRuns().createIndex({ userId: 1, runId: 1 }, { unique: true }),
  ]).catch((err) => {
    indexes = null;
    throw err;
  });
  return indexes;
}

const oid = (userId: string) => new ObjectId(userId);

/** Everything the lesson pages need for one expedition, in the shape the browser keeps it. */
export async function loadState(userId: string, expeditionId: string) {
  await ensureIndexes();
  const [doc, pages, lastRun] = await Promise.all([
    progress().findOne({ userId: oid(userId) }),
    notes().find({ userId: oid(userId) }).sort({ "page.createdAt": 1 }).toArray(),
    // The newest fight, so leaving the page mid-fight picks it back up.
    bossRuns().findOne({ userId: oid(userId), expeditionId }, { sort: { startedAt: -1 }, projection: { state: 1 } }),
  ]);
  const exp = doc?.expeditions?.[expeditionId] ?? {};
  const done: Record<string, { version: number; at: string }> = {};
  const passingCode: Record<string, string> = {};
  for (const [id, a] of Object.entries(exp.activities ?? {})) {
    done[id] = { version: a.version, at: a.completedAt.toISOString() };
    if (a.code !== undefined) passingCode[id] = a.code;
  }
  const seen = Object.fromEntries(Object.entries(exp.seen ?? {}).map(([k, d]) => [k, d.toISOString()]));
  return {
    done,
    passingCode,
    seen,
    notes: pages.map((n) => n.page),
    boss: { best: exp.boss?.bestPercent ?? null, run: lastRun?.state ?? null },
  };
}

/** A student's best boss win for an expedition, with the server's time, or null. */
export async function bossCompletion(userId: string, expeditionId: string) {
  const doc = await progress().findOne({ userId: oid(userId) }, { projection: { [`expeditions.${expeditionId}.boss`]: 1 } });
  const boss = doc?.expeditions?.[expeditionId]?.boss;
  if (!boss?.completedAt || boss.bestPercent === undefined) return null;
  return { percent: boss.bestPercent, completedAt: boss.completedAt };
}

async function ensureProgress(userId: string) {
  await ensureIndexes();
  const now = new Date();
  await progress().updateOne({ userId: oid(userId) }, { $setOnInsert: { userId: oid(userId), createdAt: now, updatedAt: now } }, { upsert: true });
}

/** One run of an activity. A pass also marks it done (keeping the first time) and saves the passing code. */
export async function recordAttempt(
  userId: string,
  a: { expeditionId: string; lessonId: string; topic: string; activityId: string; version: number; stage: string; activityType: string; difficulty: string },
  correct: boolean,
  code: string | undefined,
  hintsUsed: number,
) {
  await ensureProgress(userId);
  const now = new Date();
  await attempts().insertOne({
    userId: oid(userId),
    sectionId: null,
    activityId: a.activityId,
    activityVersion: a.version,
    expeditionId: a.expeditionId,
    lessonId: a.lessonId,
    topic: a.topic,
    difficulty: a.difficulty,
    stage: a.stage,
    activityType: a.activityType,
    correct,
    hintsUsed,
    // Code is kept only when it passed (progress keeps the latest passing code too).
    ...(correct && code !== undefined ? { code } : {}),
    createdAt: now,
  });
  if (!correct) return;
  const path = `expeditions.${a.expeditionId}.activities.${a.activityId}`;
  // First pass sets completedAt; later passes only refresh the code and version.
  await progress().updateOne({ userId: oid(userId), [`${path}.completedAt`]: { $exists: false } }, { $set: { [`${path}.completedAt`]: now } });
  await progress().updateOne(
    { userId: oid(userId) },
    { $set: { [`${path}.version`]: a.version, [`${path}.completed`]: true, ...(code !== undefined ? { [`${path}.code`]: code } : {}), updatedAt: now } },
  );
}

export async function markSeen(userId: string, expeditionId: string, key: string) {
  await ensureProgress(userId);
  const path = `expeditions.${expeditionId}.seen.${key}`;
  await progress().updateOne({ userId: oid(userId), [path]: { $exists: false } }, { $set: { [path]: new Date(), updatedAt: new Date() } });
}

/** All of a student's notebook pages, oldest first (for the Markdown export). */
export async function loadNotes(userId: string): Promise<NotePage[]> {
  const docs = await notes().find({ userId: oid(userId) }).sort({ "page.createdAt": 1 }).toArray();
  return docs.map((n) => n.page);
}

export async function saveNote(userId: string, page: NotePage) {
  await ensureIndexes();
  await notes().updateOne({ userId: oid(userId), pageId: page.id }, { $set: { page, updatedAt: new Date() } }, { upsert: true });
}

export async function deleteNote(userId: string, pageId: string) {
  await notes().deleteOne({ userId: oid(userId), pageId });
}

export type BossAnswer = { questionId: string; level: string; right: boolean; timedOut: boolean; ms: number };

/**
 * Save a boss fight as it goes: one bossRuns document per fight, from its
 * first question to its end, holding every answer and the fight's state (so
 * leaving the page doesn't reset it). Starting a new fight marks an unfinished
 * older one abandoned. A win also keeps the best percent on progress, with the
 * server's time.
 */
export async function saveBossRun(
  userId: string,
  expeditionId: string,
  run: { id: string; phase: string; right: number; total: number; answers: BossAnswer[]; startedAt?: string } & Record<string, unknown>,
) {
  await ensureProgress(userId);
  const now = new Date();
  const ended = run.phase === "won" || run.phase === "lost";
  const percent = run.total ? Math.round((100 * run.right) / run.total) : 0;
  const startedAt = run.startedAt ? new Date(run.startedAt) : now;
  // A finished fight is never changed again.
  const result = await bossRuns().updateOne(
    { userId: oid(userId), runId: run.id, outcome: "in-progress" },
    {
      $set: {
        questions: run.answers,
        right: run.right,
        total: run.total,
        percentCorrect: percent,
        outcome: ended ? run.phase : "in-progress",
        state: run,
        updatedAt: now,
        ...(ended ? { endedAt: now } : {}),
      },
    },
  );
  if (result.matchedCount === 0) {
    const exists = await bossRuns().countDocuments({ userId: oid(userId), runId: run.id });
    if (exists) {
      // Already finished. The one thing that can still change: the game-over
      // screen has been shown (so it doesn't replay on the next visit).
      if (run.endingShown === true)
        await bossRuns().updateOne({ userId: oid(userId), runId: run.id }, { $set: { "state.endingShown": true } });
      return;
    }
    await bossRuns().updateMany(
      { userId: oid(userId), expeditionId, outcome: "in-progress" },
      { $set: { outcome: "abandoned", endedAt: now, "state.phase": "lost" } },
    );
    await bossRuns()
      .insertOne({
        userId: oid(userId),
        runId: run.id,
        sectionId: null,
        expeditionId,
        questions: run.answers,
        right: run.right,
        total: run.total,
        percentCorrect: percent,
        outcome: ended ? run.phase : "in-progress",
        state: run,
        startedAt,
        updatedAt: now,
        ...(ended ? { endedAt: now } : {}),
      })
      .catch((err) => {
        if (err?.code !== 11000) throw err; // a duplicate means another tab saved it first
      });
  }
  if (run.phase !== "won") return;
  const boss = `expeditions.${expeditionId}.boss`;
  await progress().updateOne(
    { userId: oid(userId), $or: [{ [`${boss}.bestPercent`]: { $exists: false } }, { [`${boss}.bestPercent`]: { $lt: percent } }] },
    { $set: { [`${boss}.bestPercent`]: percent, [`${boss}.bestRunId`]: run.id, [`${boss}.completedAt`]: now } },
  );
}
