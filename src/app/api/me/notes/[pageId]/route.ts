import { z } from "zod";
import { apiUser, badRequest, readJson } from "@/lib/api-user";
import { deleteNote, saveNote } from "@/lib/user-data";

/** One field-notebook page: PUT saves it, DELETE removes it. */

const Page = z.object({
  id: z.string().max(120),
  title: z.string().max(300),
  text: z.string().max(30_000),
  question: z.string().max(500).optional(),
  stamp: z.record(z.string(), z.union([z.string().max(300), z.number()])),
  section: z.record(z.string(), z.string().max(100)).optional(),
  createdAt: z.string().max(40),
});

export async function PUT(request: Request, { params }: RouteContext<"/api/me/notes/[pageId]">) {
  const user = await apiUser();
  if ("response" in user) return user.response;
  const { pageId } = await params;
  const parsed = Page.safeParse(await readJson(request));
  if (!parsed.success || parsed.data.id !== pageId) return badRequest();
  await saveNote(user.userId, parsed.data);
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: RouteContext<"/api/me/notes/[pageId]">) {
  const user = await apiUser();
  if ("response" in user) return user.response;
  const { pageId } = await params;
  await deleteNote(user.userId, pageId);
  return Response.json({ ok: true });
}
