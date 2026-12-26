import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { demoSummaries, type RatingSummary, type Scores } from "@/lib/onepiece/ratings";
import { LeaderBoard, type BoardLeader } from "./leader-board";
import { MetaSelect } from "./meta-select";

type SummaryRow = { leader_code: string; votes: number } & { [K in keyof Scores]: number | null };

type SearchParams = Promise<{ demo?: string; meta?: string | string[] }>;

async function Board({ searchParams }: { searchParams: SearchParams }) {
  await connection(); // il controllo del token usa l'ora corrente: niente prerender
  const { demo, meta: requested } = await searchParams;
  // I voti finti esistono solo con "next dev".
  const isDemo = process.env.NODE_ENV === "development" && demo === "1";

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const op = supabase.schema("onepiece");

  // Si apre sul meta in corso; quelli chiusi si scelgono con ?meta=… e sono in sola lettura.
  const metas = await op
    .from("rating_metas")
    .select("code, is_current")
    .order("started_at", { ascending: false })
    .overrideTypes<{ code: string; is_current: boolean }[], { merge: false }>();
  const current = metas.data?.find((m) => m.is_current)?.code ?? "";
  const meta = metas.data?.find((m) => m.code === requested)?.code ?? current;
  const isCurrent = meta === current;

  const [leaders, summary, mine] = await Promise.all([
    op
      .from("leaders")
      .select("card_code, name, colors, image_path, meta_position")
      .order("card_code")
      .overrideTypes<BoardLeader[], { merge: false }>(),
    op.rpc("leader_rating_summary", isCurrent ? {} : { p_meta: meta }),
    op
      .from("leader_ratings")
      .select("leader_code, difficulty, competitive, fun")
      .eq("user_id", auth.user?.id ?? "")
      .eq("meta", meta)
      .overrideTypes<({ leader_code: string } & Scores)[], { merge: false }>(),
  ]);

  // Il selettore resta anche se il caricamento fallisce, per poter tornare al meta in corso.
  const selector = metas.data && metas.data.length > 1 && (
    <MetaSelect metas={metas.data.map((m) => m.code)} current={current} selected={meta} />
  );

  if (!meta || leaders.error || summary.error || mine.error) {
    return (
      <main className="space-y-4 p-4">
        {selector}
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

  return (
    <LeaderBoard
      meta={meta}
      isCurrent={isCurrent}
      selector={selector}
      leaders={all}
      summaries={summaries}
      myRatings={mine.data ?? []}
      isDemo={isDemo}
    />
  );
}

export default function LeaderPage({ searchParams }: PageProps<"/onepiece/leader">) {
  return (
    <>
      <PageHeader title="Crowd Ranking" subtitle="I leader secondo la community: vota e confronta" />
      <Suspense fallback={<main className="p-4">Caricamento…</main>}>
        <Board searchParams={searchParams as SearchParams} />
      </Suspense>
    </>
  );
}
