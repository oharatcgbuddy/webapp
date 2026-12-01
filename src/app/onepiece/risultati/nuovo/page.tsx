import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { TOURNAMENT_OPTION_COLUMNS, toTournamentOption, type TournamentRow } from "../tournament-option";
import { ResultForm } from "./result-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dateFmt = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short", year: "numeric" });

async function FormLoader({ searchParams }: { searchParams: Promise<{ torneo?: string }> }) {
  await connection(); // usa l'ora corrente: niente prerender
  const { torneo } = await searchParams;
  const initial = torneo && UUID.test(torneo) ? torneo : "";

  const supabase = await createClient();
  const nowDate = new Date();
  const since = new Date(nowDate.getTime() - 90 * 24 * 3600 * 1000).toISOString();
  const now = nowDate.toISOString();

  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return <main className="p-4">Accedi per inserire un risultato.</main>;

  const [{ data: tournaments }, { data: leaders }, { data: decks }, { data: shops }] = await Promise.all([
    supabase
      .from("tournaments")
      .select(TOURNAMENT_OPTION_COLUMNS)
      .gte("starts_at", since)
      .lte("starts_at", now)
      .neq("status", "cancelled")
      .order("starts_at", { ascending: false })
      .limit(100)
      .overrideTypes<TournamentRow[], { merge: false }>(),
    supabase
      .schema("onepiece")
      .from("leaders")
      .select("card_code, name, image_path, meta_position")
      .order("card_code"),
    supabase
      .schema("onepiece")
      .from("decks")
      .select("id, name, leader_code")
      .eq("owner_id", uid)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("shops").select("id, name, city").eq("status", "approved").order("name").limit(500),
  ]);

  const rows = [...(tournaments ?? [])];
  // Il torneo da cui si arriva (?torneo=) va sempre in elenco, anche se non è già iniziato o è più vecchio di 90 giorni.
  // Sta in cima, così la scelta già fatta si vede senza scorrere.
  if (initial) {
    const i = rows.findIndex((t) => t.id === initial);
    if (i >= 0) {
      rows.unshift(...rows.splice(i, 1));
    } else {
      const { data: t } = await supabase
        .from("tournaments")
        .select(TOURNAMENT_OPTION_COLUMNS)
        .eq("id", initial)
        .neq("status", "cancelled")
        .maybeSingle()
        .overrideTypes<TournamentRow, { merge: false }>();
      if (t) rows.unshift(t);
    }
  }
  const options = rows.map((t) => toTournamentOption(t, dateFmt));

  return (
    <ResultForm
      tournaments={options}
      leaders={leaders ?? []}
      decks={decks ?? []}
      shops={(shops ?? []).map((s) => ({ id: s.id, label: s.city ? `${s.name} (${s.city})` : s.name }))}
      initialTournament={options.some((o) => o.id === initial) ? initial : ""}
      today={now.slice(0, 10)}
    />
  );
}

export default function NuovoRisultatoPage({ searchParams }: PageProps<"/onepiece/risultati/nuovo">) {
  return (
    <>
      <PageHeader title="Nuovo risultato" subtitle="One Piece" />
      <Suspense fallback={<main className="p-4">Caricamento…</main>}>
        <FormLoader searchParams={searchParams as Promise<{ torneo?: string }>} />
      </Suspense>
    </>
  );
}
