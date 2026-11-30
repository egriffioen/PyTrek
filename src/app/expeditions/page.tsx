import type { Metadata } from "next";
import { PytrekLogo } from "@/components/story/marks";
import Link from "next/link";
import { Suspense } from "react";
import { getExpedition } from "@/lib/content";
import { PARK } from "@/lib/park";
import { requireSession } from "@/lib/session";
import { ParkMap } from "@/components/park/park-map";

export const metadata: Metadata = { title: "Your expeditions · PyTrek" };

/** Where students land after signing in: the park, one region per expedition. */
export default function ExpeditionsPage() {
  const stops = PARK.map((region) => {
    const expedition = getExpedition(region.expeditionId);
    return { ...region, title: expedition?.title ?? null, href: expedition ? `/expeditions/${expedition.id}` : null };
  });
  return (
    <main className="flex flex-1 flex-col bg-sand">
      <header className="bg-emerald-900 px-4 py-3 text-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 text-sm">
          <Link href="/" className="flex items-center gap-2 font-semibold uppercase tracking-widest text-emerald-300">
            <PytrekLogo className="h-6 w-6" />
            PyTrek
          </Link>
          <Suspense fallback={<span />}>
            <AccountLink />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <h1 className="font-ranger text-3xl text-emerald-900">Your expeditions</h1>
        <p className="mt-1 text-stone-700">Each part of the park is a different part of Python. Pick an open trail to start.</p>
        <div className="mt-5">
          <ParkMap stops={stops} />
        </div>
      </div>
    </main>
  );
}

async function AccountLink() {
  const { user } = await requireSession("/expeditions");
  return (
    <span className="flex items-center gap-3">
      <span className="hidden text-emerald-100 sm:inline">{user.name}</span>
      <Link href="/account" className="rounded border border-emerald-300/60 px-3 py-1 font-medium hover:bg-emerald-800">
        Account
      </Link>
    </span>
  );
}
