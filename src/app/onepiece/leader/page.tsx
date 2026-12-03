import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { demoSummaries, type RatingSummary, type Scores } from "@/lib/onepiece/ratings";
import { LeaderBoard, type BoardLeader } from "./leader-board";

type SummaryRow = { leader_code: string; votes: number } & { [K in keyof Scores]: number | null };

async function Board({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  await connection(); // il controllo del token usa l'ora corrente: niente prerender
  const { demo } = await searchParams;
  // I voti finti esistono solo con "next dev".
  const isDemo = process.env.NODE_ENV === "development" && demo === "1";

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const op = supabase.schema("onepiece");

  // Il meta in corso: il ranking e "il tuo voto" riguardano solo quello.
  const current = await op.from("rating_metas").select("code").eq("is_current", true).maybeSingle();
  const meta: string = current.data?.code ?? "";

  const [leaders, summary, mine] = await Promise.all([
    op
      .from("leaders")
      .select("card_code, name, colors, image_path, meta_position")
      .order("card_code")
      .overrideTypes<BoardLeader[], { merge: false }>(),
    op.rpc("leader_rating_summary"),
    op
      .from("leader_ratings")
      .select("leader_code, difficulty, competitive, fun")
      .eq("user_id", auth.user?.id ?? "")
      .eq("meta", meta)
      .overrideTypes<({ leader_code: string } & Scores)[], { merge: false }>(),
  ]);

  if (!meta || leaders.error || summary.error || mine.error) {
    return (
      <main className="p-4">
        <p role="alert" className="brutal-card bg-brand-red p-4 font-bold">
          Impossibile caricare i voti. Riprova più tardi.
        </p>
      </main>
    );
  }

  const all = leaders.data ?? [];
  const summaries: RatingSummary[] = isDemo
    ? demoSummaries(all.filter((l, i) => l.meta_position != null || i % 5 === 0).map((l) => l.card_code))
    : ((summary.data ?? []) as SummaryRow[]).map((r) => ({
        leader_code: r.leader_code,
        votes: r.votes,
        scores:
          r.difficulty == null || r.competitive == null || r.fun == null
            ? null
            : { difficulty: Number(r.difficulty), competitive: Number(r.competitive), fun: Number(r.fun) },
      }));

  return <LeaderBoard meta={meta} leaders={all} summaries={summaries} myRatings={mine.data ?? []} isDemo={isDemo} />;
}

export default function LeaderPage({ searchParams }: PageProps<"/onepiece/leader">) {
  return (
    <>
      <PageHeader title="Crowd Ranking" subtitle="I leader secondo la community: vota e confronta" />
      <Suspense fallback={<main className="p-4">Caricamento…</main>}>
        <Board searchParams={searchParams as Promise<{ demo?: string }>} />
      </Suspense>
    </>
  );
}
