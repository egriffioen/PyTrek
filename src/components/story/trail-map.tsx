"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * The ranger's sketch map of one expedition, read left to right: the ranger
 * station, a dashed trail through each lesson's stop, and the summit (the boss
 * fight) at the right. Hand-drawn look comes from an SVG "pencil wobble"
 * filter. On narrow screens the map keeps a readable size and scrolls sideways
 * inside its frame, starting at the next stop.
 */

export type MapStop = {
  id: string;
  number: number;
  title: string;
  href: string | null; // null = coming soon
  state: "done" | "next" | "open" | "soon";
};

const W = 1160;
const H = 570;
const TRAILHEAD = { x: 42, y: 478 };
// Stops 1-3 cross the foothills; the rest switch back up the mountain.
// `label` is the side of the stop its name goes on.
const STOP_POINTS: { x: number; y: number; label: "above" | "below" | "left" }[] = [
  { x: 132, y: 430, label: "above" },
  { x: 258, y: 480, label: "below" },
  { x: 384, y: 424, label: "above" },
  { x: 580, y: 462, label: "below" },
  { x: 748, y: 404, label: "below" },
  { x: 940, y: 372, label: "below" },
  { x: 838, y: 296, label: "left" },
  { x: 970, y: 220, label: "below" },
];
const SUMMIT = { x: 905, y: 86 };
const RIDGE =
  "M 408 522 L 470 470 L 520 455 L 590 372 L 628 360 L 700 262 L 738 248 L 800 172 L 828 166 L 905 84 L 950 150 L 972 142 L 1030 232 L 1056 236 L 1110 330 L 1152 392";

/** Smooth curve through points (Catmull-Rom converted to cubic Béziers), or its first `segments` parts. */
function smoothPath(points: { x: number; y: number }[], segments = points.length - 1) {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < segments; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/** A wobbly closed loop, like a hand-drawn contour line. */
function contour(cx: number, cy: number, rx: number, ry: number, seed: number) {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const wobble = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5 + seed * 2);
    pts.push({ x: cx + Math.cos(a) * rx * wobble, y: cy + Math.sin(a) * ry * wobble });
  }
  pts.push(pts[0], pts[1]);
  return smoothPath(pts);
}

/** Split a title into short lines for the map labels. */
function wrap(text: string, max = 14) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

const TREES = [
  [30, 288], [54, 306], [214, 336], [240, 356], [300, 306], [120, 190], [330, 180], [358, 200],
  [352, 504], [470, 506], [664, 490], [688, 508], [850, 480], [878, 500], [1012, 470], [1040, 490], [1082, 440], [1118, 466],
];

function SummitLink({ href, label, children }: { href: string | null; label: string; children: ReactNode }) {
  const router = useRouter();
  if (!href) return <g>{children}</g>;
  return (
    <a
      href={href}
      aria-label={label}
      className="cursor-pointer focus-visible:outline-3 focus-visible:outline-amber-600 [&:hover_text]:underline"
      onClick={(e) => {
        e.preventDefault();
        router.push(href);
      }}
    >
      <rect x={SUMMIT.x - 200} y={SUMMIT.y - 30} width={230} height={60} fill="transparent" />
      {children}
    </a>
  );
}

