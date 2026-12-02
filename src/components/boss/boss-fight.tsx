"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CodeEditor } from "@/components/lesson/code-editor";
import { ClueCard, RangerNote } from "@/components/story/story-pieces";
import type { Difficulty } from "@/lib/content";
import type { PublicBoss, PublicQuestion } from "@/lib/boss";
import { saveBossWin, useBossBest } from "@/lib/boss-best";
import { readRun, useBossRun, writeRun, type BossRun } from "@/lib/boss-run";
import { useAccountSync } from "@/lib/account-sync";
import { AccountLink } from "@/components/auth/account-link";
import { markSeen, useLocalProgress } from "@/lib/local-progress";
import { BackLink } from "@/components/story/back-link";
import { Crt, Greeting } from "@/components/boss/crt";
import { SyncFailed } from "@/components/story/expedition-home";
import { PythonRunner, type RunImage } from "@/lib/python-runner";

/**
 * The boss fight: SCOUT-7's terminal. Each turn the student picks a difficulty
 * and answers a timed question; right answers take SCOUT-7's systems offline,
 * wrong ones (or running out of time) cost health.
 */

const YOUR_HEALTH = 5;
const SYSTEM_HEALTH = 3;

const LEVELS: { id: Difficulty; name: string; damage: number; seconds: number; what: string; style: string }[] = [
  { id: "easy", name: "Easy", damage: 1, seconds: 20, what: "A quick idea", style: "border-lime-400 text-lime-300 hover:bg-lime-400/15" },
  { id: "medium", name: "Medium", damage: 2, seconds: 60, what: "Read some code", style: "border-amber-300 text-amber-200 hover:bg-amber-300/15" },
  { id: "hard", name: "Hard", damage: 3, seconds: 150, what: "Write some code", style: "border-rose-400 text-rose-300 hover:bg-rose-400/15" },
];
const levelOf = (id: Difficulty) => LEVELS.find((l) => l.id === id)!;

const noSubscribe = () => () => {};

/**
 * Turns the question's test lines into the check the Python runner expects.
 * When one fails, it says what the student's code gave back, not just the test.
 */
function checkFor(tests: string[]) {
  return `def check(ns, out):
    import ast
    for t in ${JSON.stringify(tests)}:
        tree = ast.parse(t, mode="eval").body
        left = right = None
        if isinstance(tree, ast.Compare) and len(tree.ops) == 1 and isinstance(tree.ops[0], (ast.Eq, ast.Is)):
            left, right = ast.unparse(tree.left), ast.unparse(tree.comparators[0])
        shown = left if isinstance(tree, ast.Compare) and isinstance(tree.left, ast.Call) and isinstance(tree.left.func, ast.Name) else None
        try:
            if eval(t, ns):
                continue
            if shown:
                return False, f"{shown} should give {right}, but yours gives {eval(left, ns)!r}."
        except Exception as e:
            if shown:
                return False, f"{shown} should give {right}, but yours raised {type(e).__name__}: {e}"
        return False, "It ran, but something the question asks for isn't there yet."
    return True, "ok"
`;
}

const secondsLeft = (deadline: number) => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

const fresh = (boss: PublicBoss): BossRun => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  startedAt: new Date().toISOString(),
  phase: "choose",
  systems: boss.systems.map(() => SYSTEM_HEALTH),
  target: 0,
  you: YOUR_HEALTH,
  asked: [],
  right: 0,
  total: 0,
  level: "easy",
  questionId: null,
  deadline: 0,
  code: null,
  result: null,
  stuck: null,
  answers: [],
});

const findQuestion = (boss: PublicBoss, id: string | null): PublicQuestion | null =>
  boss.systems.flatMap((s) => [...s.easy, ...s.medium, ...s.hard]).find((q) => q.id === id) ?? null;

/** Whether a saved fight still matches the questions (they may have been edited since). */
const fits = (run: BossRun, boss: PublicBoss) =>
  run.systems.length === boss.systems.length && (run.phase !== "question" || findQuestion(boss, run.questionId) !== null);

