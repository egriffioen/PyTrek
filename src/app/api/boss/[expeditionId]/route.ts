import { gradeChoice } from "@/lib/boss";
import { getExpedition } from "@/lib/content";

/** POST /api/boss/<expedition> {questionId, choice} → {correct}. Keeps the answers out of the browser. */
export async function POST(request: Request, { params }: RouteContext<"/api/boss/[expeditionId]">) {
  const { expeditionId } = await params;
  const expedition = getExpedition(expeditionId);
  const body: unknown = await request.json().catch(() => null);
  const { questionId, choice } = (body ?? {}) as { questionId?: unknown; choice?: unknown };
  if (!expedition || typeof questionId !== "string" || typeof choice !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  const correct = gradeChoice(expedition, questionId, choice);
  if (correct === null) return Response.json({ error: "No such question" }, { status: 404 });
  return Response.json({ correct });
}
