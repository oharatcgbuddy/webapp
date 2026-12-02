"use client";

import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import { MAX_SCORE, clusterPoints, formatSigned, metricInfo, type Metric, type Point } from "@/lib/onepiece/ratings";
import type { BoardLeader } from "./leader-board";

// Una tacca per ogni punto voto (a schermo da -5 a +5).
const TICKS = Array.from({ length: MAX_SCORE + 1 }, (_, i) => i);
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

  const ax = metricInfo(x);
  const ay = metricInfo(y);

  return (
    <figure className="brutal-card p-3">
      <figcaption className="mb-2 text-center text-sm font-black uppercase">
        <span className="sr-only">{ay.label}, in alto: </span>↑ {ay.high}
      </figcaption>
      {/* Riquadro quadrato con lo stesso margine sui quattro lati: lo zero sta esattamente al centro
          e le miniature sui bordi restano dentro. */}
      <div className="aspect-square w-full border-2 border-ink bg-paper p-5">
        <div className="relative h-full w-full">
          {/* Assi centrali che si incrociano sullo zero, con una tacca per ogni punto. */}
          <span aria-hidden className="absolute -inset-x-2 top-1/2 h-1 -translate-y-1/2 bg-ink" />
          <span aria-hidden className="absolute -inset-y-2 left-1/2 w-1 -translate-x-1/2 bg-ink" />
          {TICKS.map((t) => (
            <span key={t} aria-hidden>
              <span className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: pct(t) }} />
              <span className="absolute left-1/2 h-0.5 w-3 -translate-x-1/2 translate-y-1/2 bg-ink" style={{ bottom: pct(t) }} />
            </span>
          ))}
          <div aria-hidden className="text-xs font-black">
            <span className="absolute left-1/2 top-1/2 ml-1 mt-1 border-2 border-ink bg-white px-1 leading-4">0</span>
            <span className="absolute left-0 top-1/2 -mt-6">-5</span>
            <span className="absolute right-0 top-1/2 -mt-6">+5</span>
            <span className="absolute left-1/2 top-0 ml-3 -translate-y-1/2">+5</span>
            <span className="absolute bottom-0 left-1/2 ml-3 translate-y-1/2">-5</span>
          </div>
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
      <p className="mt-2 text-center text-sm font-black uppercase">↓ {ay.low}</p>
      {/* Gli estremi orizzontali stanno fuori dal riquadro, così le miniature non li coprono. */}
      <p className="mt-2 flex justify-between gap-2 border-t-2 border-ink pt-2 text-sm font-black uppercase">
        <span>← {ax.low}</span>
        <span>{ax.high} →</span>
      </p>
    </figure>
  );
}
