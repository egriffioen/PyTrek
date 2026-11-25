import type { BossContent, BossQuestion, Expedition } from "./content";

/**
 * Boss fight questions without their answers. Multiple-choice answers stay on
 * the server (graded by /api/boss/<expedition>); code answers are never sent.
 * Import the functions only in server code.
 */

export type PublicQuestion = { id: string; ask: string; code?: string; prints: boolean; choices?: string[]; tests?: string[] };
export type PublicSystem = { lesson: string; name: string; taunt: string; offline: string } & Record<"easy" | "medium" | "hard", PublicQuestion[]>;
export type PublicBoss = Omit<BossContent, "systems"> & { systems: PublicSystem[] };

/** A steady shuffle: the same order every time, but unrelated to which is right. */
function shuffled(id: string, choices: string[]) {
  const hash = (text: string) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...choices].sort((a, b) => hash(id + a) - hash(id + b));
}

const toPublic = (q: BossQuestion): PublicQuestion => ({
  id: q.id,
  ask: q.ask,
  code: q.code,
  prints: q.prints,
  choices: q.choices && shuffled(q.id, q.choices),
  tests: q.tests,
});

export function publicBoss(expedition: Expedition): PublicBoss | null {
  if (!expedition.boss) return null;
  return {
    ...expedition.boss,
    systems: expedition.boss.systems.map((s) => ({
      lesson: s.lesson,
      name: s.name,
      taunt: s.taunt,
      offline: s.offline,
      easy: s.easy.map(toPublic),
      medium: s.medium.map(toPublic),
      hard: s.hard.map(toPublic),
    })),
  };
}

/** The right answer (a choice, or code), shown after a miss; null if there's no such question. */
export function rightAnswer(expedition: Expedition, questionId: string): string | null {
  for (const s of expedition.boss?.systems ?? [])
    for (const q of [...s.easy, ...s.medium, ...s.hard]) if (q.id === questionId) return q.solution?.trimEnd() ?? q.choices?.[0] ?? null;
  return null;
}

/** Whether a choice is right; null if there's no such multiple-choice question. */
export function gradeChoice(expedition: Expedition, questionId: string, choice: string): boolean | null {
  for (const s of expedition.boss?.systems ?? [])
    for (const q of [...s.easy, ...s.medium]) if (q.id === questionId && q.choices) return q.choices[0] === choice;
  return null;
}
