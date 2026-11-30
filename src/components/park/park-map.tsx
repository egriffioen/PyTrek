"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ParkRegion } from "@/lib/park";
import { PYTREK_LOGO_PATHS } from "@/components/story/pytrek-logo-paths";

/**
 * Pythonia National Park, drawn like the ranger's sketch maps: each expedition
 * is a region (meadow, forest, cliffs, tide pools, arches, mesa, river, caves,
 * mountain) joined by one trail (docs/expedition-plan.md).
 * Open expeditions link to their own map; the others say "coming soon". On
 * narrow screens the map scrolls sideways, and the list below it has the same
 * links.
 */

export type ParkStop = ParkRegion & { title: string | null; href: string | null };

const W = 1200;
const H = 690;
type Side = "above" | "below" | "left" | "right";
// Where each region's stop sits, and which side its label goes on.
const SPOTS: Record<ParkRegion["place"], { x: number; y: number; label: Side }> = {
  meadow: { x: 190, y: 580, label: "left" },
  forest: { x: 390, y: 455, label: "below" },
  cliffs: { x: 210, y: 330, label: "below" },
  tidepools: { x: 120, y: 160, label: "above" },
  arches: { x: 370, y: 170, label: "above" },
  mesa: { x: 620, y: 250, label: "below" },
  river: { x: 660, y: 520, label: "left" },
  caves: { x: 870, y: 480, label: "below" },
  mountain: { x: 1030, y: 240, label: "below" },
};

const TREES = [
  [300, 360], [330, 340], [360, 362], [392, 338], [424, 360], [456, 340], [486, 364], [316, 400], [470, 400],
  [520, 470], [548, 492], [60, 470], [84, 492], [1120, 560], [1146, 584], [960, 600], [760, 640],
];

function wrap(text: string, max = 16) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

