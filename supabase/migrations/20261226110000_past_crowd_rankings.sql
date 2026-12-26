-- Si possono consultare anche i ranking dei meta chiusi. Senza argomento vale il meta in corso, come prima.
drop function onepiece.leader_rating_summary();
create function onepiece.leader_rating_summary(p_meta text default null)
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
   where r.meta = coalesce(p_meta, onepiece.current_rating_meta())
   group by r.leader_code
$$;
revoke execute on function onepiece.leader_rating_summary(text) from public, anon;
grant execute on function onepiece.leader_rating_summary(text) to authenticated;

-- L'API deve accorgersi subito del nuovo argomento.
notify pgrst, 'reload schema';
