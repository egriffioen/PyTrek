"use client";

/**
 * Sends a student's changes to their account (src/app/api/me/...). Typing is
 * batched: a change waits for a moment of quiet, and anything still waiting is
 * sent when the page is left. Failed sends are retried a few times.
 */

type Pending = { timer: ReturnType<typeof setTimeout>; run: () => void };
const pending = new Map<string, Pending>();

async function send(method: string, url: string, body: unknown) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        keepalive: true,
      });
      if (res.ok || (res.status >= 400 && res.status < 500)) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  console.warn("PyTrek couldn't save a change to your account.");
}

/**
 * Send a change, now or after `wait` ms without another change for the same
 * `key` (the newest one wins). `body` is read when it's sent.
 */
export function save(key: string, method: string, url: string, body: () => unknown, wait = 0) {
  const old = pending.get(key);
  if (old) clearTimeout(old.timer);
  const run = () => {
    pending.delete(key);
    void send(method, url, body());
  };
  if (!wait) return run();
  pending.set(key, { timer: setTimeout(run, wait), run });
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const p of [...pending.values()]) {
      clearTimeout(p.timer);
      p.run();
    }
  });
}
