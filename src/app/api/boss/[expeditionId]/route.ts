import { gradeChoice, rightAnswer } from "@/lib/boss";
import { getExpedition } from "@/lib/content";

/**
 * POST /api/boss/<expedition>. Keeps the answers out of the page itself.
 *   {questionId, choice} → {correct}
 *   {questionId, reveal: true} → {answer}, shown once a question has been missed
 */
export async function POST(request: Request, { params }: RouteContext<"/api/boss/[expeditionId]">) {
  const { expeditionId } = await params;
  const expedition = getExpedition(expeditionId);
  const body: unknown = await request.json().catch(() => null);
  const { questionId, choice, reveal } = (body ?? {}) as { questionId?: unknown; choice?: unknown; reveal?: unknown };
  if (!expedition || typeof questionId !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  if (reveal === true) {
    const answer = rightAnswer(expedition, questionId);
    return answer === null ? Response.json({ error: "No such question" }, { status: 404 }) : Response.json({ answer });
  }
  if (typeof choice !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  const correct = gradeChoice(expedition, questionId, choice);
  if (correct === null) return Response.json({ error: "No such question" }, { status: 404 });
  return Response.json({ correct });
}
