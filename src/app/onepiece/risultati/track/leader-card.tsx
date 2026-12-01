import Image from "next/image";
import { CARD_RATIO, cardImageUrl } from "@/lib/card-images";
import type { LeaderOpt } from "./leader-picker";

// La carta del leader del mazzo scelto; senza immagine, un riquadro con codice e nome.
export function LeaderCard({ code, leader }: { code: string; leader?: LeaderOpt }) {
  const src = cardImageUrl(leader?.image_path, "full");
  const name = `${code} ${leader?.name ?? ""}`.trim();
  return (
    <div className="mx-auto aspect-[5/7] w-40 overflow-hidden border-[3px] border-ink shadow-brutal">
      {src ? (
        <Image unoptimized loading="eager" src={src} alt={name} width={CARD_RATIO.width} height={CARD_RATIO.height} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-brand-pink p-2 text-center text-sm font-black">{name}</span>
      )}
    </div>
  );
}
