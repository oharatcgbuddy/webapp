"use server";

import { isoToRomeLocal, romeLocalToIso } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";
import { TOURNAMENT_OPTION_COLUMNS, toTournamentOption, type TournamentOpt, type TournamentRow } from "../tournament-option";

const dateFmt = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Tornei già iniziati in un giorno (ora italiana). Si cerca nel database: l'elenco senza filtro ha solo i più recenti.
export async function tournamentsOfDay(day: string): Promise<{ items: TournamentOpt[] } | { error: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Sessione scaduta: accedi di nuovo." };

  const from = romeLocalToIso(`${day}T00:00`);
  if (!from) return { error: "Data non valida." };
  // 36 ore dopo la mezzanotte si è di sicuro nel giorno seguente, anche al cambio dell'ora legale.
  const nextDay = isoToRomeLocal(new Date(Date.parse(from) + 36 * 3600 * 1000).toISOString()).slice(0, 10);
  const to = romeLocalToIso(`${nextDay}T00:00`);
  if (!to) return { error: "Data non valida." };

  const { data, error } = await supabase
    .from("tournaments")
    .select(TOURNAMENT_OPTION_COLUMNS)
    .gte("starts_at", from)
    .lt("starts_at", to)
    .lte("starts_at", new Date().toISOString())
    .neq("status", "cancelled")
    .order("starts_at", { ascending: true })
    .limit(300)
    .overrideTypes<TournamentRow[], { merge: false }>();
  if (error) return { error: "Impossibile cercare i tornei. Riprova." };

  return { items: (data ?? []).map((t) => toTournamentOption(t, dateFmt)) };
}
