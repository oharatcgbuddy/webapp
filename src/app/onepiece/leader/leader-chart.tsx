"use client";

import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import { MAX_SCORE, clusterPoints, formatSigned, metricInfo, type Metric, type Point } from "@/lib/onepiece/ratings";
import type { BoardLeader } from "./leader-board";

// Una tacca per ogni punto voto; agli estremi ci sono le punte delle frecce.
const TICKS = Array.from({ length: MAX_SCORE - 1 }, (_, i) => i + 1);
// Distanza (in punti voto) sotto la quale due miniature si coprirebbero su un telefono.
const CLUSTER_DISTANCE = 0.9;
const pct = (v: number) => `${(v / MAX_SCORE) * 100}%`;
const END_LABEL =
  "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border-2 border-ink bg-brand-yellow p-1 leading-none shadow-brutal-sm";

export function LeaderChart({
  meta,
  x,
  y,
  points,
  leaders,
  onSelect,
}: {
  meta: string;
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
    <figure className="brutal-card p-4">
      <figcaption className="sr-only">
        {ax.label} in orizzontale, da {ax.low} a {ax.high}. {ay.label} in verticale, da {ay.low} a {ay.high}. Meta {meta}.
      </figcaption>
      {/* Riquadro quadrato con lo stesso margine sui quattro lati: gli assi si incrociano esattamente al centro
          e le miniature sui bordi restano dentro. */}
      <div className="relative aspect-square w-full border-[3px] border-ink bg-paper p-8">
        {/* Ogni estremo è scritto a cavallo del lato verso cui punta; quelli laterali in verticale. */}
        <div aria-hidden className="text-xs font-black uppercase">
          <span className={`${END_LABEL} left-1/2 top-0`}>{ay.high}</span>
          <span className={`${END_LABEL} left-1/2 top-full`}>{ay.low}</span>
          <span className={`${END_LABEL} left-0 top-1/2 rotate-180 [writing-mode:vertical-rl]`}>{ax.low}</span>
          <span className={`${END_LABEL} left-full top-1/2 [writing-mode:vertical-rl]`}>{ax.high}</span>
        </div>
        {/* Il meta di riferimento, nell'angolo in basso a destra: sta sotto le miniature. */}
        <span aria-hidden className="absolute bottom-1 right-1.5 text-[11px] font-black uppercase leading-none">
          Meta {meta}
        </span>
        <div className="relative h-full w-full">
          {/* Assi centrali, con una tacca per ogni punto. */}
          <span aria-hidden className="absolute -inset-x-2 top-1/2 h-1 -translate-y-1/2 bg-ink" />
          <span aria-hidden className="absolute -inset-y-2 left-1/2 w-1 -translate-x-1/2 bg-ink" />
          {TICKS.map((t) => (
            <span key={t} aria-hidden>
              <span className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: pct(t) }} />
              <span className="absolute left-1/2 h-0.5 w-3 -translate-x-1/2 translate-y-1/2 bg-ink" style={{ bottom: pct(t) }} />
            </span>
          ))}
          <div aria-hidden>
            <span className="absolute -top-4 left-1/2 h-3 w-4 -translate-x-1/2 bg-ink [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
            <span className="absolute -bottom-4 left-1/2 h-3 w-4 -translate-x-1/2 bg-ink [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            <span className="absolute -left-4 top-1/2 h-4 w-3 -translate-y-1/2 bg-ink [clip-path:polygon(0_50%,100%_0,100%_100%)]" />
            <span className="absolute -right-4 top-1/2 h-4 w-3 -translate-y-1/2 bg-ink [clip-path:polygon(0_0,100%_50%,0_100%)]" />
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
    </figure>
  );
}
