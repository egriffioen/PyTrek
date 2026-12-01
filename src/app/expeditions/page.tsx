import type { Metadata } from "next";
import { Suspense } from "react";
import { getExpedition } from "@/lib/content";
import { PARK } from "@/lib/park";
import { requireSession } from "@/lib/session";
import { ParkMap } from "@/components/park/park-map";
import { AccountLink } from "@/components/auth/account-link";

export const metadata: Metadata = { title: "Your expeditions · PyTrek" };

/** Where students land after signing in: the park, one region per expedition. */
export default function ExpeditionsPage() {
  const stops = PARK.map((region) => {
    const expedition = getExpedition(region.expeditionId);
    return { ...region, title: expedition?.title ?? null, href: expedition ? `/expeditions/${expedition.id}` : null };
  });
  return (
    <main className="flex flex-1 flex-col bg-sand">
      <header className="bg-emerald-900 px-4 py-3 text-paper sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4 text-sm">
          {/* Signed-in students' home, so the name isn't a link. */}
          <span className="font-semibold uppercase tracking-widest text-emerald-300">PyTrek</span>
          <Suspense fallback={<span />}>
            <Account />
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

async function Account() {
  const { user } = await requireSession("/expeditions");
  return <AccountLink name={user.name} />;
}
