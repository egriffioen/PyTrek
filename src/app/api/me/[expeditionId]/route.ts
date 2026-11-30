import { z } from "zod";
import { apiUser, badRequest, readJson } from "@/lib/api-user";
import { getActivities, getExpedition } from "@/lib/content";
import { loadState, markSeen, recordAttempt, saveBossRun } from "@/lib/user-data";

/**
 * The signed-in student's saved work for one expedition.
 *   GET   everything the pages need (progress, notes, boss fight)
 *   POST  {kind: "attempt" | "seen" | "boss", ...}
 */

export async function GET(_request: Request, { params }: RouteContext<"/api/me/[expeditionId]">) {
  const user = await apiUser();
  if ("response" in user) return user.response;
  const { expeditionId } = await params;
  if (!getExpedition(expeditionId)) return badRequest("No such expedition");
  return Response.json(await loadState(user.userId, expeditionId), { headers: { "Cache-Control": "no-store" } });
}

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("attempt"), activityId: z.string().max(60), correct: z.boolean(), code: z.string().max(20_000).optional(), hintsUsed: z.int().min(0).max(20).default(0) }),
  z.object({ kind: z.literal("seen"), key: z.string().regex(/^[a-z]+:[a-z0-9/-]+$/).max(80) }),
  z.object({
    kind: z.literal("boss"),
    run: z.looseObject({
      id: z.string().min(1).max(60),
      phase: z.enum(["choose", "question", "result", "won", "lost"]),
      right: z.int().min(0).max(100),
      total: z.int().min(0).max(100),
      asked: z.array(z.string().max(60)).max(100),
      answers: z
        .array(
          z.strictObject({
            questionId: z.string().max(60),
            level: z.enum(["easy", "medium", "hard"]),
            right: z.boolean(),
            timedOut: z.boolean(),
            ms: z.int().min(0).max(3_600_000),
          }),
        )
        .max(100)
        .default([]),
      startedAt: z.string().max(40).optional(),
    }),
  }),
]);

export async function POST(request: Request, { params }: RouteContext<"/api/me/[expeditionId]">) {
  const user = await apiUser();
  if ("response" in user) return user.response;
  const { expeditionId } = await params;
  const expedition = getExpedition(expeditionId);
  const parsed = Body.safeParse(await readJson(request));
  if (!expedition || !parsed.success) return badRequest();
  const body = parsed.data;

  if (body.kind === "attempt") {
    // Copy the activity's details from the content files, never from the browser.
    const activity = getActivities(expeditionId).find((a) => a.id === body.activityId);
    const lesson = expedition.lessons.find((l) => l.id === activity?.lessonId);
    if (!activity || !lesson) return badRequest("No such activity");
    await recordAttempt(
      user.userId,
      {
        expeditionId,
        lessonId: lesson.id,
        topic: lesson.topic,
        activityId: activity.id,
        version: activity.version,
        stage: activity.stage,
        activityType: activity.type,
        difficulty: activity.difficulty,
      },
      body.correct,
      body.code,
      body.hintsUsed,
    );
  } else if (body.kind === "seen") {
    await markSeen(user.userId, expeditionId, body.key);
  } else {
    if (JSON.stringify(body.run).length > 60_000) return badRequest();
    await saveBossRun(user.userId, expeditionId, body.run);
  }
  return Response.json({ ok: true });
}
