"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import { MAX_SCORE, METRICS, MID_SCORE, MIN_VOTES, formatSigned, type RatingSummary, type Scores } from "@/lib/onepiece/ratings";
import { saveRating, type VoteState } from "./actions";
import type { BoardLeader } from "./leader-board";

const START: Scores = { difficulty: 5, competitive: 5, fun: 5 };

function VoteForm({ code, mine }: { code: string; mine?: Scores }) {
  const [state, action, pending] = useActionState<VoteState, FormData>(saveRating, {});
  const [scores, setScores] = useState<Scores>(mine ?? START);

  return (
    <form action={action} className="space-y-3 border-t-[3px] border-ink pt-3">
      <h3 className="font-black uppercase">{mine ? "Il tuo voto" : "Vota questo leader"}</h3>
      <input type="hidden" name="leader_code" value={code} />
      {METRICS.map(({ key, label, low, high }) => (
        <label key={key} className="block">
          <span className="flex justify-between text-sm font-bold">
            {label}
            <span>{formatSigned(scores[key])}</span>
          </span>
          <span className="relative block h-8">
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 border-2 border-ink bg-white" />
            {/* Riempimento dallo zero fino al centro del pallino (largo 24px, vedi .bipolar-range). */}
            <span
              aria-hidden
              className="absolute top-1/2 h-3 -translate-y-1/2 border-y-2 border-ink bg-brand-blue"
              style={{
                left: `calc(50% + (100% - 24px) * ${Math.min(scores[key] - MID_SCORE, 0) / MAX_SCORE})`,
                width: `calc((100% - 24px) * ${Math.abs(scores[key] - MID_SCORE) / MAX_SCORE})`,
              }}
            />
            <span aria-hidden className="absolute left-1/2 top-1/2 h-5 -translate-x-1/2 -translate-y-1/2 border-l-[3px] border-ink" />
            <input
              type="range"
              name={key}
              min={0}
              max={MAX_SCORE}
              step={1}
              value={scores[key]}
              aria-valuetext={`${formatSigned(scores[key])}, da ${low} a ${high}`}
              onChange={(e) => setScores((s) => ({ ...s, [key]: Number(e.target.value) }))}
              className="bipolar-range relative block h-8 w-full"
            />
          </span>
          <span aria-hidden className="flex justify-between text-xs font-medium">
            <span>{low} (-5)</span>
            <span>{high} (+5)</span>
          </span>
        </label>
      ))}
      <button type="submit" disabled={pending} className="brutal-btn w-full bg-brand-green disabled:opacity-50">
        {pending ? "Salvo…" : mine ? "Aggiorna voto" : "Invia voto"}
      </button>
      {state.error && (
        <p role="alert" className="border-2 border-ink bg-brand-red p-2 text-sm font-bold">
          {state.error}
        </p>
      )}
      {state.ok && !pending && (
        <p role="status" className="text-sm font-bold">
          Voto salvato.
        </p>
      )}
    </form>
  );
}

export function LeaderDetail({
  leader,
  canVote,
  summary,
  mine,
}: {
  leader: BoardLeader;
  canVote: boolean;
  summary?: RatingSummary;
  mine?: Scores;
}) {
  const src = cardImageUrl(leader.image_path, "full");
  const votes = summary?.votes ?? 0;
  const missing = MIN_VOTES - votes;

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <span className="block aspect-[5/7] w-28 shrink-0 self-start overflow-hidden border-[3px] border-ink bg-brand-pink">
          {src && (
            <Image unoptimized src={src} alt="" width={CARD_RATIO.width} height={CARD_RATIO.height} className="h-full w-full object-cover" />
          )}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-black leading-tight">{leader.name}</h2>
          <p className="text-sm font-bold">{leader.card_code}</p>
          <p className="text-sm">{leader.colors.join(" / ")}</p>
          <p className="mt-2 inline-block border-2 border-ink bg-brand-yellow px-2 py-1 text-sm font-bold">
            {votes} {votes === 1 ? "voto" : "voti"}
          </p>
        </div>
      </div>

      {summary?.scores ? (
        <dl className="space-y-2">
          {METRICS.map(({ key, label, low, high }) => {
            const score = summary.scores![key];
            return (
              <div key={key}>
                <div className="flex justify-between text-sm font-bold">
                  <dt>{label}</dt>
                  <dd>{formatSigned(score, 1)}</dd>
                </div>
                {/* La barra parte dal centro (zero) verso l'estremo scelto dalla community. */}
                <div aria-hidden className="relative h-3 border-2 border-ink bg-white">
                  <div
                    className="absolute inset-y-0 bg-brand-blue"
                    style={{
                      left: `${(Math.min(score, MID_SCORE) / MAX_SCORE) * 100}%`,
                      width: `${(Math.abs(score - MID_SCORE) / MAX_SCORE) * 100}%`,
                    }}
                  />
                  <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-ink" />
                </div>
                <div aria-hidden className="flex justify-between text-xs font-medium">
                  <span>{low}</span>
                  <span>{high}</span>
                </div>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-sm font-medium">
          {canVote
            ? `${missing === 1 ? "Manca 1 voto" : `Mancano ${missing} voti`} per vedere le medie.`
            : `Meno di ${MIN_VOTES} voti in questo meta: le medie non sono disponibili.`}
        </p>
      )}

      {canVote && <VoteForm key={leader.card_code} code={leader.card_code} mine={mine} />}
      {!canVote && mine && (
        <p className="border-t-[3px] border-ink pt-3 text-sm">
          <strong>Il tuo voto:</strong>{" "}
          {METRICS.map(({ key, label }) => `${label} ${formatSigned(mine[key])}`).join(" · ")}
        </p>
      )}
    </div>
  );
}
