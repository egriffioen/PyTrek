"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ParkRegion } from "@/lib/park";

/**
 * Pythonia National Park, drawn like the ranger's sketch maps: each expedition
 * is a region (meadow, forest, lake, canyon, mountain) joined by one trail.
 * Open expeditions link to their own map; the others say "coming soon". On
 * narrow screens the map scrolls sideways, and the list below it has the same
 * links.
 */

export type ParkStop = ParkRegion & { title: string | null; href: string | null };

const W = 1160;
const H = 600;
// Where each region's stop sits, and which side its label goes on.
const SPOTS: Record<ParkRegion["place"], { x: number; y: number; label: "above" | "below" }> = {
  meadow: { x: 150, y: 430, label: "below" },
  forest: { x: 330, y: 230, label: "below" },
  lake: { x: 560, y: 340, label: "below" },
  canyon: { x: 760, y: 470, label: "below" },
  mountain: { x: 960, y: 190, label: "below" },
};

const TREES = [
  [220, 120], [250, 140], [280, 112], [310, 140], [340, 116], [370, 138], [400, 118], [236, 176], [268, 200], [392, 182], [420, 160], [440, 200],
  [60, 300], [84, 320], [520, 520], [548, 540], [880, 540], [1090, 470], [1110, 500],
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
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[52rem]" role="group" aria-label="Map of Pythonia National Park">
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

            {/* Pencil sketch: meadow, forest, lake, river canyon, mountain */}
            <g filter="url(#park-pencil)" fill="none" stroke="#8b7a5c" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 40 470 Q 150 400 270 470 T 380 520" strokeWidth={1} opacity={0.5} />
              {[[100, 470], [130, 486], [190, 476], [220, 494]].map(([x, y], i) => (
                <path key={i} d={`M ${x} ${y} q 3 -8 6 0 m -3 0 v -10`} strokeWidth={1} stroke="#7a8f5a" />
              ))}
              <path d="M 470 330 C 470 280 640 280 650 330 C 660 390 480 400 470 330 Z" strokeWidth={1.4} stroke="#5d7f8c" fill="#dbe9ea" fillOpacity={0.7} />
              <path d="M 520 320 q 8 -5 16 0 t 16 0 M 560 346 q 8 -5 16 0 t 16 0" strokeWidth={1} stroke="#5d7f8c" />
              <path d="M 650 336 C 700 380 690 440 740 470 S 820 540 860 600" strokeWidth={10} stroke="#cfe0e6" />
              <path d="M 650 336 C 700 380 690 440 740 470 S 820 540 860 600" strokeWidth={1.2} stroke="#5d7f8c" />
              <path d="M 690 420 l 30 -60 l 26 20 M 800 470 l 40 -50 l 30 30" strokeWidth={1.4} stroke="#8b6b4a" />
              <path d="M 820 330 L 960 70 L 1110 330 Z" strokeWidth={2} stroke="#6b5b45" fill="#e8dcc0" fillOpacity={0.8} />
              <path d="M 930 126 L 960 70 L 990 126 L 974 120 L 962 136 L 950 120 Z" strokeWidth={1.2} stroke="#6b5b45" fill="#fffdf8" />
              {TREES.map(([x, y], i) => (
                <path key={i} d={`M ${x} ${y} l -9 18 h 18 Z M ${x} ${y + 8} l -11 18 h 22 Z M ${x} ${y + 26} v 7`} strokeWidth={1.2} stroke="#5f7a52" fill="#cfdcc2" fillOpacity={0.7} />
              ))}
            </g>
            <text x="64" y="560" className="font-ranger" fontSize="18" fill="#6b5b45">
              Pythonia National Park
            </text>

            <path d={trail} fill="none" stroke="#a0522d" strokeWidth={3} strokeDasharray="2 11" strokeLinecap="round" opacity={0.6} filter="url(#park-pencil)" />

            {stops.map((stop, i) => {
              const p = points[i];
              const open = Boolean(stop.href);
              const lines = wrap(stop.topic);
              const below = p.label === "below";
              const y0 = below ? p.y + 52 : p.y - 46 - lines.length * 20;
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
                  <text x={p.x} y={y0} textAnchor="middle" className="font-ranger" fontSize="19" stroke="#f6edd8" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" fill={open ? "#2f2a20" : "#8a8580"}>
                    {lines.map((line, j) => (
                      <tspan key={j} x={p.x} dy={j === 0 ? 0 : 21}>
                        {line}
                      </tspan>
                    ))}
                    <tspan x={p.x} dy={19} fontSize="14" fill={open ? "#b45309" : "#a8a29e"}>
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
                  {i + 1}. {stop.topic}
                </span>
                <span className="block font-semibold text-emerald-900">{stop.title}</span>
              </Link>
            ) : (
              <div className="rounded-lg border border-dashed border-stone-400 px-4 py-3 text-stone-600">
                <span className="text-sm">
                  {i + 1}. {stop.topic}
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
