import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RoundCard } from "@/components/round-card";
import { createClient } from "@/lib/supabase/server";
import { ImageActions } from "@/components/image-actions";
import { ChangeDeck, type DeckOption } from "../change-deck";
import { ResultShopLine, type ResultShop } from "../result-shop";
import { ChangeShop, type ShopOption } from "../change-shop";
import { ShopVisibility } from "../shop-visibility";
import { DeleteButton } from "./delete-button";

type Detail = {
  id: string;
  user_id: string;
  played_on: string;
  standalone_label: string | null;
  placement: number | null;
  players_count: number | null;
  wins: number;
  losses: number;
  notes: string | null;
  closed_at: string | null;
  visibility: "inherit" | "private";
  tournaments: { id: string; title: string; shops: ResultShop | null } | null;
};

type MatchRow = {
  round: number;
  opponent_leader_code: string | null;
  opponent_name: string | null;
  won_dice: boolean | null;
  went_first: boolean | null;
  result: "win" | "loss" | "bye";
  notes: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dateFmt = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", year: "numeric" });

async function ResultDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // il controllo del token usa l'ora corrente: niente prerender
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const op = supabase.schema("onepiece");

  const [{ data: auth }, { data, error }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("participations")
      .select(
        "id, user_id, played_on, standalone_label, placement, players_count, wins, losses, notes, closed_at, visibility, tournaments(id, title, shops(name, logo_url)), tcgs!inner(slug)",
      )
      .eq("tcgs.slug", "onepiece")
      .eq("id", id)
      .maybeSingle()
      .overrideTypes<Detail, { merge: false }>(),
  ]);

  if (error) {
    return (
      <main className="p-4">
        <p role="alert" className="brutal-card bg-brand-red p-4 font-bold">
          Impossibile caricare il risultato. Riprova più tardi.
        </p>
      </main>
    );
  }
  if (!data) notFound();

  const isOwner = auth.user?.id === data.user_id;
  if (!data.closed_at && isOwner) redirect("/onepiece/risultati/track");

  const [{ data: details }, { data: matchData }] = await Promise.all([
    op.from("participation_details").select("leader_code, deck_id").eq("participation_id", id).maybeSingle(),
    op
      .from("matches")
      .select("round, opponent_leader_code, opponent_name, won_dice, went_first, result, notes")
      .eq("participation_id", id)
      .order("round", { ascending: true })
      .overrideTypes<MatchRow[], { merge: false }>(),
  ]);

  const matches = matchData ?? [];

  // Locale del torneo oppure, nei tornei liberi, quello scelto a mano (query a parte: non rompe la pagina).
  let shop = data.tournaments?.shops ?? null;
  if (!shop) {
    const { data: s } = await supabase
      .from("participations")
      .select("shop:shops(name, logo_url)")
      .eq("id", id)
      .maybeSingle()
      .overrideTypes<{ shop: ResultShop | null }, { merge: false }>();
    shop = s?.shop ?? null;
  }
  const codes = [
    ...new Set([details?.leader_code, ...matches.map((m) => m.opponent_leader_code)].filter((c): c is string => !!c)),
  ];

  const [{ data: leaders }, { data: deck }, { data: deckCards }, { data: myDecks }] = await Promise.all([
    codes.length > 0
      ? op.from("leaders").select("card_code, name, image_path").in("card_code", codes)
      : Promise.resolve({ data: [] as { card_code: string; name: string; image_path: string | null }[] }),
    details?.deck_id
      ? op.from("decks").select("name, decklist_text").eq("id", details.deck_id).maybeSingle()
      : Promise.resolve({ data: null }),
    details?.deck_id
      ? op.from("deck_cards").select("qty").eq("deck_id", details.deck_id)
      : Promise.resolve({ data: null }),
    isOwner
      ? op
          .from("decks")
          .select("id, name, leader_code")
          .eq("owner_id", data.user_id)
          .order("created_at", { ascending: false })
          .limit(100)
          .overrideTypes<DeckOption[], { merge: false }>()
      : Promise.resolve({ data: [] as DeckOption[] }),
  ]);

  const names = new Map((leaders ?? []).map((l) => [l.card_code, l.name]));
  const images = new Map((leaders ?? []).map((l) => [l.card_code, l.image_path as string | null]));
  const label = (code: string | null) => (code ? `${code} · ${names.get(code) ?? ""}` : null);
  const totalCards = (deckCards ?? []).reduce((sum, c) => sum + c.qty, 0);
  const diceKnown = matches.filter((m) => m.won_dice !== null);
  const turnKnown = matches.filter((m) => m.went_first !== null);

  // Torneo libero: il proprietario può scegliere un locale (nome e logo nelle immagini).
  let shopOptions: ShopOption[] = [];
  let currentShopId: string | null = null;
  if (isOwner && !data.tournaments) {
    const [{ data: sr }, { data: sl }] = await Promise.all([
      supabase.from("participations").select("shop_id").eq("id", id).maybeSingle(), // query a parte: non rompe la pagina
      supabase.from("shops").select("id, name, city").eq("status", "approved").order("name").limit(500),
    ]);
    currentShopId = (sr as { shop_id: string | null } | null)?.shop_id ?? null;
    shopOptions = (sl ?? []).map((s) => ({ id: s.id, label: s.city ? `${s.name} (${s.city})` : s.name }));
  }

  return (
    <main className="space-y-4 p-4">
      <section className="brutal-card space-y-1 p-4">
        <p className="text-sm font-bold uppercase">{dateFmt.format(new Date(data.played_on))}</p>
        <h2 className="text-2xl font-black leading-tight">{data.tournaments?.title ?? data.standalone_label}</h2>
        {shop && <ResultShopLine shop={shop} />}
        {label(details?.leader_code ?? null) && (
          <p className="text-sm font-bold">Leader: {label(details?.leader_code ?? null)}</p>
        )}
        <p className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
          <span className="border-2 border-ink bg-brand-green px-2 py-1">
            {data.wins}V · {data.losses}S
          </span>
          {data.placement && (
            <span className="border-2 border-ink bg-brand-yellow px-2 py-1">
              {data.placement}° {data.players_count ? `su ${data.players_count}` : ""}
            </span>
          )}
          {turnKnown.length > 0 && (
            <span className="border-2 border-ink bg-white px-2 py-1">
              1st {turnKnown.filter((m) => m.went_first).length}/{turnKnown.length}
            </span>
          )}
          {diceKnown.length > 0 && (
            <span className="border-2 border-ink bg-white px-2 py-1">
              Dado vinto {diceKnown.filter((m) => m.won_dice).length}/{diceKnown.length}
            </span>
          )}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-black uppercase">Round</h3>
        {matches.length === 0 ? (
          <p className="text-sm">Nessun round registrato per questo torneo.</p>
        ) : (
          <ul className="space-y-2">
            {matches.map((m) => (
              <RoundCard
                key={m.round}
                round={m.round}
                result={m.result}
                opponentCode={m.opponent_leader_code}
                opponentName={(m.opponent_leader_code ? names.get(m.opponent_leader_code) : m.opponent_name) ?? null}
                imagePath={(m.opponent_leader_code ? images.get(m.opponent_leader_code) : null) ?? null}
                wonDice={m.won_dice}
                wentFirst={m.went_first}
                notes={m.notes}
              />
            ))}
          </ul>
        )}
      </section>

      {deck && (
        <section className="brutal-card space-y-2 p-4">
          <h3 className="font-black uppercase">Decklist</h3>
          <p className="text-sm font-bold">
            {deck.name} · {totalCards} carte
          </p>
          {deck.decklist_text && (
            <details>
              <summary className="cursor-pointer text-sm font-bold underline">Mostra lista</summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-xs">{deck.decklist_text}</pre>
            </details>
          )}
        </section>
      )}

      {data.notes && (
        <section className="brutal-card p-4">
          <h3 className="font-black uppercase">Note</h3>
          <p className="whitespace-pre-line">{data.notes}</p>
        </section>
      )}

      {isOwner && <ChangeDeck participationId={data.id} currentDeckId={details?.deck_id ?? null} decks={myDecks ?? []} />}

      {isOwner && !data.tournaments && (
        <ChangeShop participationId={data.id} currentShopId={currentShopId} shops={shopOptions} />
      )}

      {isOwner && data.tournaments?.shops && (
        <ShopVisibility participationId={data.id} shopName={data.tournaments.shops.name} hidden={data.visibility === "private"} />
      )}

      {isOwner && details?.leader_code && <ImageActions kind="risultato" id={data.id} title="Crea immagine del risultato" />}

      {isOwner && <DeleteButton id={data.id} />}
    </main>
  );
}

export default function ResultPage({ params }: PageProps<"/onepiece/risultati/[id]">) {
  return (
    <>
      <PageHeader title="Risultato" subtitle="Dettaglio torneo" />
      <Suspense fallback={<main className="p-4">Caricamento…</main>}>
        <ResultDetail params={params} />
      </Suspense>
    </>
  );
}
