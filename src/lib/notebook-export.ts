import type { NotebookTabs } from "./content";
import type { NotebookPage, NoteSection } from "./notebook";

/**
 * The field notebook as one Markdown file, for students to keep (decisions.md
 * §12). Used in the browser (notebook's Contents page) and on the server
 * (/api/me/notebook, linked from the account page), so it imports types only.
 */

const sectionOf = (page: NotebookPage): NoteSection =>
  page.section ?? { expeditionId: page.stamp.expeditionId, lessonId: page.stamp.lessonId };

const byDate = (a: NotebookPage, b: NotebookPage) => a.createdAt.localeCompare(b.createdAt);

function dateOf(iso: string) {
  const d = new Date(iso);
  // YYYY-MM-DD in local time (the student's, in the browser).
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-CA");
}

/** Notes are written as plain text, so keep them exactly as typed in a fenced block. */
function fence(text: string) {
  let ticks = "```";
  while (text.includes(ticks)) ticks += "`";
  return `${ticks}text\n${text.replace(/\s+$/, "")}\n${ticks}`;
}

function pageMarkdown(page: NotebookPage) {
  const where = [page.stamp.lesson && `Lesson ${page.stamp.lessonNumber}: ${page.stamp.lesson}`, page.stamp.step, dateOf(page.createdAt)]
    .filter(Boolean)
    .join(" · ");
  const parts = [`#### ${page.title.trim() || "Untitled page"}`];
  if (where) parts.push(`*${where}*`);
  if (page.question) parts.push(`> ${page.question}`);
  parts.push(page.text.trim() ? fence(page.text) : "*(No notes written.)*");
  return parts.join("\n\n");
}

/**
 * Pages grouped by expedition, then General and each lesson in course order,
 * oldest page first. `only` limits it to one tab.
 */
export function notebookMarkdown(pages: NotebookPage[], tabs: NotebookTabs, only?: NoteSection): string {
  const out: string[] = [];
  const placed = new Set<string>();
  const kept = pages.filter((p) => !only || (sectionOf(p).expeditionId === only.expeditionId && sectionOf(p).lessonId === only.lessonId));

  for (const exp of tabs) {
    const inExp = kept.filter((p) => sectionOf(p).expeditionId === exp.id);
    if (inExp.length === 0) continue;
    out.push(`## ${exp.title}`);
    const sections = [{ id: undefined as string | undefined, heading: "General notes" }, ...exp.lessons.map((l, i) => ({ id: l.id, heading: `Lesson ${i + 1}: ${l.title}` }))];
    for (const s of sections) {
      const here = inExp.filter((p) => (sectionOf(p).lessonId ?? undefined) === s.id).sort(byDate);
      if (here.length === 0) continue;
      out.push(`### ${s.heading}`);
      for (const p of here) {
        out.push(pageMarkdown(p));
        placed.add(p.id);
      }
    }
  }
  // Pages filed under an expedition or lesson that no longer exists.
  const rest = kept.filter((p) => !placed.has(p.id)).sort(byDate);
  if (rest.length > 0) {
    out.push("## Other notes");
    for (const p of rest) out.push(pageMarkdown(p));
  }

  const title = only ? "# PyTrek field notebook (one tab)" : "# PyTrek field notebook";
  const body = out.length > 0 ? out.join("\n\n") : "*Nothing written here yet.*";
  return `${title}\n\n*Exported ${dateOf(new Date().toISOString())}*\n\n${body}\n`;
}

export const notebookFileName = () => `pytrek-notebook-${dateOf(new Date().toISOString())}.md`;
