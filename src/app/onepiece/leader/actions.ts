"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MAX_SCORE, METRICS, type Scores } from "@/lib/onepiece/ratings";

export type VoteState = { ok?: boolean; error?: string };

const CODE = /^[A-Z0-9]+-\d{3}$/;

// Un voto per utente per leader in ogni meta: rivotando si aggiorna il proprio.
// Il meta non arriva dal client: lo mette il database (quello in corso).
export async function saveRating(_prev: VoteState, fd: FormData): Promise<VoteState> {
  const code = fd.get("leader_code");
  if (typeof code !== "string" || !CODE.test(code)) return { error: "Leader non valido." };

  const scores = {} as Scores;
  for (const { key, label } of METRICS) {
    const raw = fd.get(key);
    const n = typeof raw === "string" && raw !== "" ? Number(raw) : Number.NaN;
    if (!Number.isInteger(n) || n < 0 || n > MAX_SCORE) return { error: `Voto non valido: ${label}.` };
    scores[key] = n;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Sessione scaduta: accedi di nuovo." };

  const { error } = await supabase
    .schema("onepiece")
    .from("leader_ratings")
    .upsert(
      { leader_code: code, user_id: auth.user.id, ...scores, updated_at: new Date().toISOString() },
      { onConflict: "meta,leader_code,user_id" },
    );
  if (error) return { error: "Non sono riuscito a salvare il voto." };

  revalidatePath("/onepiece/leader");
  return { ok: true };
}
