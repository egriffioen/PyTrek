"use client";

import { addPage, showNotebook, useNotebook, type NoteStamp } from "@/lib/notebook";

/** The senior ranger's sticky note after an activity: an optional question for the notebook. */
export function RememberNote({
  id,
  remember,
  stamp,
  mentor,
}: {
  id: string;
  remember: { title: string; question: string };
  stamp: NoteStamp;
  mentor: string | undefined;
}) {
  const written = useNotebook().some((p) => p.id === id);
  function open() {
    if (!written) addPage(stamp, { expeditionId: stamp.expeditionId, lessonId: stamp.lessonId }, { id, ...remember });
    showNotebook({ open: true, pageId: id });
  }
  return (
    <aside aria-label="Optional notebook question" className="mx-auto mt-6 max-w-md rotate-[-0.4deg] bg-[#fdf3b4] px-4 pb-3 pt-4 text-stone-900 shadow-[2px_4px_6px_rgba(40,20,5,0.4)]">
      <p className="font-ranger text-lg leading-tight text-emerald-900">You&apos;ll want to remember this</p>
      <p className="mt-1 leading-relaxed">{remember.question}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <button type="button" onClick={open} className="rounded-lg border-2 border-[#8a5a2b] bg-paper px-3 py-1 text-sm font-medium text-[#74491f] hover:bg-amber-100">
          {written ? "Open my note" : "Add to my notebook"}
        </button>
        {mentor && <span className="font-ranger text-lg text-emerald-900">{mentor}</span>}
      </div>
    </aside>
  );
}
