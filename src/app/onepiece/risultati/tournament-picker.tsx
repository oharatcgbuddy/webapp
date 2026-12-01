import { ShopLogo } from "@/components/shop-logo";
import type { TournamentOpt } from "./tournament-option";

const row = "flex cursor-pointer items-center gap-3 border-[3px] border-ink p-2";

// Scelta del torneo con logo e nome del negozio (un menu a tendina non può mostrarli). Valore "" = torneo libero.
export function TournamentPicker({
  tournaments,
  value,
  onChange,
}: {
  tournaments: TournamentOpt[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-bold uppercase">Torneo</legend>
      <div className="mt-1 max-h-[26rem] space-y-2 overflow-y-auto">
        <label className={`${row} ${value === "" ? "bg-brand-yellow" : "bg-white"}`}>
          <input
            type="radio"
            name="tournament_id"
            value=""
            checked={value === ""}
            onChange={() => onChange("")}
            className="size-5 shrink-0 accent-ink"
          />
          <span className="font-bold">Torneo libero (non in elenco)</span>
        </label>
        {tournaments.map((t) => (
          // Sfondo diverso per i tornei già iniziati.
          <label
            key={t.id}
            className={`${row} ${value === t.id ? "bg-brand-yellow" : t.started ? "bg-paper" : "bg-white"}`}
          >
            <input
              type="radio"
              name="tournament_id"
              value={t.id}
              checked={value === t.id}
              onChange={() => onChange(t.id)}
              className="size-5 shrink-0 accent-ink"
            />
            <ShopLogo name={t.shopName ?? t.title} logoUrl={t.logoUrl} size={44} />
            <span className="min-w-0 flex-1 break-words">
              <span className="block text-xs font-bold uppercase">
                {t.when}
                {t.started && " · iniziato"}
              </span>
              <span className="block font-black leading-tight">{t.place ?? "Torneo della community"}</span>
              <span className="block text-sm leading-tight">{t.title}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
