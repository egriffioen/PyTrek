import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getExpedition, getExpeditions } from "@/lib/content";
import { requireSession } from "@/lib/session";
import { bossCompletion } from "@/lib/user-data";
import { PytrekLogo } from "@/components/story/marks";
import { PARK } from "@/lib/park";

type Params = PageProps<"/expeditions/[expeditionId]/complete">["params"];

export const metadata: Metadata = { title: "Certificate · PyTrek" };

export function generateStaticParams() {
  return getExpeditions().map((e) => ({ expeditionId: e.id }));
}

/**
 * The completion certificate students screenshot for Canvas: their display
 * name, the expedition, their best boss score, and when they first reached it.
 * Everything comes from the server (the time is the server's, not the
 * student's computer clock).
 */
export default function CompletePage({ params }: PageProps<"/expeditions/[expeditionId]/complete">) {
  return (
    <main className="flex flex-1 flex-col items-center bg-sand px-4 py-10">
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading your certificate…</p>}>
        <Certificate params={params} />
      </Suspense>
    </main>
  );
}

async function Certificate({ params }: { params: Params }) {
  const { expeditionId } = await params;
  const expedition = getExpedition(expeditionId);
  if (!expedition) notFound();
  const { user } = await requireSession(`/expeditions/${expeditionId}/complete`);
  const done = await bossCompletion(user.id, expeditionId);
  const topic = PARK.find((r) => r.expeditionId === expeditionId)?.topic ?? expedition.title;

  if (!done)
    return (
      <div className="max-w-md text-center">
        <p className="text-lg font-semibold">No certificate yet</p>
        <p className="mt-1 text-stone-700">Win the boss fight at the summit to earn it.</p>
        <Link href={`/expeditions/${expeditionId}`} className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-2 font-medium text-white hover:bg-emerald-800">
          Back to the trail map
        </Link>
      </div>
    );

  const zone = user.timeZone || "America/Denver";
  const when = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone, timeZoneName: "short" }).format(done.completedAt);

  return (
    <div className="w-full max-w-2xl">
      <article className="relative rounded-sm border-[6px] border-double border-emerald-900 bg-paper px-6 py-10 text-center text-stone-900 shadow-lg sm:px-12">
        <div className="mx-auto flex h-28 w-28 rotate-[-6deg] items-center justify-center rounded-full border-4 border-double border-emerald-800 bg-[#f3ecdc] text-emerald-900">
          <PytrekLogo className="h-16 w-16" />
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-800">Pythonia National Park</p>
        <h1 className="mt-2 font-ranger text-4xl text-emerald-900">Certificate of completion</h1>
        <p className="mt-6 text-stone-700">This certifies that</p>
        <p className="mt-1 text-3xl font-bold">{user.name}</p>
        <p className="mt-3 text-stone-700">
          completed the <span className="font-semibold">{topic}</span> expedition, <span className="italic">{expedition.title}</span>.
        </p>
        <dl className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-4 border-t border-stone-300 pt-6 text-left">
          <div>
            <dt className="text-xs uppercase tracking-wider text-stone-500">Best boss score</dt>
            <dd className="text-2xl font-bold text-emerald-900">{done.percent}%</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-stone-500">Completed</dt>
            <dd className="font-semibold">{when}</dd>
          </div>
        </dl>
        <p className="mt-6 text-xs text-stone-500">Recorded by PyTrek&apos;s server. Take a screenshot of this page for Canvas.</p>
      </article>
      <p className="mt-6 text-center">
        <Link href="/expeditions" className="text-emerald-800 underline hover:text-emerald-950">
          Back to the Pythonia Map
        </Link>
      </p>
    </div>
  );
}
