import { apiUser } from "@/lib/api-user";
import { getNotebookTabs } from "@/lib/content";
import type { NotebookPage } from "@/lib/notebook";
import { notebookFileName, notebookMarkdown } from "@/lib/notebook-export";
import { loadNotes } from "@/lib/user-data";

/** GET: the signed-in student's whole field notebook as a Markdown download. */
export async function GET() {
  const user = await apiUser();
  if ("response" in user) return user.response;
  const pages = (await loadNotes(user.userId)) as unknown as NotebookPage[];
  return new Response(notebookMarkdown(pages, getNotebookTabs()), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${notebookFileName()}"`,
      "Cache-Control": "no-store",
    },
  });
}