export function BossFight({
  boss,
  expedition,
  userId,
  userName,
  clueMilestones,
}: {
  boss: PublicBoss;
  expedition: { id: string; title: string; harness: string; sites: Record<string, Record<string, string>>; workspace: Record<string, string>; mentorName: string; agentName: string };
  userId: string;
  userName: string;
  /** Milestones that each reveal a clue, to warn students who come early. */
  clueMilestones: string[];
}) {
  const sync = useAccountSync(userId, expedition.id);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false) && sync.ready;
  const progress = useLocalProgress();
  const best = useBossBest(expedition.id);

  // The fight itself is saved as it goes (src/lib/boss-run.ts); only this is per visit.
  const saved = useBossRun(expedition.id);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Each visit starts at SCOUT-7's monitor; "Shut it down" zooms into the full terminal.
  const [entered, setEntered] = useState(false);
  const [zooming, setZooming] = useState(false);

  const run = saved && fits(saved, boss) ? saved : null;
  const { systems, target, you, level, result, stuck } = run ?? fresh(boss);
  const phase = !run ? "intro" : loading ? "loading" : run.phase;
  const question = run ? findQuestion(boss, run.questionId) : null;
  const score = { right: run?.right ?? 0, total: run?.total ?? 0 };
  const asked = new Set(run?.asked ?? []);
  /** Always change the newest saved fight, in case another tab moved it on. */
  const change = (edit: (r: BossRun) => BossRun) => writeRun(expedition.id, edit(readRun(expedition.id) ?? fresh(boss)));

  const runnerRef = useRef<PythonRunner | null>(null);
  const getRunner = useCallback(() => (runnerRef.current ??= new PythonRunner()), []);
  useEffect(() => () => runnerRef.current?.stop(), []);
  const inFight = run !== null && run.phase !== "won" && run.phase !== "lost";
  useEffect(() => {
    if (inFight)
      getRunner()
        .warmUp()
        .catch(() => {});
  }, [inFight, getRunner]);

  const system = boss.systems[target];
  const found = clueMilestones.filter((id) => progress.done[id]).length;
  const early = found < clueMilestones.length;
  // SCOUT-7's taunt, the first time a student ever opens the summit.
  const greetingKey = `greeting:${expedition.id}`;
  const greetingLines = boss.greeting.filter((g) => !g.clues || !early).map((g) => g.line);
  const firstVisit = greetingLines.length > 0 && !progress.seen[greetingKey];
  // Back in the middle of a question (its clock is running): skip the monitor.
  const atComputer = !entered && phase !== "question" && phase !== "loading" && phase !== "won";

  /** The win or game-over sequence has played; it plays once per fight. */
  const markEndingShown = () => change((r) => (r.phase === "won" || r.phase === "lost" ? { ...r, endingShown: true } : r));

  function enter() {
    if (firstVisit) markSeen(greetingKey);
    setZooming(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => setEntered(true), still ? 0 : 380);
  }

  function start() {
    setProblem(null);
    writeRun(expedition.id, fresh(boss));
  }

  const unasked = (systemIndex: number, id: Difficulty) => boss.systems[systemIndex][id].filter((q) => !asked.has(q.id));

  async function pick(id: Difficulty) {
    if (phase !== "choose") return;
    // Each question is asked once per fight, in a random order so restarts differ.
    const pool = unasked(target, id);
    if (pool.length === 0) return;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setProblem(null);
    if (id === "hard") {
      // Don't start the clock until Python is ready.
      setLoading(true);
      try {
        await getRunner().warmUp();
      } catch {
        setProblem("Python couldn't load. Check your connection, or pick another level.");
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    const deadline = Date.now() + levelOf(id).seconds * 1000;
    change((r) => (r.phase === "choose" && !r.asked.includes(next.id) ? { ...r, phase: "question", level: id, questionId: next.id, asked: [...r.asked, next.id], deadline, code: null } : r));
  }

  function answer(questionId: string, right: boolean, timedOut = false, chosen?: string, gaveUp = false) {
    change((r) => {
      if (r.phase !== "question" || r.questionId !== questionId) return r; // Already answered (in another tab).
      const damage = right ? Math.min(levelOf(r.level).damage, r.systems[r.target]) : 0;
      const after = r.systems.map((h, i) => (i === r.target ? h - damage : h));
      const health = right ? r.you : r.you - 1;
      const next: BossRun = {
        ...r,
        systems: after,
        you: health,
        right: r.right + (right ? 1 : 0),
        total: r.total + 1,
        result: { right, timedOut, damage, shutDown: right && after[r.target] === 0, chosen, gaveUp },
        answers: [
          ...(r.answers ?? []),
          {
            questionId,
            level: r.level,
            right,
            timedOut,
            // How long they took (the clock started when the question appeared).
            ms: Math.max(0, Math.min(levelOf(r.level).seconds * 1000, Date.now() - (r.deadline - levelOf(r.level).seconds * 1000))),
          },
        ],
      };
      if (after.every((h) => h === 0)) {
        saveBossWin(expedition.id, Math.round((100 * next.right) / next.total));
        return { ...next, phase: "won" };
      }
      // If a system can't be finished with the questions left, the fight can't be won.
      const damageLeft = (i: number) => LEVELS.reduce((sum, l) => sum + l.damage * boss.systems[i][l.id].filter((q) => !r.asked.includes(q.id)).length, 0);
      const unwinnable = after.findIndex((h, i) => h > damageLeft(i));
      if (health === 0) return { ...next, phase: "lost" };
      if (unwinnable >= 0) return { ...next, phase: "lost", stuck: boss.systems[unwinnable].name.toLowerCase() };
      return { ...next, phase: "result" };
    });
  }

  function keepGoing() {
    change((r) => ({
      ...r,
      phase: "choose",
      result: null,
      target: r.systems[r.target] === 0 ? r.systems.findIndex((h) => h > 0) : r.target,
    }));
  }

  const says =
    phase === "won"
      ? boss.defeat
      : phase === "lost"
        ? boss.victory
        : result
          ? result.shutDown
            ? system.offline
            : result.right
              ? boss.hurt
              : result.gaveUp
                ? boss.giveUp
                : result.timedOut
                  ? boss.timeout
                  : boss.wrong
          : system.taunt;

  if (sync.failed) return <main className="flex-1 bg-sand"><SyncFailed /></main>;
  if (!hydrated) return <main className="flex-1 bg-sand dark:bg-stone-950" aria-busy="true" />;

  // The address gives away who runs it.
  const address = !(phase === "intro" && early) && <span className="text-neutral-400">{boss.address}</span>;

  if (phase === "won")
    return (
      <Won
        boss={boss}
        expedition={expedition}
        userName={userName}
        score={score}
        best={best}
        replay={!run?.endingShown}
        onShown={markEndingShown}
        onFightAgain={start}
      />
    );

  if (atComputer)
    return (
      <main className="flex flex-1 flex-col overflow-hidden bg-sand dark:bg-stone-950">
        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-8">
          <nav className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <BackLink href={`/expeditions/${expedition.id}`} tone="light">
              Back to the trail map
            </BackLink>
            <AccountLink name={userName} tone="light" />
          </nav>
          <Crt zooming={zooming}>
            <p className="text-sm">{address}</p>
            <Greeting agent={expedition.agentName} lines={firstVisit ? greetingLines : [boss.again]} action="Shut it down" onDone={enter} />
          </Crt>
        </div>
      </main>
    );

  return (
    <main className="terminal-enter flex flex-1 flex-col bg-neutral-950 font-agent text-lime-300">
      {/* A red glow at the screen's edges when you lose health (once per miss). */}
      {phase === "result" && result && !result.right && <div key={score.total} aria-hidden className="hit-flash pointer-events-none fixed inset-0 z-40" />}
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        <nav className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href={`/expeditions/${expedition.id}`} className="underline hover:text-lime-100">
            Back to the trail map{phase === "question" ? " (the clock keeps running)" : ""}
          </Link>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {address}
            <AccountLink name={userName} tone="terminal" />
          </span>
        </nav>

        {phase === "intro" ? (
          <Intro boss={boss} early={early} found={found} total={clueMilestones.length} mentor={expedition.mentorName} best={best} onStart={start} />
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-xl font-bold text-lime-200">{expedition.agentName} control</h1>
              <span className="flex items-center gap-4">
                <Health label="Your health" now={you} max={YOUR_HEALTH} danger={you === 1 && phase !== "lost"} />
                {/* Not while a question's clock runs, so it can't be used to dodge one. */}
                {(phase === "choose" || phase === "result") && <RestartFight agent={expedition.agentName} onRestart={start} />}
              </span>
            </div>

            {/* While answering, only the system under attack shows, so the question fits on screen. */}
            <ul className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2" aria-label="Systems">
              {boss.systems.map((s, i) => {
                const h = systems[i];
                if ((phase === "question" || phase === "loading") && i !== target) return null;
                const isTarget = i === target;
                return (
                  <li key={s.lesson}>
                    <button
                      type="button"
                      disabled={phase !== "choose" || h === 0}
                      aria-pressed={isTarget}
                      onClick={() => change((r) => ({ ...r, target: i }))}
                      className={`flex w-full items-center gap-3 rounded border px-2 py-1.5 text-left ${
                        isTarget ? "border-lime-300 bg-lime-300/10" : "border-transparent enabled:hover:border-lime-300/50"
                      }`}
                    >
                      <Blocks now={h} max={SYSTEM_HEALTH} />
                      <span className={h ? "" : "text-neutral-400 line-through"}>{s.name.toLowerCase()}</span>
                      <span className="ml-auto text-xs text-neutral-400">{h === 0 ? "offline" : h === SYSTEM_HEALTH ? "online" : "damaged"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {you === 1 && (phase === "choose" || phase === "question" || phase === "loading" || phase === "result") && (
              <p className="mt-4 rounded border border-rose-400 bg-rose-400/10 px-3 py-2 font-sans text-rose-200">
                <strong>Warning: 1 health left.</strong> One more wrong answer, or running out of time, and {expedition.agentName} locks you out. The fight then starts over from the beginning.
              </p>
            )}

            {phase !== "lost" && (
              <p role="status" className={`mt-5 border-y border-lime-300/25 py-3 ${result && !result.right ? "text-rose-300" : ""}`}>
                {expedition.agentName}&gt; {says}
              </p>
            )}

            <div className="mt-5">
              {phase === "choose" && <Choose system={system.name} problem={problem} left={{ easy: unasked(target, "easy").length, medium: unasked(target, "medium").length, hard: unasked(target, "hard").length }} onPick={pick} />}
              {phase === "loading" && <p>Starting Python. The clock hasn&apos;t started yet.</p>}
              {phase === "question" && question && (
                <Question
                  key={`${question.id}-${score.total}`}
                  question={question}
                  level={level}
                  deadline={run!.deadline}
                  savedCode={run!.code}
                  onCode={(code) => change((r) => (r.questionId === question.id ? { ...r, code } : r))}
                  expedition={expedition}
                  getRunner={getRunner}
                  onAnswer={(right, timedOut, chosen, gaveUp) => answer(question.id, right, timedOut, chosen, gaveUp)}
                />
              )}
              {phase === "result" && result && (
                <div>
                  <p className={`font-sans text-xl font-bold ${result.right ? "text-lime-200" : "text-rose-300"}`}>
                    {result.right
                      ? `Right. ${result.damage} damage to the ${system.name.toLowerCase()}${result.shutDown ? ": it's offline" : ""}.`
                      : `${result.gaveUp ? "You gave up" : result.timedOut ? "Out of time" : "Not that one"}. You lose 1 health.`}
                  </p>
                  {!result.right && question && <RightAnswer key={question.id} question={question} chosen={result.chosen} expeditionId={expedition.id} />}
                  <Go onClick={keepGoing} focus={!result.timedOut}>Keep going</Go>
                </div>
              )}
              {phase === "lost" && (
                <Lost
                  agentName={expedition.agentName}
                  lines={boss.gameOver}
                  replay={!run?.endingShown}
                  onShown={markEndingShown}
                  stuck={stuck}
                  timedOut={result?.timedOut ?? false}
                  gaveUp={result?.gaveUp ?? false}
                  offline={systems.filter((h) => h === 0).length}
                  systemCount={systems.length}
                  score={score}
                  onRestart={start}
                >
                  {question && <RightAnswer key={question.id} question={question} chosen={result?.chosen} expeditionId={expedition.id} />}
                </Lost>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Intro({
  boss,
  early,
  found,
  total,
  mentor,
  best,
  onStart,
}: {
  boss: PublicBoss;
  early: boolean;
  found: number;
  total: number;
  mentor: string;
  best: number | null;
  onStart: () => void;
}) {
  return (
    <div className="mt-8 font-sans text-neutral-200">
      <h1 className="font-agent text-3xl font-bold text-lime-200">The summit</h1>
      {early && (
        <div className="mt-5 max-w-2xl">
          <ClueCard
            label={`A word from ${mentor}`}
            title="You haven't found all the clues"
            html={`<p>You've found ${found} of ${total}. The fight asks about every lesson, and it will give away how the case ends. You can go in anyway, or come back when you've finished.</p>`}
          />
        </div>
      )}
      <p className="mt-5 max-w-2xl leading-relaxed">
        {early ? "Eight systems keep the culprit running." : boss.opening} Take all {boss.systems.length} offline to shut it down.
      </p>
      <ul className="mt-4 max-w-2xl list-disc space-y-1.5 pl-5 leading-relaxed">
        <li>Each system has {SYSTEM_HEALTH} health. You have {YOUR_HEALTH}.</li>
        <li>
          Every turn, choose a level: {LEVELS.map((l) => `${l.name.toLowerCase()} does ${l.damage} damage`).join(", ")}.
        </li>
        <li>A wrong answer, or running out of time, costs you 1 health. If your health runs out, you&apos;re locked out and the fight starts over.</li>
        <li>Each question is asked only once per fight, so you can&apos;t stay on easy the whole way.</li>
        <li>Close your notebook first. You can try as many times as you like.</li>
      </ul>
      {best !== null && <p className="mt-4">Your best win so far: {best}%.</p>}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Go onClick={onStart}>{early ? "Go in anyway" : "Start the fight"}</Go>
      </div>
    </div>
  );
}

function Choose({ system, problem, left, onPick }: { system: string; problem: string | null; /** Questions not asked yet. */ left: Record<Difficulty, number>; onPick: (id: Difficulty) => void }) {
  // Keys 1, 2, and 3 work too.
  const latest = useRef(onPick);
  useEffect(() => {
    latest.current = onPick;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const level = LEVELS[Number(e.key) - 1];
      if (level) latest.current(level.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div>
      <h2 className="font-sans text-lg font-bold text-neutral-100">Choose how hard to hit the {system.toLowerCase()}</h2>
      {problem && <p role="alert" className="mt-2 font-sans text-rose-300">{problem}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {LEVELS.map((l, i) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onPick(l.id)}
            disabled={left[l.id] === 0}
            className={`disabled:border-neutral-700 disabled:bg-transparent disabled:text-neutral-400 rounded-lg border-2 p-4 text-left font-sans focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white ${l.style}`}
          >
            <span className="flex items-center justify-between">
              <span className="text-2xl font-bold">{l.name}</span>
              <kbd className="rounded border border-current px-1.5 text-xs">{i + 1}</kbd>
            </span>
            <span className="mt-1 block text-lg font-semibold">{l.damage} damage</span>
            <span className="mt-1 block text-sm text-neutral-300">
              {left[l.id] === 0 ? "No questions left" : `${l.what}, ${l.seconds} seconds`}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 font-sans text-sm text-neutral-400">You can also click a different system above to go after it instead.</p>
    </div>
  );
}

function Question({
  question,
  level,
  deadline,
  savedCode,
  onCode,
  expedition,
  getRunner,
  onAnswer,
}: {
  question: PublicQuestion;
  level: Difficulty;
  /** Set when the question was first shown; leaving and coming back doesn't move it. */
  deadline: number;
  savedCode: string | null;
  onCode: (code: string) => void;
  expedition: { id: string; harness: string; sites: Record<string, Record<string, string>>; workspace: Record<string, string> };
  getRunner: () => PythonRunner;
  onAnswer: (right: boolean, timedOut?: boolean, chosen?: string, gaveUp?: boolean) => void;
}) {
  const total = levelOf(level).seconds;
  const [left, setLeft] = useState(() => secondsLeft(deadline));
  const [code, setCode] = useState(savedCode ?? question.code ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [output, setOutput] = useState<{ text: string; isError: boolean; images: RunImage[] } | null>(null);
  const finished = useRef(false);
  const busyRef = useRef(false);
  const expired = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  function finish(right: boolean, timedOut = false, chosen?: string, gaveUp = false) {
    if (finished.current) return;
    finished.current = true;
    onAnswer(right, timedOut, chosen, gaveUp);
  }
  // Giving up asks once first ("You lose 1 health").
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    heading.current?.focus();
    const timer = setInterval(() => {
      const s = secondsLeft(deadline);
      setLeft(s);
      if (s > 0) return;
      expired.current = true;
      // An answer sent before time ran out still counts.
      if (!busyRef.current) finishRef.current(false, true);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  function working(on: boolean) {
    busyRef.current = on;
    setBusy(on);
  }

  async function choose(choice: string) {
    if (busyRef.current) return;
    working(true);
    setNote(null);
    try {
      const res = await fetch(`/api/boss/${expedition.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, choice }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { correct } = (await res.json()) as { correct: boolean };
      finish(correct, false, choice);
    } catch {
      setNote("Couldn't check that answer. Check your connection and click it again.");
      working(false);
      if (expired.current) finish(false, true);
    }
  }

  async function run() {
    if (busyRef.current || !question.tests) return;
    working(true);
    setNote(null);
    setOutput(null);
    const outcome = await getRunner().run({
      code,
      check: checkFor(question.tests),
      harness: expedition.harness,
      sites: expedition.sites,
      workspace: expedition.workspace,
      preload: [],
    });
    working(false);
    if (outcome.kind === "done" && outcome.result.passed) return finish(true);
    if (expired.current) return finish(false, true);
    if (outcome.kind === "load-error") setNote("Python couldn't load. Check your connection and try again.");
    else if (outcome.kind === "timeout") setNote(`Stopped after ${outcome.seconds} seconds. Is there a loop that never ends?`);
    else {
      const { output: printed, error, message, images } = outcome.result;
      setOutput(
        error
          ? { text: [printed, error.replace(/^Traceback \(most recent call last\):\n/, "").trim()].filter(Boolean).join("\n"), isError: true, images: images ?? [] }
          : { text: printed || "(Your code ran, but didn't print anything.)", isError: false, images: images ?? [] },
      );
      if (!error) setNote(message ?? "Not yet.");
    }
  }

  const low = left <= 10;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span>{levelOf(level).name.toLowerCase()}</span>
        <span role="timer" className={low ? "font-bold text-rose-300" : ""}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      <div className="mt-1 h-2 rounded bg-neutral-800" aria-hidden>
        <div className={`h-full rounded ${low ? "bg-rose-400" : "bg-lime-400"}`} style={{ width: `${(100 * left) / total}%` }} />
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-4 font-sans text-lg font-semibold text-neutral-100 focus:outline-none">
        {question.ask}
      </h2>

      {question.choices ? (
        <>
          {question.code && <pre className="mt-3 overflow-x-auto rounded-lg bg-neutral-900 p-4 font-mono text-sm leading-relaxed text-neutral-100">{question.code}</pre>}
          <div className="mt-4 grid gap-2.5">
            {question.choices.map((c) => (
              <button
                key={c}
                type="button"
                disabled={busy}
                onClick={() => void choose(c)}
                className={`whitespace-pre-wrap rounded-lg border-2 border-neutral-600 px-4 py-3 text-left text-neutral-100 hover:border-lime-300 hover:bg-lime-300/10 disabled:opacity-60 ${question.prints ? "font-mono text-sm" : "font-sans"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-3 font-sans">
          <div className="text-neutral-900"><CodeEditor value={code} onChange={(c) => { setCode(c); onCode(c); }} onRun={() => void run()} fileName="shutdown.py" /></div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => void run()} disabled={busy} className="rounded-lg bg-lime-400 px-5 py-2.5 font-semibold text-neutral-950 hover:bg-lime-300 disabled:opacity-60">
              {busy ? "Running…" : "Run it"}
            </button>
            <span className="text-sm text-neutral-300">Run it as often as you like until time is up.</span>
            <span className="ml-auto flex flex-wrap items-center gap-3 text-sm">
              {confirmGiveUp ? (
                <>
                  <span className="text-rose-300">Give up? You lose 1 health.</span>
                  <button type="button" disabled={busy} onClick={() => finish(false, false, undefined, true)} className="rounded border border-rose-400 px-3 py-1.5 font-medium text-rose-300 hover:bg-rose-400 hover:text-neutral-950 disabled:opacity-60">
                    Yes, give up
                  </button>
                  <button type="button" onClick={() => setConfirmGiveUp(false)} className="rounded border border-neutral-600 px-3 py-1.5 text-neutral-200 hover:border-lime-300">
                    Keep trying
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmGiveUp(true)} className="rounded border border-neutral-600 px-3 py-1.5 text-neutral-300 hover:border-rose-400 hover:text-rose-300">
                  Give up
                </button>
              )}
            </span>
          </div>
        </div>
      )}
      {output && (
        <div className="mt-4">
          <p className="mb-1 font-sans text-sm text-neutral-300">{output.isError ? "Error" : "Your output"}</p>
          <pre className={`overflow-x-auto whitespace-pre-wrap rounded-lg bg-neutral-900 p-3 font-mono text-sm ${output.isError ? "text-rose-300" : "text-neutral-100"}`}>
            {output.text}
          </pre>
          {output.images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- a chart from the student's code (data: URL)
            <img key={i} src={img.src} alt={img.label} className="mt-3 max-h-64 w-auto rounded bg-white" />
          ))}
        </div>
      )}
      {note && (
        <p role="alert" className="mt-3 break-words font-sans text-amber-200">
          {note}
        </p>
      )}
    </div>
  );
}

/** After a miss: the question again, with the right answer, so it can be learned from. */
function RightAnswer({ question, chosen, expeditionId }: { question: PublicQuestion; chosen: string | undefined; expeditionId: string }) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    fetch(`/api/boss/${expeditionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id, reveal: true }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { answer: string }) => current && setAnswer(body.answer))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [expeditionId, question.id]);

  const code = "mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg bg-neutral-900 p-4 font-mono text-sm leading-relaxed text-neutral-100";
  return (
    <div className="mt-4 rounded-lg border border-neutral-700 p-4 font-sans text-neutral-100">
      <p className="font-semibold">{question.ask}</p>
      {question.choices && question.code && <pre className={code}>{question.code}</pre>}
      {chosen !== undefined && (
        <p className="mt-3 whitespace-pre-wrap text-rose-300">
          Your answer: <span className={question.prints ? "font-mono text-sm" : ""}>{question.prints && chosen.includes("\n") ? `\n${chosen}` : chosen}</span>
        </p>
      )}
      <p className="mt-3 text-lime-200">Right answer:</p>
      {answer === null ? (
        <p className="text-neutral-300">{failed ? "Couldn't load it. Check your connection." : "Loading…"}</p>
      ) : question.choices && !question.prints ? (
        <p className="text-lg text-lime-200">{answer}</p>
      ) : (
        <pre className={code}>{answer}</pre>
      )}
      {!question.choices && answer !== null && <p className="mt-2 text-sm text-neutral-300">Other code can be right too, as long as it gives the same results.</p>}
    </div>
  );
}

function Cursor() {
  return <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-lime-300 motion-safe:animate-pulse" />;
}

function Blocks({ now, max, danger = false }: { now: number; max: number; danger?: boolean }) {
  const full = danger ? "last-health border-rose-400 bg-rose-400" : "border-lime-300 bg-lime-300";
  return (
    <span className="flex flex-none gap-1" role="img" aria-label={`${now} of ${max} health`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`h-3.5 w-2.5 border ${i < now ? full : "border-neutral-600"}`} />
      ))}
    </span>
  );
}

/**
 * "Restart" during a fight, with a confirmation first: health back to full,
 * every system back online, and this fight ends (saved as abandoned).
 * Cancel comes first, so it has focus when the dialog opens.
 */
function RestartFight({ agent, onRestart }: { agent: string; onRestart: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-xs text-neutral-400 hover:text-lime-300 focus-visible:text-lime-300 focus-visible:outline-none">
        [ restart ]
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="restart-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] border-2 border-rose-400 bg-neutral-950 p-6 font-agent text-lime-300 backdrop:bg-black/70"
      >
        <h2 id="restart-title" className="text-lg font-bold text-rose-300">
          Restart the fight?
        </h2>
        <p className="mt-3 font-sans text-sm leading-relaxed text-neutral-200">
          Your health goes back to {YOUR_HEALTH}, and every one of {agent}&apos;s systems comes back online, so the damage you&apos;ve done so far is lost.
          This fight ends and won&apos;t count as a win. You can&apos;t undo this.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => dialog.current?.close()} className="border border-neutral-600 px-4 py-2 text-sm text-neutral-200 hover:border-lime-300 focus-visible:border-lime-300 focus-visible:outline-none">
            [ cancel ]
          </button>
          <button
            type="button"
            onClick={() => {
              dialog.current?.close();
              onRestart();
            }}
            className="border-2 border-rose-400 px-4 py-2 text-sm font-bold uppercase tracking-wider text-rose-300 hover:bg-rose-400 hover:text-neutral-950 focus-visible:bg-rose-400 focus-visible:text-neutral-950 focus-visible:outline-none"
          >
            [ restart ]
          </button>
        </div>
      </dialog>
    </>
  );
}

function Health({ label, now, max, danger = false }: { label: string; now: number; max: number; /** Last health: the block turns red and pulses. */ danger?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-sm">
      {label} <Blocks now={now} max={max} danger={danger} />
    </span>
  );
}

/**
 * Winning: a kill log stops each of SCOUT-7's systems in turn ("stopping
 * page_remover ..... [ OK ]"), SCOUT-7 types its
 * shutdown lines, "SYSTEM SHUTDOWN COMPLETE" fills the screen, and the screen
 * powers off like an old CRT (squeezes to a line, then a dot). The student is
 * back at the ranger station, where a red CASE CLOSED stamp lands on Ruth's
 * closing note. The sequence plays once per win; later visits (or reduced
 * motion) go straight to the end, with the stamp already in place.
 */
function Won({
  boss,
  expedition,
  userName,
  score,
  best,
  replay,
  onShown,
  onFightAgain,
}: {
  boss: PublicBoss;
  expedition: { id: string; mentorName: string; agentName: string };
  userName: string;
  score: { right: number; total: number };
  best: number | null;
  /** Play the shutdown sequence: only the first time this win is shown. */
  replay: boolean;
  /** Called once when it starts playing, so it doesn't play again. */
  onShown: () => void;
  onFightAgain: () => void;
}) {
  // Decided once, when the screen first appears (saving "shown" changes `replay`).
  const [animate] = useState(() => replay && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [stage, setStage] = useState<"cascade" | "typing" | "complete" | "off" | "done">(animate ? "cascade" : "done");
  const shownRef = useRef(onShown);
  useEffect(() => {
    if (animate) shownRef.current();
  }, [animate]);

  // The kill log: one system stops every 320 ms, then SCOUT-7 talks.
  const systemCount = boss.systems.length;
  const [dark, setDark] = useState(0);
  useEffect(() => {
    if (stage !== "cascade") return;
    if (dark >= systemCount) {
      const pause = setTimeout(() => setStage("typing"), 500);
      return () => clearTimeout(pause);
    }
    const next = setTimeout(() => setDark((d) => d + 1), dark === 0 ? 700 : 320);
    return () => clearTimeout(next);
  }, [stage, dark, systemCount]);
  // "SYSTEM SHUTDOWN COMPLETE" holds for a moment before the power-off.
  useEffect(() => {
    if (stage !== "complete") return;
    const hold = setTimeout(() => setStage("off"), 1400);
    return () => clearTimeout(hold);
  }, [stage]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage === "done") heading.current?.focus();
  }, [stage]);

  const percent = Math.round((100 * score.right) / score.total);

  if (stage !== "done")
    return (
      <main className="flex flex-1 flex-col bg-neutral-950 font-agent text-lime-300">
        <div
          className={`mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 ${stage === "off" ? "crt-off" : ""}`}
          onAnimationEnd={(e) => {
            // Only the power-off itself (not the flickers inside it) ends the sequence.
            if (e.animationName === "crt-off") setStage("done");
          }}
        >
          {stage === "complete" || stage === "off" ? (
            <p className="m-auto text-center text-3xl font-bold tracking-[0.25em] text-lime-200 sm:text-5xl">
              SYSTEM
              <br />
              SHUTDOWN
              <br />
              COMPLETE
            </p>
          ) : (
            <>
              <h1 className="text-xl font-bold text-lime-200">{expedition.agentName} control</h1>
              {/* The kill log, one line per system as it stops. */}
              <div className="mt-4 overflow-x-auto whitespace-pre text-xs leading-relaxed sm:text-sm" aria-label="Shutting down every system">
                <p>
                  $ shutdown --all{dark === 0 && <Cursor />}
                </p>
                {boss.systems.slice(0, dark).map((sys, i) => (
                  <p key={sys.lesson}>
                    stopping {sys.name.toLowerCase().replaceAll(" ", "_").padEnd(20, ".")} <span className="font-bold">[ OK ]</span>
                    {i === dark - 1 && dark < systemCount && <Cursor />}
                  </p>
                ))}
                {dark >= systemCount && (
                  <p className="mt-2 font-bold tracking-wider text-lime-100">
                    {systemCount} of {systemCount} systems stopped.
                  </p>
                )}
              </div>
              {stage === "typing" && (
                <Greeting agent={expedition.agentName} lines={boss.shutdown} action="" onDone={() => setStage("complete")} connection={false} autoAdvanceMs={700} />
              )}
            </>
          )}
        </div>
      </main>
    );

  return (
    <main className="won-enter flex flex-1 flex-col bg-sand dark:bg-stone-950">
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 sm:px-8">
        <nav className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <BackLink href={`/expeditions/${expedition.id}`} tone="light">
            Back to the trail map
          </BackLink>
          <AccountLink name={userName} tone="light" />
        </nav>
        <h1 ref={heading} tabIndex={-1} className="font-ranger text-4xl text-emerald-900 focus:outline-none dark:text-emerald-200">
          {expedition.agentName} is shut down
        </h1>
        <p className="mt-2 text-stone-700 dark:text-neutral-300">
          You answered {score.right} of {score.total} correctly: {percent}%. Your best win so far: {Math.max(best ?? 0, percent)}%.
        </p>
        <div className="relative mx-auto mt-8 max-w-2xl text-stone-900">
          {/* Ruth's stamp on the case file. It lands once (with the win); after that it's just there. */}
          <div
            aria-hidden
            className={`pointer-events-none absolute -top-1 right-4 z-20 rotate-[-12deg] border-4 border-double border-red-700/80 px-3 py-1 font-sans text-lg font-bold tracking-[0.2em] text-red-700/80 sm:right-10 sm:text-2xl ${animate ? "stamp-in" : ""}`}
          >
            CASE CLOSED
          </div>
          <RangerNote from={`A note from ${expedition.mentorName}`} heading={boss.closing.title} html={boss.closing.html} signoff={expedition.mentorName.split(" ")[0]}>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={onFightAgain} className="rounded-lg border-2 border-emerald-700 px-5 py-2 font-medium text-emerald-800 hover:bg-emerald-50 dark:text-emerald-200 dark:hover:bg-emerald-950">
                Fight again
              </button>
              <Link href={`/expeditions/${expedition.id}`} className="rounded-lg border-2 border-emerald-700 px-5 py-2 font-medium text-emerald-800 hover:bg-emerald-50 dark:text-emerald-200 dark:hover:bg-emerald-950">
                Back to the trail map
              </Link>
              <Link href={`/expeditions/${expedition.id}/complete`} className="rounded-lg bg-emerald-700 px-5 py-2 font-medium text-white hover:bg-emerald-800">
                Your certificate
              </Link>
            </div>
          </RangerNote>
        </div>
      </div>
    </main>
  );
}

/**
 * The end of a lost fight. The screen glitches ("connection terminated"),
 * then SCOUT-7 types its game-over taunt, then Try again, with why the fight
 * ended, how far they got, and the last question underneath.
 * Focus goes to the heading, not the button, so a key pressed while time ran
 * out (say, typing in the code editor) can't restart the fight.
 */
function Lost({
  agentName,
  lines,
  replay,
  onShown,
  stuck,
  timedOut,
  gaveUp,
  offline,
  systemCount,
  score,
  onRestart,
  children,
}: {
  agentName: string;
  lines: string[];
  /** Play the glitch and type the taunt: only the first time this loss is shown. */
  replay: boolean;
  /** Called once when they start playing, so they don't play again. */
  onShown: () => void;
  stuck: string | null;
  timedOut: boolean;
  gaveUp: boolean;
  offline: number;
  systemCount: number;
  score: { right: number; total: number };
  onRestart: () => void;
  children: React.ReactNode;
}) {
  // Decided once, when the screen first appears (saving "shown" below changes `replay`).
  const [animate] = useState(replay);
  // Only rendered in the browser, so matchMedia is there. Reduced motion: no glitch.
  const [glitching, setGlitching] = useState(() => animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownRef = useRef(onShown);
  useEffect(() => {
    if (animate) shownRef.current();
  }, [animate]);
  useEffect(() => {
    if (!glitching) {
      heading.current?.focus();
      return;
    }
    const timer = setTimeout(() => setGlitching(false), 1800);
    return () => clearTimeout(timer);
  }, [glitching]);

  if (glitching)
    return (
      <div aria-hidden className="game-over-flash pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
        <p className="game-over-text px-6 text-center font-agent text-2xl font-bold tracking-[0.2em] text-rose-300 sm:text-4xl lg:text-5xl">CONNECTION TERMINATED</p>
      </div>
    );

  return (
    <div>
      <h2 ref={heading} tabIndex={-1} className="font-agent text-2xl font-bold tracking-wide text-rose-300 focus:outline-none">
        You&apos;re locked out.
      </h2>
      <Greeting
        agent={agentName}
        lines={lines}
        action="Try again"
        onDone={onRestart}
        connection={false}
        focusAction={false}
        instant={!animate}
        after={
          <div className="mt-8 font-sans text-neutral-200">
            <p>
              {stuck
                ? `There aren't enough questions left to take the ${stuck} offline, so ${agentName} can't be shut down in this fight.`
                : `You ran out of health: ${gaveUp ? "you gave up on the last question" : `your last answer was ${timedOut ? "out of time" : "wrong"}`}.`}{" "}
              You took {offline} of {systemCount} systems offline and answered {score.right} of {score.total} questions correctly.
            </p>
            <p className="mt-1 text-neutral-300">
              Trying again starts a new fight from the beginning: every system back online, your health back to {YOUR_HEALTH}, and the questions in a new order. You can try as many times as you like.
            </p>
            {children}
          </div>
        }
      />
    </div>
  );
}

function Go({ onClick, focus = true, children }: { onClick: () => void; /** Take focus when shown. */ focus?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      autoFocus={focus}
      onClick={onClick}
      className="mt-4 rounded-lg bg-lime-400 px-6 py-2.5 font-sans font-semibold text-neutral-950 hover:bg-lime-300 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {children}
    </button>
  );
}
