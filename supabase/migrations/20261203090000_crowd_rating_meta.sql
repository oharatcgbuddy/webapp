-- "Meta" di riferimento del Crowd Ranking: ogni voto appartiene a un meta e si vedono solo quelli del meta in corso.
-- L'admin ne avvia uno nuovo e il ranking riparte da zero; i voti dei meta chiusi restano nel database.
-- I voti già registrati sono tutti del meta OP18.
create table onepiece.rating_metas (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9 ._-]{0,19}$'),
  started_at timestamptz not null default now(),
  is_current boolean not null default false
);
-- Al massimo un meta in corso.
create unique index rating_metas_one_current on onepiece.rating_metas (is_current) where is_current;
insert into onepiece.rating_metas (code, is_current) values ('OP18', true);

alter table onepiece.rating_metas enable row level security;
revoke all on onepiece.rating_metas from anon;
grant select on onepiece.rating_metas to authenticated;
grant all on onepiece.rating_metas to service_role;
create policy rating_metas_select on onepiece.rating_metas for select to authenticated using (true);

create function onepiece.current_rating_meta() returns text
language sql
stable
set search_path = ''
as $$ select code from onepiece.rating_metas where is_current $$;
revoke execute on function onepiece.current_rating_meta() from public, anon;
grant execute on function onepiece.current_rating_meta() to authenticated, service_role;

-- I voti esistenti prendono OP18; i nuovi, il meta in corso.
alter table onepiece.leader_ratings
  add column meta text not null default 'OP18' references onepiece.rating_metas(code);
alter table onepiece.leader_ratings alter column meta set default onepiece.current_rating_meta();
alter table onepiece.leader_ratings drop constraint leader_ratings_pkey;
alter table onepiece.leader_ratings add primary key (meta, leader_code, user_id);
create index on onepiece.leader_ratings (leader_code);

-- Si scrive solo nel meta in corso: quelli chiusi non si toccano più.
drop policy ratings_insert on onepiece.leader_ratings;
drop policy ratings_update on onepiece.leader_ratings;
drop policy ratings_delete on onepiece.leader_ratings;
create policy ratings_insert on onepiece.leader_ratings for insert to authenticated
  with check (user_id = (select auth.uid()) and meta = (select onepiece.current_rating_meta()));
create policy ratings_update on onepiece.leader_ratings for update to authenticated
  using (user_id = (select auth.uid()) and meta = (select onepiece.current_rating_meta()))
  with check (user_id = (select auth.uid()) and meta = (select onepiece.current_rating_meta()));
create policy ratings_delete on onepiece.leader_ratings for delete to authenticated
  using (user_id = (select auth.uid()) and meta = (select onepiece.current_rating_meta()));

-- Medie del solo meta in corso, dal 5° voto.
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
   where r.meta = onepiece.current_rating_meta()
   group by r.leader_code
$$;

-- Solo l'admin avvia un nuovo meta. Un nome già usato non si riapre.
create function public.admin_start_rating_meta(p_code text) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
begin
  if not (select public.is_admin()) then
    raise exception 'Non autorizzato' using errcode = '42501';
  end if;
  if v_code !~ '^[A-Z0-9][A-Z0-9 ._-]{0,19}$' then
    raise exception 'Nome del meta non valido' using errcode = '22023';
  end if;
  if exists (select 1 from onepiece.rating_metas where code = v_code) then
    raise exception 'Meta già usato' using errcode = '23505';
  end if;
  update onepiece.rating_metas set is_current = false where is_current;
  insert into onepiece.rating_metas (code, is_current) values (v_code, true);
end;
$$;
revoke execute on function public.admin_start_rating_meta(text) from public, anon;
grant execute on function public.admin_start_rating_meta(text) to authenticated;
