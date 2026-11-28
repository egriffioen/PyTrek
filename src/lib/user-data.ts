import "server-only";
import { ObjectId, type Collection } from "mongodb";
import { getDb } from "./mongodb";

/**
 * Each student's saved work in MongoDB (docs/data-model.md):
 *   progress  one per student: finished activities (with the passing code later
 *             activities reuse), story notes read, and the boss fight
 *   attempts  every run of an activity
 *   notes     field-notebook pages
 *   bossRuns  every finished boss fight
 * Lesson content stays in content/; documents refer to it by id.
 */

type ActivityDone = { version: number; completed: true; completedAt: Date; code?: string };
type ExpeditionProgress = {
  activities?: Record<string, ActivityDone>;
  seen?: Record<string, Date>;
  boss?: { bestPercent?: number; bestRunId?: string; completedAt?: Date; run?: Record<string, unknown> };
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
    bossRuns().createIndex({ userId: 1, expeditionId: 1 }),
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
  const [doc, pages] = await Promise.all([
    progress().findOne({ userId: oid(userId) }),
    notes().find({ userId: oid(userId) }).sort({ "page.createdAt": 1 }).toArray(),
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
    boss: { best: exp.boss?.bestPercent ?? null, run: exp.boss?.run ?? null },
  };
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
    ...(code !== undefined ? { code } : {}),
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

export async function saveNote(userId: string, page: NotePage) {
  await ensureIndexes();
  await notes().updateOne({ userId: oid(userId), pageId: page.id }, { $set: { page, updatedAt: new Date() } }, { upsert: true });
}

export async function deleteNote(userId: string, pageId: string) {
  await notes().deleteOne({ userId: oid(userId), pageId });
}

/**
 * Save the fight in progress. When it ends, record it once in bossRuns, and
 * keep the best winning percent (with the server's time) on progress.
 */
export async function saveBossRun(
  userId: string,
  expeditionId: string,
  run: { id?: string; phase: string; right: number; total: number; asked: string[]; startedAt?: string } & Record<string, unknown>,
) {
  await ensureProgress(userId);
  const now = new Date();
  const boss = `expeditions.${expeditionId}.boss`;
  await progress().updateOne({ userId: oid(userId) }, { $set: { [`${boss}.run`]: run, updatedAt: now } });
  if ((run.phase !== "won" && run.phase !== "lost") || !run.id) return;
  const percent = run.total ? Math.round((100 * run.right) / run.total) : 0;
  const inserted = await bossRuns()
    .updateOne(
      { userId: oid(userId), runId: run.id },
      {
        $setOnInsert: {
          userId: oid(userId),
          runId: run.id,
          sectionId: null,
          expeditionId,
          questions: run.asked,
          outcome: run.phase,
          right: run.right,
          total: run.total,
          percentCorrect: percent,
          startedAt: run.startedAt ? new Date(run.startedAt) : null,
          endedAt: now,
        },
      },
      { upsert: true },
    )
    .then((r) => r.upsertedCount === 1);
  if (!inserted || run.phase !== "won") return;
  // A new best (or a first win) records which run and when.
  await progress().updateOne(
    { userId: oid(userId), $or: [{ [`${boss}.bestPercent`]: { $exists: false } }, { [`${boss}.bestPercent`]: { $lt: percent } }] },
    { $set: { [`${boss}.bestPercent`]: percent, [`${boss}.bestRunId`]: run.id, [`${boss}.completedAt`]: now } },
  );
}
