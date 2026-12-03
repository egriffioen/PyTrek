import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireSession } from "@/lib/session";
import { getExpeditions } from "@/lib/content";
import { bossCompletion } from "@/lib/user-data";
import { PARK } from "@/lib/park";
import { BackLink } from "@/components/story/back-link";

export const metadata: Metadata = { title: "Your account · PyTrek" };

async function AccountDetails() {
  const { user } = await requireSession(); // redirects to /sign-in if signed out
  const rows: [string, string][] = [
    ["Display username", user.name],
    ["Email", user.email],
    ["Time zone", user.timeZone || "Not set"],
    ["Role", user.role || "student"],
  ];
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Hi, {user.name}!</h1>
      <p className="mt-1 text-neutral-600 dark:text-neutral-400">You&apos;re signed in to PyTrek.</p>
      <dl className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
            <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Certificates userId={user.id} timeZone={user.timeZone || "America/Denver"} />
      <NotebookExport />
      <Feedback />
      <Link href="/expeditions" className="mt-6 block rounded-xl bg-emerald-700 px-5 py-4 text-center text-lg font-semibold text-white hover:bg-emerald-800">
        Back to the Pythonia Map
      </Link>
      <div className="mt-6">
        <SignOutButton />
      </div>
    </>
  );
}

/** Every expedition this student has finished (won its boss fight), with a link to each certificate. */
async function Certificates({ userId, timeZone }: { userId: string; timeZone: string }) {
  const done = (
    await Promise.all(getExpeditions().map(async (e) => ({ expedition: e, completion: await bossCompletion(userId, e.id) })))
  ).filter((x) => x.completion !== null);
  const date = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone });
  return (
    <section className="mt-8" aria-labelledby="certificates-title">
      <h2 id="certificates-title" className="text-lg font-semibold">
        Your certificates
      </h2>
      {done.length === 0 ? (
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Win the boss fight at the end of an expedition to earn its certificate. They&apos;ll all be listed here.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {done.map(({ expedition, completion }) => (
            <li key={expedition.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{PARK.find((r) => r.expeditionId === expedition.id)?.topic ?? expedition.title}</p>
                <p className="text-neutral-600 dark:text-neutral-400">
                  {expedition.title} · best score {completion!.percent}% · {date.format(completion!.completedAt)}
                </p>
              </div>
              <Link href={`/expeditions/${expedition.id}/complete`} className="rounded-lg border border-emerald-700 px-3 py-1.5 font-medium text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950">
                View certificate
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Download every field-notebook page as one Markdown file (built by /api/me/notebook). */
function NotebookExport() {
  return (
    <section className="mt-8" aria-labelledby="notebook-title">
      <h2 id="notebook-title" className="text-lg font-semibold">
        Your field notebook
      </h2>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm dark:border-neutral-800 dark:bg-neutral-900">
        <p className="text-neutral-600 dark:text-neutral-400">Keep your notes: every page, grouped by expedition and lesson.</p>
        <a
          href="/api/me/notebook"
          download
          className="rounded-lg border border-emerald-700 px-3 py-1.5 font-medium text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
        >
          Download (.md)
        </a>
      </div>
    </section>
  );
}

/** Google Forms for pilot feedback (they open in a new tab). */
const FEEDBACK_LINKS = [
  {
    title: "Report a bug or suggest a feature",
    description: "Something broken, confusing, or missing? Tell us.",
    href: "https://docs.google.com/forms/d/e/1FAIpQLSe2amJ7VhJHGoaOCWmQV_HoBgh4yc_nmrjlBef1Ctlo-HI0Pw/viewform",
  },
  {
    title: "CS 111 students: quick survey",
    description: "How did PyTrek compare to your CS 111 class material?",
    href: "https://docs.google.com/forms/d/e/1FAIpQLSduecXcYVxgAnImlLStXkYp0oL__gbKagliZdP-35yicu10Hw/viewform",
  },
];

function Feedback() {
  return (
    <section className="mt-8" aria-labelledby="feedback-title">
      <h2 id="feedback-title" className="text-lg font-semibold">
        Feedback
      </h2>
      <ul className="mt-2 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
        {FEEDBACK_LINKS.map((f) => (
          <li key={f.href} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{f.title}</p>
              <p className="text-neutral-600 dark:text-neutral-400">{f.description}</p>
            </div>
            <a
              href={f.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-emerald-700 px-3 py-1.5 font-medium text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
            >
              Open form<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-12">
      <BackLink href="/expeditions" tone="light">Pythonia Map</BackLink>
      <div className="mt-6">
        <Suspense fallback={<p className="text-sm text-neutral-500">Loading your account…</p>}>
          <AccountDetails />
        </Suspense>
      </div>
    </main>
  );
}
