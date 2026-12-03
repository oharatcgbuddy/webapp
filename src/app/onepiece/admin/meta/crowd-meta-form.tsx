"use client";

import { useActionState } from "react";
import { startRatingMeta, type ActionState } from "./actions";

export function CrowdMetaForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(startRatingMeta, {});

  return (
    <section className="brutal-card space-y-3 p-4">
      <h2 className="font-black uppercase">Crowd Ranking</h2>
      <p className="text-sm">
        Meta in corso: <strong className="border-2 border-ink bg-brand-yellow px-2">{current}</strong>
      </p>
      {/* La chiave svuota i campi dopo l'avvio di un nuovo meta. */}
      <form key={current} action={action} className="space-y-3">
        <label className="block text-sm font-bold uppercase">
          Nome del nuovo meta
          <input
            name="meta"
            required
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="Per esempio OP19"
            className="mt-1 block w-full border-[3px] border-ink bg-white px-3 py-2 uppercase"
          />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="confirm" required className="mt-1 h-4 w-4 shrink-0 accent-ink" />
          <span>
            Il ranking riparte da zero: voti e grafico di {current} non si vedranno più e il meta non si potrà riaprire.
          </span>
        </label>
        <button type="submit" disabled={pending} className="brutal-btn w-full bg-brand-red disabled:opacity-60">
          {pending ? "Avvio…" : "Resetta e avvia nuovo meta"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="border-[3px] border-ink bg-brand-red p-3 font-bold">
          {state.error}
        </p>
      )}
      {state.ok && !pending && (
        <p role="status" className="border-[3px] border-ink bg-brand-green p-3 font-bold">
          Nuovo meta avviato.
        </p>
      )}
    </section>
  );
}
