import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getExpedition, getExpeditions } from "@/lib/content";
import { publicBoss } from "@/lib/boss";
import { requireSession } from "@/lib/session";
import { BossFight } from "@/components/boss/boss-fight";

type Params = PageProps<"/expeditions/[expeditionId]/summit">["params"];

export const metadata: Metadata = { title: "The summit · PyTrek" };

export function generateStaticParams() {
  return getExpeditions().map((e) => ({ expeditionId: e.id }));
}

/** The boss fight at the end of an expedition. */
export default function SummitPage({ params }: PageProps<"/expeditions/[expeditionId]/summit">) {
  return (
    <Suspense fallback={<main className="flex-1 bg-sand dark:bg-stone-950" aria-busy="true" />}>
      <Summit params={params} />
    </Suspense>
  );
}

async function Summit({ params }: { params: Params }) {
  const { expeditionId } = await params;
  const expedition = getExpedition(expeditionId);
  const boss = expedition && publicBoss(expedition);
  if (!expedition || !boss) notFound();
  const { user } = await requireSession(`/expeditions/${expeditionId}/summit`);
  return (
    <BossFight
      boss={boss}
      expedition={{
        id: expedition.id,
        title: expedition.title,
        harness: expedition.harness,
        sites: expedition.sites,
        workspace: expedition.workspace,
        mentorName: expedition.characters?.mentor.name ?? "The ranger station",
        agentName: expedition.characters?.agent.name ?? "The culprit",
      }}
      userId={user.id}
      userName={user.name}
      clueMilestones={expedition.lessons.filter((l) => l.clue).flatMap((l) => l.activities.filter((a) => a.stage === "milestone").map((a) => a.id))}
    />
  );
}
