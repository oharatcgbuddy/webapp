"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

// Il meta scelto sta nell'indirizzo (?meta=…): quello in corso è la pagina senza parametro.
export function MetaSelect({ metas, current, selected }: { metas: string[]; current: string; selected: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="block text-sm font-bold uppercase">
      Meta
      <select
        value={selected}
        disabled={pending}
        onChange={(e) => {
          const code = e.target.value;
          startTransition(() =>
            router.push(code === current ? "/onepiece/leader" : `/onepiece/leader?meta=${encodeURIComponent(code)}`),
          );
        }}
        className="mt-1 block w-full border-[3px] border-ink bg-white px-3 py-2 disabled:opacity-60"
      >
        {metas.map((code) => (
          <option key={code} value={code}>
            {code === current ? `${code} (in corso)` : code}
          </option>
        ))}
      </select>
      <span role="status" className="sr-only">
        {pending ? "Caricamento…" : ""}
      </span>
    </label>
  );
}