export function TrailMap({ stops, summitLabel, summitHref }: { stops: MapStop[]; summitLabel: string; /** null = coming soon */ summitHref: string | null }) {
  const router = useRouter();
  const frameRef = useRef<HTMLDivElement>(null);
  const nextIndex = stops.findIndex((s) => s.state === "next");
  // On narrow screens, start the sideways scroll at the next stop.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || nextIndex < 0) return;
    frame.scrollLeft = ((STOP_POINTS[nextIndex] ?? SUMMIT).x / W) * frame.scrollWidth - frame.clientWidth / 2;
  }, [nextIndex]);
  const points = stops.map((_, i) => STOP_POINTS[i] ?? STOP_POINTS[STOP_POINTS.length - 1]);
  const trail = smoothPath([TRAILHEAD, ...points, SUMMIT]);
  const doneCount = stops.filter((s) => s.state === "done").length;
  // The walked part of the trail: from the trailhead to the last finished stop in a row.
  let walked = 0;
  while (walked < stops.length && stops[walked].state === "done") walked++;
  const walkedPath = walked ? smoothPath([TRAILHEAD, ...points, SUMMIT], walked) : null;

  return (
    <figure className="overflow-hidden rounded-md border border-stone-300 bg-[#fbf5e6] shadow-md">
      <div ref={frameRef} className="overflow-x-auto">
      <svg viewBox={`0 34 ${W} ${H - 34}`} className="block h-auto w-full min-w-[56rem]" role="group" aria-label={`Trail map: ${doneCount} of ${stops.length} lessons done`}>
        <defs>
          <filter id="pencil" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="2.6" />
          </filter>
          <pattern id="paper" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.5" fill="#b9a77f" opacity="0.18" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#paper)" />

        {/* Pencil sketch layer: contours, mountain, lake, trees, compass */}
        <g filter="url(#pencil)" fill="none" stroke="#8b7a5c" strokeLinecap="round" strokeLinejoin="round">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={contour(905, 300 + i * 8, 330 + i * 120, 190 + i * 60, i * 1.7)} strokeWidth={0.9} opacity={0.45 - i * 0.04} />
          ))}
          <path d={`${RIDGE} L ${W} 404 L ${W} ${H} L 372 ${H} Z`} stroke="none" fill="#e8dcc0" fillOpacity={0.75} />
          <path d={RIDGE} strokeWidth={2.2} stroke="#6b5b45" />
          <path d="M 866 126 L 905 84 L 937 132 L 922 127 L 908 146 L 893 128 L 880 138 Z" strokeWidth={1.2} stroke="#6b5b45" fill="#fffdf8" />
          <path d="M 905 146 l 10 34 l -14 32 M 800 172 l 20 38 l -8 24 M 700 262 l 24 46 l -10 30 M 590 372 l 20 34 M 972 142 l -8 34 M 1030 232 l -16 50 l 14 40 M 1110 330 l -14 40" strokeWidth={1} opacity={0.55} />
          <path d={contour(196, 262, 54, 24, 3)} strokeWidth={1.3} stroke="#5d7f8c" fill="#dbe9ea" fillOpacity={0.6} />
          <path d="M 168 260 q 8 -5 16 0 t 16 0 M 190 271 q 8 -5 16 0 t 16 0" strokeWidth={1} stroke="#5d7f8c" />
          {TREES.map(([x, y], i) => (
            <path key={i} d={`M ${x} ${y} l -9 18 h 18 Z M ${x} ${y + 8} l -11 18 h 22 Z M ${x} ${y + 26} v 7`} strokeWidth={1.2} stroke="#5f7a52" fill="#cfdcc2" fillOpacity={0.7} />
          ))}
          <g transform="translate(80 100)" stroke="#6b5b45">
            <circle r="26" strokeWidth={1} opacity={0.7} />
            <path d="M 0 -34 L 7 0 L 0 34 L -7 0 Z" strokeWidth={1.3} />
            <path d="M 0 -34 L 7 0 L -7 0 Z" fill="#6b5b45" />
          </g>
        </g>
        <text x="80" y="54" textAnchor="middle" className="font-ranger" fontSize="20" fill="#6b5b45">N</text>

        {/* The trail: faint dashed whole route, darker dashes where you've walked */}
        <path d={trail} fill="none" stroke="#a0522d" strokeWidth={3} strokeDasharray="2 11" strokeLinecap="round" opacity={0.55} />
        {walkedPath && <path d={walkedPath} fill="none" stroke="#7a3410" strokeWidth={3.5} strokeDasharray="2 9" strokeLinecap="round" />}

        <text x={TRAILHEAD.x - 30} y={TRAILHEAD.y + 30} className="font-ranger" fontSize="18" fill="#6b5b45">
          Ranger station
        </text>

        {/* Summit */}
        {/* A stop like the lessons' (so the trail reads as one route), with a flag instead of a number. */}
        <SummitLink href={summitHref} label={`Summit: ${summitLabel}`}>
        {summitHref && nextIndex < 0 && doneCount === stops.length && (
          <circle cx={SUMMIT.x} cy={SUMMIT.y} r={29} fill="none" stroke="#d97706" strokeWidth={2.5} strokeDasharray="5 5" />
        )}
        <circle
          cx={SUMMIT.x}
          cy={SUMMIT.y}
          r={21}
          fill={summitHref ? "#fffdf8" : "#fbf5e6"}
          stroke={summitHref ? "#3f3a2e" : "#a8a29e"}
          strokeWidth={2.2}
          strokeDasharray={summitHref ? undefined : "4 4"}
        />
        <g stroke="#7a3410" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${SUMMIT.x - 6} ${SUMMIT.y + 12} v -25`} strokeWidth={2} fill="none" />
          <path d={`M ${SUMMIT.x - 6} ${SUMMIT.y - 13} l 15 5 l -15 6 Z`} strokeWidth={1.3} fill="#c2410c" fillOpacity={0.85} />
        </g>
        <text x={SUMMIT.x - 34} y={SUMMIT.y - 4} textAnchor="end" className="font-ranger" fontSize="20" stroke="#f6edd8" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" fill="#3f3a2e">
          Summit
        </text>
        <text x={SUMMIT.x - 34} y={SUMMIT.y + 18} textAnchor="end" className="font-ranger" fontSize="15" stroke="#f6edd8" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" fill="#6b5b45">
          {summitLabel}
        </text>
        </SummitLink>

        {stops.map((stop, i) => {
          const p = points[i];
          const lines = wrap(stop.title);
          const soon = stop.state === "soon";
          const labelLines = lines.length + (soon || stop.state === "next" ? 1 : 0);
          const labelX = p.label === "left" ? p.x - 34 : p.x;
          const labelY =
            p.label === "above" ? p.y - 38 - (labelLines - 1) * 20 : p.label === "left" ? p.y + 5 - (labelLines - 1) * 10 : p.y + 48;
          const marker = (
            <g>
              {stop.state === "next" && <circle cx={p.x} cy={p.y} r={29} fill="none" stroke="#d97706" strokeWidth={2.5} strokeDasharray="5 5" />}
              <circle
                cx={p.x}
                cy={p.y}
                r={21}
                fill={stop.state === "done" ? "#065f46" : soon ? "#fbf5e6" : "#fffdf8"}
                stroke={stop.state === "done" ? "#064e3b" : soon ? "#a8a29e" : "#3f3a2e"}
                strokeWidth={2.2}
                strokeDasharray={soon ? "4 4" : undefined}
              />
              {stop.state === "done" ? (
                <path d={`M ${p.x - 9} ${p.y + 1} c 3 2 5 5 7 8 c 4 -8 8 -13 13 -17`} fill="none" stroke="#fffdf8" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <text x={p.x} y={p.y + 7} textAnchor="middle" className="font-ranger" fontSize="21" fill={soon ? "#a8a29e" : "#3f3a2e"}>
                  {stop.number}
                </text>
              )}
              <text x={labelX} y={labelY} textAnchor={p.label === "left" ? "end" : "middle"} className="font-ranger" fontSize="18" stroke="#f6edd8" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" fill={soon ? "#a8a29e" : "#2f2a20"}>
                {lines.map((line, j) => (
                  <tspan key={j} x={labelX} dy={j === 0 ? 0 : 20}>
                    {line}
                  </tspan>
                ))}
                {soon && (
                  <tspan x={labelX} dy={19} fontSize="14">
                    (coming soon)
                  </tspan>
                )}
                {stop.state === "next" && (
                  <tspan x={labelX} dy={19} fontSize="14" fill="#b45309">
                    next stop
                  </tspan>
                )}
              </text>
            </g>
          );
          if (!stop.href) return <g key={stop.id}>{marker}</g>;
          const href = stop.href;
          return (
            <a
              key={stop.id}
              href={href}
              aria-label={`Lesson ${stop.number}: ${stop.title}${stop.state === "done" ? " (done)" : ""}`}
              className="cursor-pointer focus:outline-none [&:focus-visible_circle]:stroke-amber-600 [&:hover_circle]:stroke-amber-700"
              onClick={(e) => {
                e.preventDefault();
                router.push(href);
              }}
            >
              {marker}
            </a>
          );
        })}
      </svg>
      </div>
    </figure>
  );
}
