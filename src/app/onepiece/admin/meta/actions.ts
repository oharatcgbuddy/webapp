"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: boolean };

const CODE = /^[A-Z0-9]+-\d{3}$/;

// Il controllo admin è nella funzione SQL (security definer): qui si valida e si inoltra la chiamata.
export async function saveMeta(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const raw = fd.get("codes");
  if (typeof raw !== "string" || raw.length > 2000) return { error: "Elenco non valido." };

  let codes: unknown;
  try {
    codes = JSON.parse(raw);
  } catch {
    return { error: "Elenco non valido." };
  }
  if (!Array.isArray(codes) || codes.length > 40) return { error: "Elenco non valido (massimo 40 leader)." };
  if (!codes.every((c): c is string => typeof c === "string" && CODE.test(c))) {
    return { error: "Elenco non valido." };
  }
  if (new Set(codes).size !== codes.length) return { error: "Ci sono leader ripetuti." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_meta_leaders", { p_codes: codes });
  if (error) {
    if (error.code === "42501") return { error: "Non sei autorizzato." };
    return { error: "Non sono riuscito a salvare l'elenco." };
  }

  revalidatePath("/onepiece/admin/meta");
  revalidatePath("/onepiece/risultati/track");
  revalidatePath("/onepiece/risultati/nuovo");
  return { ok: true };
}

const RATING_META = /^[A-Z0-9][A-Z0-9 ._-]{0,19}$/;

// Avvia un nuovo meta del Crowd Ranking: il grafico riparte da zero.
export async function startRatingMeta(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const raw = fd.get("meta");
  const code = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  if (!RATING_META.test(code)) return { error: "Nome non valido: fino a 20 lettere o numeri, per esempio OP19." };
  if (fd.get("confirm") !== "on") return { error: "Conferma che il ranking deve ripartire da zero." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_start_rating_meta", { p_code: code });
  if (error) {
    if (error.code === "42501") return { error: "Non sei autorizzato." };
    if (error.code === "23505") return { error: `Il meta ${code} è già stato usato: scegli un altro nome.` };
    return { error: "Non sono riuscito ad avviare il nuovo meta." };
  }

  revalidatePath("/onepiece/admin/meta");
  revalidatePath("/onepiece/leader");
  return { ok: true };
}
