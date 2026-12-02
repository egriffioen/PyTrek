"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { BoardExtra, Briefing, Characters, Reviews } from "@/lib/content";
import { useAccountSync } from "@/lib/account-sync";
import { useBossBest } from "@/lib/boss-best";
import { markSeen, useLocalProgress } from "@/lib/local-progress";
import { CaseBoard } from "./case-board";
import { StarMark } from "./marks";
import { RangerNote } from "./story-pieces";
import { TrailMap, type MapStop } from "./trail-map";

export type LessonSummary = {
  id: string;
  title: string;
  summary: string;
  activityIds: string[];
  milestoneId: string | null;
  clue: { title: string; text: string } | null;
  board: BoardExtra[];
};

type Screen = "note" | "reviews" | "map";
const noSubscribe = () => () => {};

/**
 * The expedition's home: on the first visit, the senior ranger's briefing and
 * the hiker reviews; after that, the sketch map and the cork-board case board.
 */
export function ExpeditionHome({
  expedition,
  lessons,
  userId,
}: {
  expedition: {
    id: string;
    title: string;
    characters: Characters | null;
    briefing: Briefing | null;
    reviews: Reviews | null;
    deduction: string | null;
    hasBoss: boolean;
  };
  lessons: LessonSummary[];
  userId: string;
}) {
  const progress = useLocalProgress();
  // Once the boss is beaten, the certificate stays one click away.
  const best = useBossBest(expedition.id);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const sync = useAccountSync(userId, expedition.id);
  const [chosen, setChosen] = useState<Screen | null>(null);
  const seenKey = `briefing:${expedition.id}`;
  const screen: Screen = chosen ?? (expedition.briefing && !progress.seen[seenKey] ? "note" : "map");

  const takeCase = () => {
    markSeen(seenKey);
    setChosen("map");
    window.scrollTo({ top: 0 });
  };
  const show = (s: Screen) => {
    setChosen(s);
    window.scrollTo({ top: 0 });
  };

  if (sync.failed) return <SyncFailed />;
  if (!hydrated || !sync.ready) return <p className="mx-auto w-full max-w-5xl px-4 py-10 text-sm text-neutral-500">Unfolding the map…</p>;

  if (screen === "note" && expedition.briefing) {
    const mentor = expedition.characters?.mentor;
    return (
      <div className="px-4 py-10">
        <RangerNote
          from={mentor ? `From the desk of ${mentor.name}, ${mentor.role}` : undefined}
          heading={expedition.briefing.title}
          html={expedition.briefing.body}
          signoff={expedition.briefing.signoff}
        >
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => (expedition.reviews ? show("reviews") : takeCase())}
              className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800"
            >
              {expedition.reviews ? "Read the hiker reviews" : "Take the case"}
            </button>
          </div>
        </RangerNote>
      </div>
    );
  }

  if (screen === "reviews" && expedition.reviews) {
    return (
      <div className="px-4 py-10">
        <ReviewSite reviews={expedition.reviews} />
        <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => show("note")} className="text-sm text-neutral-600 underline hover:text-neutral-900 dark:text-neutral-400">
            Back to Ruth&apos;s note
          </button>
          <button type="button" onClick={takeCase} className="rounded-lg bg-emerald-700 px-6 py-2.5 font-medium text-white hover:bg-emerald-800">
            Take the case
          </button>
        </div>
      </div>
    );
  }

  // ---- Map ----
  const isDone = (id: string) => Boolean(progress.done[id]);
  const firstOpen = lessons.findIndex((l) => l.activityIds.length && !l.activityIds.every(isDone));
  const stops: MapStop[] = lessons.map((l, i) => ({
    id: l.id,
    number: i + 1,
    title: l.title,
    href: l.activityIds.length ? `/expeditions/${expedition.id}/${l.id}` : null,
    state: !l.activityIds.length ? "soon" : l.activityIds.every(isDone) ? "done" : i === firstOpen ? "next" : "open",
  }));
  const clues = lessons.filter((l) => l.clue);
  // In the order the student found them.
  const foundAt = (l: LessonSummary) => (l.milestoneId ? (progress.done[l.milestoneId]?.at ?? "") : "");
  const found = clues.filter((l) => foundAt(l)).sort((a, b) => foundAt(a).localeCompare(foundAt(b)));
  // The agent isn't named until the first clue, so the map doesn't name it before then.
  const agentName = expedition.characters?.agent.name ?? "the culprit";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      {expedition.briefing && (
        <p className="mb-2 text-right">
          <button type="button" onClick={() => show("note")} className="text-sm text-emerald-800 underline hover:text-emerald-950 dark:text-emerald-300">
            Read the briefing again
          </button>
        </p>
      )}
      {best !== null && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-emerald-700/40 bg-paper px-4 py-3 dark:bg-stone-900">
          <p className="text-stone-800 dark:text-neutral-200">
            <span className="font-semibold text-emerald-900 dark:text-emerald-200">Case closed.</span> You shut down {agentName}. Your best score: {best}%.
          </p>
          <Link href={`/expeditions/${expedition.id}/complete`} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
            Your certificate
          </Link>
        </div>
      )}
      <TrailMap
        stops={stops}
        summitLabel={[found.length ? `Confront ${agentName}` : "The last stop", expedition.hasBoss ? "" : "(coming soon)"].join(" ").trim()}
        summitHref={expedition.hasBoss ? `/expeditions/${expedition.id}/summit` : null}
      />

      <CaseBoard
        clues={found.map((l) => ({ id: l.id, lessonTitle: l.title, title: l.clue!.title, html: l.clue!.text, extras: l.board }))}
        total={clues.length}
        deduction={expedition.deduction}
      />
    </div>
  );
}

