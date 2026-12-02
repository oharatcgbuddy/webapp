"use client";

import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import { MAX_SCORE, MID_SCORE, clusterPoints, formatSigned, metricInfo, type Metric, type Point } from "@/lib/onepiece/ratings";
import type { BoardLeader } from "./leader-board";

const TICKS = [0, MID_SCORE, MAX_SCORE]; // a schermo: -5, 0, +5
// Distanza (in punti voto) sotto la quale due miniature si coprirebbero su un telefono.
const CLUSTER_DISTANCE = 0.9;
const pct = (v: number) => `${(v / MAX_SCORE) * 100}%`;

export function LeaderChart({
  x,
  y,
  points,
  leaders,
  onSelect,
}: {
  x: Metric;
  y: Metric;
  points: Point[];
  leaders: Map<string, BoardLeader>;
  onSelect: (codes: string[]) => void;
}) {
  const clusters = clusterPoints(points, CLUSTER_DISTANCE);

  return (
    <figure className="brutal-card p-3">
      <figcaption className="mb-2 text-center text-sm font-black uppercase">
        <span className="sr-only">{metricInfo(y).label}, in alto: </span>↑ {metricInfo(y).high}
      </figcaption>
      <div className="flex gap-1">
        <div aria-hidden className="relative w-5 text-xs font-bold">
          {TICKS.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: pct(t) }}>
              {formatSigned(t)}
            </span>
          ))}
        </div>
        {/* Il margine interno tiene dentro il riquadro anche le miniature sui bordi. */}
        <div className="aspect-square min-w-0 flex-1 border-b-[3px] border-l-[3px] border-ink bg-paper">
          <div className="relative h-full w-full">
            {/* Assi che si incrociano sullo zero: i quattro quadranti. */}
            <span aria-hidden className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-ink/60" />
            <span aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-ink/60" />
            {clusters.map((c) => {
              const first = leaders.get(c.codes[0]);
              const src = cardImageUrl(first?.image_path, "thumb");
              const many = c.codes.length > 1;
              return (
                <button
                  key={c.codes.join()}
                  type="button"
                  onClick={() => onSelect(c.codes)}
                  aria-label={
                    many
                      ? `${c.codes.length} leader vicini: ${c.codes.map((code) => leaders.get(code)?.name ?? code).join(", ")}`
                      : `${first?.name ?? c.codes[0]} ${c.codes[0]}: ${metricInfo(x).label} ${formatSigned(c.x, 1)}, ${metricInfo(y).label} ${formatSigned(c.y, 1)}`
                  }
                  className="absolute h-8 w-8 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-ink bg-brand-pink shadow-brutal-sm hover:z-10 focus-visible:z-10"
                  style={{ left: pct(c.x), bottom: pct(c.y) }}
                >
                  <span className="block h-full w-full overflow-hidden rounded-full">
                    {src && (
                      <Image
                        unoptimized
                        src={src}
                        alt=""
                        width={CARD_RATIO.width}
                        height={CARD_RATIO.height}
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                  </span>
                  {many && (
                    <span className="absolute -right-2 -top-2 min-w-5 border-2 border-ink bg-brand-yellow px-0.5 text-[11px] font-black leading-4">
                      {c.codes.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div aria-hidden className="relative ml-6 mt-1 h-4 text-xs font-bold">
        {TICKS.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: pct(t) }}>
            {formatSigned(t)}
          </span>
        ))}
      </div>
      <p className="ml-6 mt-1 flex justify-between gap-2 text-sm font-black uppercase">
        <span>← {metricInfo(x).low}</span>
        <span>{metricInfo(x).high} →</span>
      </p>
      <p className="mt-1 text-center text-sm font-black uppercase">↓ {metricInfo(y).low}</p>
    </figure>
  );
}
