// Voti della community sui leader. La soglia vera è nel database (funzione leader_rating_summary):
// se cambia, vanno aggiornate entrambe.
export const MIN_VOTES = 6; // "più di 5 voti"
export const MAX_SCORE = 10;

// Nel database i voti vanno da 0 a MAX_SCORE; a schermo la scala è centrata sullo zero (-5 … +5),
// tra i due estremi "low" e "high".
export const METRICS = [
  { key: "difficulty", label: "Difficoltà", low: "Semplice", high: "Difficile" },
  { key: "competitive", label: "Competitività", low: "Casual", high: "Competitivo" },
  { key: "fun", label: "Divertimento", low: "Noioso", high: "Divertente" },
] as const;

export const MID_SCORE = MAX_SCORE / 2;

export const metricInfo = (key: Metric) => METRICS.find((m) => m.key === key)!;

// Voto salvato (0 … 10) scritto sulla scala a schermo: "+2.4", "0", "-3".
export function formatSigned(score: number, decimals = 0) {
  const text = (score - MID_SCORE).toFixed(decimals);
  const n = Number(text);
  if (n === 0) return (0).toFixed(decimals);
  return n > 0 ? `+${text}` : text;
}

export type Metric = (typeof METRICS)[number]["key"];
export type Scores = Record<Metric, number>;

export const metricLabel = (key: Metric) => METRICS.find((m) => m.key === key)!.label;

export const CHARTS: { id: string; x: Metric; y: Metric }[] = [
  { id: "diff-fun", x: "difficulty", y: "fun" },
  { id: "comp-fun", x: "competitive", y: "fun" },
  { id: "diff-comp", x: "difficulty", y: "competitive" },
];

export type RatingSummary = { leader_code: string; votes: number; scores: Scores | null };

export type Point = { code: string; x: number; y: number };
export type Cluster = { x: number; y: number; codes: string[] };

// Punti troppo vicini per essere toccati separatamente diventano un gruppo, posizionato sulla media.
export function clusterPoints(points: Point[], distance: number): Cluster[] {
  const clusters: Cluster[] = [];
  for (const p of points) {
    const near = clusters.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < distance);
    if (!near) {
      clusters.push({ x: p.x, y: p.y, codes: [p.code] });
      continue;
    }
    const n = near.codes.length;
    near.x = (near.x * n + p.x) / (n + 1);
    near.y = (near.y * n + p.y) / (n + 1);
    near.codes.push(p.code);
  }
  return clusters;
}

// Voti finti per provare il grafico in locale: sempre uguali a parità di codice, non toccano il database.
export function demoSummaries(codes: string[]): RatingSummary[] {
  return codes.map((code) => {
    let seed = [...code].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
    const next = () => {
      // mulberry32: codici quasi uguali devono dare numeri scollegati tra loro.
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
    const votes = 2 + Math.floor(next() * 30);
    const score = () => Math.round((1 + next() * 8.5) * 10) / 10;
    return {
      leader_code: code,
      votes,
      scores: votes >= MIN_VOTES ? { difficulty: score(), competitive: score(), fun: score() } : null,
    };
  });
}