export function SyncFailed() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10">
      <p className="font-semibold">Couldn&apos;t load your saved work.</p>
      <p className="mt-1 text-neutral-600 dark:text-neutral-400">Check your connection, then reload the page.</p>
    </div>
  );
}

/** The fake hiker-review site shown after the briefing. */
function ReviewSite({ reviews }: { reviews: Reviews }) {
  const avg = reviews.reviews.reduce((n, r) => n + r.rating, 0) / reviews.reviews.length;
  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-stone-300 bg-white shadow-md dark:border-neutral-700 dark:bg-neutral-900">
      <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-100 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-800">
        <span className="flex gap-1" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-neutral-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-neutral-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-neutral-600" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded bg-white px-2 py-0.5 font-mono text-xs text-stone-600 dark:bg-neutral-900 dark:text-neutral-300">
          https://{reviews.site.toLowerCase()}.test/parks/pythonia
        </span>
      </div>
      <div className="bg-sky-800 px-5 py-4 text-white">
        <p className="text-2xl font-bold tracking-tight">{reviews.site}</p>
        <p className="text-sm text-sky-100">{reviews.tagline}</p>
      </div>
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold">Pythonia National Park</h2>
        <div className="mt-1 flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
          <Stars rating={Math.round(avg)} />
          <span>
            {avg.toFixed(1)} average from {reviews.reviews.length} recent reviews
          </span>
        </div>
        <ul className="mt-4 divide-y divide-stone-200 dark:divide-neutral-800">
          {reviews.reviews.map((r, i) => (
            <li key={i} className="py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{r.author}</span>
                <Stars rating={r.rating} />
                <span className="text-xs text-neutral-500">
                  {r.trail} · {r.date}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-neutral-800 dark:text-neutral-200" dangerouslySetInnerHTML={{ __html: r.text }} />
              {r.reply && (
                <div className="mt-3 ml-4 border-l-2 border-sky-700 pl-3 text-sm">
                  <p className="font-semibold text-sky-800 dark:text-sky-300">{r.reply.from}</p>
                  <p className="text-neutral-700 dark:text-neutral-300" dangerouslySetInnerHTML={{ __html: r.reply.text }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex text-amber-500" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarMark key={n} filled={n <= rating} />
      ))}
    </span>
  );
}
