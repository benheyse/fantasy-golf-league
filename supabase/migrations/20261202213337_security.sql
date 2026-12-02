-- Start from nothing, then give the public read access to final results only.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  -- Plain league information
  foreach t in array array['seasons','members','member_usernames','season_members','point_charts','point_chart_rows','bonus_rules','golfers'] loop
    execute format('create policy "Public can read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
  -- Only rows belonging to a published event
  foreach t in array array['entries','event_golfers','lineup_golfers'] loop
    execute format('create policy "Public can read final" on public.%I for select to anon, authenticated using (exists (select 1 from public.events ev where ev.id = event_id and ev.status = ''final''))', t);
  end loop;
end $$;
create policy "Public can read final" on public.events for select to anon, authenticated using (status = 'final');
create policy "Public can read final" on public.withdrawals for select to anon, authenticated
  using (exists (select 1 from public.event_golfers g where g.id = event_golfer_id));
create policy "Public can read final" on public.bonus_awards for select to anon, authenticated
  using (exists (select 1 from public.entries e where e.id = entry_id));

grant select on public.seasons, public.members, public.member_usernames, public.season_members,
  public.point_charts, public.point_chart_rows, public.bonus_rules, public.golfers, public.events,
  public.entries, public.event_golfers, public.lineup_golfers, public.withdrawals, public.bonus_awards,
  public.event_results, public.season_standings, public.segment_standings, public.schedule, public.lineups
  to anon, authenticated;
-- imports and golfer_aliases have no public access at all.
alter default privileges in schema public revoke all on tables from anon, authenticated;