export function ParkMap({ stops }: { stops: ParkStop[] }) {
  const router = useRouter();
  const frameRef = useRef<HTMLDivElement>(null);
  const firstOpen = stops.findIndex((s) => s.href);
  // On narrow screens, start the sideways scroll at the first open expedition.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || firstOpen < 0) return;
    frame.scrollLeft = (SPOTS[stops[firstOpen].place].x / W) * frame.scrollWidth - frame.clientWidth / 2;
  }, [firstOpen, stops]);
  const points = stops.map((s) => SPOTS[s.place]);
  const trail = points.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ");

  return (
    <div>
      <figure className="overflow-hidden rounded-md border border-stone-300 bg-[#fbf5e6] shadow-md">
        <div ref={frameRef} className="overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[56rem]" role="group" aria-label="Map of Pythonia National Park">
            <defs>
              <filter id="park-pencil" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" />
                <feDisplacementMap in="SourceGraphic" scale="2.6" />
              </filter>
              <pattern id="park-paper" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.5" fill="#b9a77f" opacity="0.18" />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#park-paper)" />

            {/* Pencil sketch of the park */}
            <g filter="url(#park-pencil)" fill="none" stroke="#8b7a5c" strokeLinecap="round" strokeLinejoin="round">
              {/* Ocean and lighthouse (top left) */}
              <path d="M 0 0 H 250 C 230 60 170 90 190 150 C 210 220 120 260 70 300 C 40 320 20 330 0 330 Z" stroke="#5d7f8c" strokeWidth={1.4} fill="#d6e6ee" fillOpacity={0.8} />
              <path d="M 40 60 q 10 -6 20 0 t 20 0 M 120 50 q 10 -6 20 0 t 20 0 M 50 240 q 10 -6 20 0 t 20 0" stroke="#5d7f8c" strokeWidth={1} />
              <path d="M 196 92 l 6 -46 h 12 l 6 46 Z M 200 46 l 8 -10 l 8 10 M 196 92 h 24" stroke="#6b5b45" strokeWidth={1.2} fill="#fffdf8" />
              <path d="M 200 64 h 16" stroke="#b91c1c" strokeWidth={3} />
              {/* Tide pools */}
              {[[150, 205, 16], [178, 232, 11], [118, 230, 12]].map(([x, y, r], i) => (
                <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} stroke="#5d7f8c" strokeWidth={1} fill="#dbe9ea" />
              ))}
              {/* Arches */}
              <path d="M 410 210 V 170 C 410 120 490 120 490 170 V 210 M 426 210 V 172 C 426 140 474 140 474 172 V 210" stroke="#9a5b3c" strokeWidth={1.6} fill="#f0c9a8" fillOpacity={0.5} />
              <path d="M 500 210 V 186 C 500 160 540 160 540 186 V 210 M 510 210 V 188 C 510 172 530 172 530 188 V 210" stroke="#9a5b3c" strokeWidth={1.4} fill="#f0c9a8" fillOpacity={0.5} />
              {/* The cliffs */}
              <path d="M 230 300 L 250 250 L 270 262 L 290 215 L 310 230 L 330 196 L 352 300" stroke="#6b5b45" strokeWidth={1.6} fill="#e3d6bd" fillOpacity={0.7} />
              <path d="M 262 270 v 24 M 300 238 v 50 M 330 214 v 70" stroke="#6b5b45" strokeWidth={0.8} opacity={0.6} />
              {/* Mesa and dunes */}
              <path d="M 560 220 L 590 150 H 720 L 752 220 Z" stroke="#9a5b3c" strokeWidth={1.6} fill="#ecc89e" fillOpacity={0.6} />
              <path d="M 690 300 q 30 -26 60 0 t 60 0 M 720 330 q 30 -22 60 0" stroke="#b08a4a" strokeWidth={1.2} />
              {/* The river and rapids */}
              <path d="M 740 196 C 720 290 690 360 700 440 S 640 600 620 690" stroke="#cfe0e6" strokeWidth={14} />
              <path d="M 740 196 C 720 290 690 360 700 440 S 640 600 620 690" stroke="#5d7f8c" strokeWidth={1.2} />
              <path d="M 690 470 l 8 -5 l 8 5 M 676 560 l 8 -5 l 8 5" stroke="#5d7f8c" strokeWidth={1} />
              {/* Echo Caverns */}
              <path d="M 800 450 C 810 390 930 380 950 450 Z" stroke="#6b5b45" strokeWidth={1.6} fill="#d8cdb8" fillOpacity={0.8} />
              <path d="M 840 450 C 840 420 868 420 868 450 Z M 892 450 C 892 430 912 430 912 450 Z" stroke="#3f3a2e" strokeWidth={1} fill="#57534e" fillOpacity={0.7} />
              {/* The mountain */}
              <path d="M 880 380 L 1030 80 L 1190 380 Z" strokeWidth={2} stroke="#6b5b45" fill="#e8dcc0" fillOpacity={0.8} />
              <path d="M 1000 140 L 1030 80 L 1060 140 L 1044 134 L 1032 150 L 1020 134 Z" strokeWidth={1.2} stroke="#6b5b45" fill="#fffdf8" />
              {/* Trailhead meadow */}
              <path d="M 40 640 Q 170 560 320 640" strokeWidth={1} opacity={0.5} />
              {[[100, 620], [140, 600], [250, 612], [280, 630]].map(([x, y], i) => (
                <path key={i} d={`M ${x} ${y} q 3 -8 6 0 m -3 0 v -10`} strokeWidth={1} stroke="#7a8f5a" />
              ))}
              {TREES.map(([x, y], i) => (
                <path key={i} d={`M ${x} ${y} l -9 18 h 18 Z M ${x} ${y + 8} l -11 18 h 22 Z M ${x} ${y + 26} v 7`} strokeWidth={1.2} stroke="#5f7a52" fill="#cfdcc2" fillOpacity={0.7} />
              ))}
            </g>
            {/* The park emblem, like the seal on a real park map */}
            <g transform="translate(1110 600)" aria-hidden>
              <defs>
                <path id="emblem-top" d="M -54 0 A 54 54 0 0 1 54 0" />
                <path id="emblem-bottom" d="M -58 0 A 58 58 0 0 0 58 0" />
              </defs>
              <circle r="74" fill="#fbf5e6" stroke="#6b5b45" strokeWidth={2} />
              <circle r="68" fill="none" stroke="#6b5b45" strokeWidth={0.8} />
              <circle r="40" fill="#e8dcc0" stroke="#6b5b45" strokeWidth={1.2} />
              <text className="font-ranger" fontSize="14" fill="#3f3a2e" letterSpacing="3">
                <textPath href="#emblem-top" startOffset="50%" textAnchor="middle">PYTHONIA</textPath>
              </text>
              <text className="font-ranger" fontSize="13" fill="#3f3a2e" letterSpacing="2" dy="11">
                <textPath href="#emblem-bottom" startOffset="50%" textAnchor="middle">NATIONAL PARK</textPath>
              </text>
              <g transform="translate(-26 -26) scale(0.1625)" fill="#064e3b">
                <g transform="translate(0,318) scale(0.1,-0.1)">
                  {PYTREK_LOGO_PATHS.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
              </g>
            </g>

            <path d={trail} fill="none" stroke="#a0522d" strokeWidth={3} strokeDasharray="2 11" strokeLinecap="round" opacity={0.6} filter="url(#park-pencil)" />

            {stops.map((stop, i) => {
              const p = points[i];
              const open = Boolean(stop.href);
              const lines = [...wrap(stop.topic), stop.placeName];
              const side = p.label;
              const tx = side === "left" ? p.x - 36 : side === "right" ? p.x + 36 : p.x;
              const anchor = side === "left" ? "end" : side === "right" ? "start" : "middle";
              const tall = (lines.length - 1) * 21 + 19;
              const y0 = side === "below" ? p.y + 50 : side === "above" ? p.y - 40 - tall : p.y + 6 - tall / 2;
              const marker = (
                <g>
                  {open && <circle cx={p.x} cy={p.y} r={32} fill="none" stroke="#d97706" strokeWidth={2.5} strokeDasharray="5 5" />}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={24}
                    fill={open ? "#fffdf8" : "#f3ecdc"}
                    stroke={open ? "#3f3a2e" : "#a8a29e"}
                    strokeWidth={2.2}
                    strokeDasharray={open ? undefined : "4 4"}
                  />
                  <text x={p.x} y={p.y + 8} textAnchor="middle" className="font-ranger" fontSize="22" fill={open ? "#3f3a2e" : "#a8a29e"}>
                    {i + 1}
                  </text>
                  <text x={tx} y={y0} textAnchor={anchor} className="font-ranger" fontSize="19" stroke="#f6edd8" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" fill={open ? "#2f2a20" : "#8a8580"}>
                    {lines.map((line, j) => (
                      <tspan key={j} x={tx} dy={j === 0 ? 0 : 21} fontSize={j === lines.length - 1 ? 15 : undefined} fill={j === lines.length - 1 ? "#6b5b45" : undefined}>
                        {line}
                      </tspan>
                    ))}
                    <tspan x={tx} dy={19} fontSize="14" fill={open ? "#b45309" : "#a8a29e"}>
                      {open ? "open" : "coming soon"}
                    </tspan>
                  </text>
                </g>
              );
              if (!stop.href) return <g key={stop.expeditionId}>{marker}</g>;
              const href = stop.href;
              return (
                <a
                  key={stop.expeditionId}
                  href={href}
                  aria-label={`${stop.topic}: ${stop.title}`}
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

      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stops.map((stop, i) => (
          <li key={stop.expeditionId}>
            {stop.href ? (
              <Link href={stop.href} className="block rounded-lg border-2 border-emerald-700 bg-paper px-4 py-3 hover:bg-emerald-50">
                <span className="text-sm text-stone-600">
                  {i + 1}. {stop.placeName} · {stop.topic}
                </span>
                <span className="block font-semibold text-emerald-900">{stop.title}</span>
              </Link>
            ) : (
              <div className="rounded-lg border border-dashed border-stone-400 px-4 py-3 text-stone-600">
                <span className="text-sm">
                  {i + 1}. {stop.placeName} · {stop.topic}
                </span>
                <span className="block">Coming soon</span>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
