import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";

const RESULT = {
  win: { text: "Vinto", cls: "bg-brand-green" },
  loss: { text: "Perso", cls: "bg-brand-red" },
  bye: { text: "BYE", cls: "bg-brand-pink" },
} as const;

const PIPS = [
  [7, 7],
  [17, 7],
  [12, 12],
  [7, 17],
  [17, 17],
] as const;

// Dado come nell'immagine del risultato: verde = vinto, rosso = perso.
function Die({ won }: { won: boolean }) {
  const text = won ? "Dado vinto" : "Dado perso";
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} role="img" aria-label={text} className="shrink-0">
      <title>{text}</title>
      <rect x="1.5" y="1.5" width="21" height="21" strokeWidth="3" className={`stroke-ink ${won ? "fill-brand-green" : "fill-brand-red"}`} />
      {PIPS.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" className="fill-white stroke-ink" strokeWidth="0.75" />
      ))}
    </svg>
  );
}

export type RoundCardProps = {
  round: number;
  result: "win" | "loss" | "bye";
  opponentCode: string | null;
  opponentName: string | null;
  imagePath: string | null;
  wonDice: boolean | null;
  wentFirst: boolean | null;
  notes?: string | null;
};

// Un round di un torneo: immagine e nome del leader avversario, dado, 1st/2nd ed esito. Va dentro un <ul>.
export function RoundCard({ round, result, opponentCode, opponentName, imagePath, wonDice, wentFirst, notes }: RoundCardProps) {
  const bye = result === "bye";
  const src = bye ? null : cardImageUrl(imagePath, "thumb");
  const title = bye
    ? "Nessun avversario"
    : opponentCode
      ? `${opponentCode} · ${opponentName ?? ""}`
      : (opponentName ?? "Avversario n/d");

  return (
    <li className="brutal-card flex items-center gap-3 p-3">
      <span className="block aspect-[5/7] w-12 shrink-0 overflow-hidden border-2 border-ink">
        {src ? (
          <Image unoptimized src={src} alt="" width={CARD_RATIO.width} height={CARD_RATIO.height} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden className="flex h-full w-full items-center justify-center bg-brand-pink text-sm font-black">
            {bye ? "–" : "?"}
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase">Round {round}</p>
        <p className="font-bold leading-tight">{title}</p>
        {(wonDice !== null || wentFirst !== null) && (
          <p className="mt-1 flex items-center gap-2">
            {wonDice !== null && <Die won={wonDice} />}
            {wentFirst !== null && <span className="border-2 border-ink bg-white px-1 text-xs font-black">{wentFirst ? "1st" : "2nd"}</span>}
          </p>
        )}
        {notes && <p className="mt-1 text-sm italic">{notes}</p>}
      </div>
      <span className={`shrink-0 border-2 border-ink px-2 py-1 text-xs font-black uppercase ${RESULT[result].cls}`}>
        {RESULT[result].text}
      </span>
    </li>
  );
}
