-- Soglia del Crowd Ranking: le medie escono dal 5° voto (prima dal 6°).
create or replace function onepiece.leader_rating_summary()
returns table (leader_code text, votes integer, difficulty numeric, competitive numeric, fun numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select r.leader_code,
         count(*)::integer,
         case when count(*) >= 5 then round(avg(r.difficulty), 1) end,
         case when count(*) >= 5 then round(avg(r.competitive), 1) end,
         case when count(*) >= 5 then round(avg(r.fun), 1) end
    from onepiece.leader_ratings r
   group by r.leader_code
$$;
