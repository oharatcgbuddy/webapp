// Righe dell'elenco dei tornei (track in diretta e risultato a posteriori).
export const TOURNAMENT_OPTION_COLUMNS = "id, title, starts_at, venue, shops(name, city, logo_url)";

export type TournamentRow = {
  id: string;
  title: string;
  starts_at: string;
  venue: string | null;
  shops: { name: string; city: string | null; logo_url: string | null } | null;
};

export type TournamentOpt = {
  id: string;
  title: string;
  when: string;
  started: boolean; // evidenzia i tornei già iniziati
  place: string | null;
  shopName: string | null;
  logoUrl: string | null;
};

export function toTournamentOption(t: TournamentRow, dateFmt: Intl.DateTimeFormat, started = false): TournamentOpt {
  return {
    id: t.id,
    title: t.title,
    when: dateFmt.format(new Date(t.starts_at)),
    started,
    place: t.shops ? [t.shops.name, t.shops.city].filter(Boolean).join(" · ") : t.venue,
    shopName: t.shops?.name ?? null,
    logoUrl: t.shops?.logo_url ?? null,
  };
}
