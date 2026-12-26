"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

// I due menu affiancati sopra il grafico: su un telefono devono starci interi.
export const BOARD_SELECT =
  "mt-1 block w-full border-[3px] border-ink bg-white px-0.5 py-2 font-bold tracking-tighter disabled:opacity-60";

// Il meta scelto sta nell'indirizzo (?meta=…): quello in corso è la pagina senza parametro.
export function MetaSelect({ metas, current, selected }: { metas: string[]; current: string; selected: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="block w-22 shrink-0 text-xs font-bold uppercase">
      {selected === current ? "Meta in corso" : "Meta chiuso"}
      <select
        value={selected}
        disabled={pending}
        onChange={(e) => {
          const code = e.target.value;
          startTransition(() =>
            router.push(code === current ? "/onepiece/leader" : `/onepiece/leader?meta=${encodeURIComponent(code)}`),
          );
        }}
        className={BOARD_SELECT}
      >
        {metas.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
      <span role="status" className="sr-only">
        {pending ? "Caricamento…" : ""}
      </span>
    </label>
  );
}
