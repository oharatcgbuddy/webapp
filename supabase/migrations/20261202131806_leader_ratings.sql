-- Voti della community sui leader (difficoltà, competitivo, divertimento: 0–10), un voto per utente per leader.
-- Ognuno vede e modifica solo i propri voti; agli altri arrivano solo conteggi e medie, tramite la funzione.
create table onepiece.leader_ratings (
  leader_code text not null references onepiece.leaders(card_code) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  difficulty smallint not null check (difficulty between 0 and 10),
  competitive smallint not null check (competitive between 0 and 10),
  fun smallint not null check (fun between 0 and 10),
  updated_at timestamptz not null default now(),
  primary key (leader_code, user_id)
);
create index on onepiece.leader_ratings (user_id);

alter table onepiece.leader_ratings enable row level security;
revoke all on onepiece.leader_ratings from anon;
grant select, insert, update, delete on onepiece.leader_ratings to authenticated;
grant all on onepiece.leader_ratings to service_role;

create policy ratings_select on onepiece.leader_ratings for select to authenticated
  using (user_id = (select auth.uid()));
create policy ratings_insert on onepiece.leader_ratings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy ratings_update on onepiece.leader_ratings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy ratings_delete on onepiece.leader_ratings for delete to authenticated
  using (user_id = (select auth.uid()));

-- Le medie escono solo con più di 5 voti (cioè dal 6°); sotto la soglia si conosce solo il numero di voti.
create function onepiece.leader_rating_summary()
returns table (leader_code text, votes integer, difficulty numeric, competitive numeric, fun numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select r.leader_code,
         count(*)::integer,
         case when count(*) > 5 then round(avg(r.difficulty), 1) end,
         case when count(*) > 5 then round(avg(r.competitive), 1) end,
         case when count(*) > 5 then round(avg(r.fun), 1) end
    from onepiece.leader_ratings r
   group by r.leader_code
$$;

revoke execute on function onepiece.leader_rating_summary() from public, anon;
grant execute on function onepiece.leader_rating_summary() to authenticated;
