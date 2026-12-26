"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import {
  CHARTS,
  MIN_VOTES,
  metricLabel,
  type Point,
  type RatingSummary,
  type Scores,
} from "@/lib/onepiece/ratings";
import { LeaderPicker } from "../risultati/track/leader-picker";
import { LeaderChart } from "./leader-chart";
import { LeaderDetail } from "./leader-detail";

export type BoardLeader = {
  card_code: string;
  name: string;
  colors: string[];
  image_path: string | null;
  meta_position: number | null;
};

const PENDING_VISIBLE = 5;

export function LeaderBoard({
  meta,
  isCurrent,
  selector,
  leaders,
  summaries,
  myRatings,
  isDemo,
}: {
  meta: string;
  // Un meta chiuso si consulta soltanto.
  isCurrent: boolean;
  selector?: ReactNode;
  leaders: BoardLeader[];
  summaries: RatingSummary[];
  myRatings: ({ leader_code: string } & Scores)[];
  isDemo: boolean;
}) {
  const [chartId, setChartId] = useState(CHARTS[0].id);
  // Un solo codice: scheda del leader. Più codici: si sceglie dall'elenco del gruppo.
  const [selected, setSelected] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (selected.length > 0 && !el.open) el.showModal();
    if (selected.length === 0 && el.open) el.close();
  }, [selected]);

  const byCode = new Map(leaders.map((l) => [l.card_code, l]));
  const summaryByCode = new Map(summaries.map((s) => [s.leader_code, s]));
  const chart = CHARTS.find((c) => c.id === chartId) ?? CHARTS[0];
  const points: Point[] = summaries.flatMap((s) =>
    s.scores ? [{ code: s.leader_code, x: s.scores[chart.x], y: s.scores[chart.y] }] : [],
  );
  const pending = summaries
    .filter((s) => !s.scores)
    .sort((a, b) => b.votes - a.votes || a.leader_code.localeCompare(b.leader_code))
    .slice(0, PENDING_VISIBLE);

  const single = selected.length === 1 ? byCode.get(selected[0]) : undefined;

  return (
    <main className="space-y-4 p-4">
      {isDemo && (
        <p role="status" className="brutal-card bg-brand-pink p-3 text-sm font-bold">
          Dati finti: grafico e conteggi sono inventati. I voti che invii vengono salvati ma qui non compaiono.
        </p>
      )}

      {selector}
      {!isCurrent && (
        <p className="brutal-card bg-brand-yellow p-3 text-sm font-bold">
          Il meta {meta} è chiuso: puoi consultare il ranking, ma non votare.
        </p>
      )}

      <div role="group" aria-label="Scegli il grafico" className="grid grid-cols-3 gap-2">
        {CHARTS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === chart.id}
            onClick={() => setChartId(c.id)}
            className={`border-[3px] border-ink px-1 py-2 text-xs font-bold leading-tight ${
              c.id === chart.id ? "bg-brand-yellow shadow-brutal-sm" : "bg-white"
            }`}
          >
            {metricLabel(c.x)}
            <span className="block">× {metricLabel(c.y)}</span>
          </button>
        ))}
      </div>

      <LeaderChart meta={meta} x={chart.x} y={chart.y} points={points} leaders={byCode} onSelect={setSelected} />
      <p className="text-sm">
        {points.length === 0
          ? isCurrent
            ? `Il grafico è ancora vuoto: un leader compare quando raccoglie ${MIN_VOTES} voti.`
            : `Nessun leader ha raggiunto ${MIN_VOTES} voti in questo meta.`
          : `Tocca un leader per i dettagli. Compaiono quelli con almeno ${MIN_VOTES} voti.`}
      </p>

      {pending.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-black uppercase">{isCurrent ? "Quasi sul grafico" : "Rimasti fuori dal grafico"}</h2>
          <ul className="space-y-2">
            {pending.map((s) => {
              const leader = byCode.get(s.leader_code);
              const src = cardImageUrl(leader?.image_path, "thumb");
              return (
                <li key={s.leader_code}>
                  <button
                    type="button"
                    onClick={() => setSelected([s.leader_code])}
                    className="brutal-card flex w-full items-center gap-3 p-3 text-left"
                  >
                    <span className="block aspect-[5/7] w-14 shrink-0 overflow-hidden border-2 border-ink bg-brand-pink">
                      {src && (
                        <Image unoptimized src={src} alt="" width={CARD_RATIO.width} height={CARD_RATIO.height} className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-black leading-tight">{leader?.name}</span>
                      <span className="block text-sm">{s.leader_code}</span>
                    </span>
                    <span className="shrink-0 border-2 border-ink bg-brand-yellow px-2 py-1 text-xs font-black">
                      {s.votes}/{MIN_VOTES}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {isCurrent && (
        <section>
          <LeaderPicker
            name="leader"
            label="Vota un leader"
            leaders={leaders}
            onChange={(code) => code && setSelected([code])}
          />
        </section>
      )}

      <dialog
        ref={dialog}
        onClose={() => setSelected([])}
        onClick={(e) => e.target === e.currentTarget && setSelected([])}
        aria-label="Dettaglio leader"
        className="m-auto max-h-[90dvh] w-[min(26rem,calc(100%-2rem))] border-[3px] border-ink bg-paper p-0 shadow-brutal backdrop:bg-ink/60"
      >
        <div className="space-y-3 p-4">
          <button type="button" onClick={() => setSelected([])} className="ml-auto block text-sm font-bold underline">
            Chiudi
          </button>
          {single && (
            <LeaderDetail
              leader={single}
              canVote={isCurrent}
              summary={summaryByCode.get(single.card_code)}
              mine={myRatings.find((r) => r.leader_code === single.card_code)}
            />
          )}
          {selected.length > 1 && (
            <>
              <h2 className="font-black uppercase">{selected.length} leader vicini</h2>
              <ul className="space-y-2">
                {selected.map((code) => (
                  <li key={code}>
                    <button
                      type="button"
                      onClick={() => setSelected([code])}
                      className="w-full border-[3px] border-ink bg-white p-2 text-left text-sm font-bold"
                    >
                      {code} · {byCode.get(code)?.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </dialog>
    </main>
  );
}
