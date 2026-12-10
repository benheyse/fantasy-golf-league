-- Schedule: every tournament of a season can be saved before it is played.
-- Draft events stay hidden from results; the public sees them only through season_schedule().

-- Type of tournament. has_cut stays the switch the scoring uses; cut_type adds Mini Cut.
alter table public.events
  add column cut_type text not null default 'cut' check (cut_type in ('cut', 'no_cut', 'mini_cut')),
  add column signature boolean not null default false;
update public.events set cut_type = 'no_cut' where not has_cut;
-- has_cut leads: no cut means No Cut; a cut keeps Cut or Mini Cut.
create function public.match_cut_type() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not new.has_cut then new.cut_type := 'no_cut';
  elsif new.cut_type = 'no_cut' then new.cut_type := 'cut';
  end if;
  return new;
end $$;
revoke execute on function public.match_cut_type() from public, anon, authenticated;
create trigger match_cut_type before insert or update on public.events
  for each row execute function public.match_cut_type();

-- Prizes the owner plans to pay. Amount blank = not decided yet (TBD).
-- What was actually won lives in payouts; this table never changes scores or money won.
create table public.planned_prizes (
  id bigint generated always as identity primary key,
  season_id bigint not null references public.seasons on delete cascade,
  event_id bigint references public.events on delete cascade,
  segment int,
  place int not null check (place between 1 and 10),
  amount numeric(10,2) check (amount >= 0),
  check ((event_id is null) <> (segment is null)),
  unique nulls not distinct (season_id, event_id, segment, place)
);
revoke all on public.planned_prizes from anon, authenticated;
grant all on public.planned_prizes to service_role;
grant select on public.planned_prizes to anon, authenticated;
alter table public.planned_prizes enable row level security;
create policy "Public can read" on public.planned_prizes for select to anon, authenticated using (true);

-- Saves a season's schedule from the owner's sheet. All or nothing.
-- Events already played keep their dates, segment, chart and cut; the sheet must agree with them.
create function public.load_schedule(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_season bigint; r jsonb; v_chart bigint; v_event bigint; v_played boolean; v_old record;
  v_added int := 0; v_updated int := 0; v_prizes int := 0; v_name text;
begin
  select id into v_season from public.seasons where year = (p->>'year')::int;
  if v_season is null then raise exception 'Season % is not set up', p->>'year'; end if;

  select string_agg(e.name, ', ') into v_name from public.events e where e.season_id = v_season
    and not exists (select 1 from jsonb_array_elements(p->'events') x where lower(x->>'name') = lower(e.name));
  if v_name is not null then raise exception 'Saved events missing from the sheet (renamed?): %', v_name; end if;

  for r in select jsonb_array_elements(p->'events') loop
    select id into v_chart from public.point_charts where season_id = v_season and lower(name) = lower(r->>'chart');
    if v_chart is null then raise exception '%: no point chart named %', r->>'name', r->>'chart'; end if;
    select * into v_old from public.events where season_id = v_season and lower(name) = lower(r->>'name');
    if v_old.id is null then
      insert into public.events (season_id, name, start_date, end_date, segment, chart_id, has_cut, cut_type, signature)
      values (v_season, r->>'name', (r->>'start_date')::date, (r->>'end_date')::date, (r->>'segment')::int,
        v_chart, r->>'cut_type' <> 'no_cut', r->>'cut_type', (r->>'signature')::boolean);
      v_added := v_added + 1;
    else
      v_played := v_old.status = 'final' or exists (select 1 from public.imports i where i.event_id = v_old.id);
      if v_played and (v_old.start_date <> (r->>'start_date')::date or v_old.segment is distinct from (r->>'segment')::int
          or v_old.chart_id <> v_chart or v_old.has_cut <> (r->>'cut_type' <> 'no_cut')) then
        raise exception '%: the sheet does not match the saved event (date %, segment %, cut %). Nothing was saved.',
          v_old.name, v_old.start_date, v_old.segment, v_old.has_cut;
      end if;
      update public.events set start_date = (r->>'start_date')::date, end_date = (r->>'end_date')::date,
        segment = (r->>'segment')::int, chart_id = v_chart, has_cut = r->>'cut_type' <> 'no_cut',
        cut_type = r->>'cut_type', signature = (r->>'signature')::boolean
      where id = v_old.id;
      v_updated := v_updated + 1;
    end if;
  end loop;

  delete from public.planned_prizes where season_id = v_season;
  for r in select jsonb_array_elements(p->'prizes') loop
    v_event := null;
    if r ? 'event' then
      select id into v_event from public.events where season_id = v_season and lower(name) = lower(r->>'event');
    end if;
    insert into public.planned_prizes (season_id, event_id, segment, place, amount)
    values (v_season, v_event, case when v_event is null then (r->>'segment')::int end,
      (r->>'place')::int, (r->>'amount')::numeric);
    v_prizes := v_prizes + 1;
  end loop;
  return jsonb_build_object('added', v_added, 'updated', v_updated, 'prizes', v_prizes);
end $$;
revoke execute on function public.load_schedule(jsonb) from public, anon, authenticated;
grant execute on function public.load_schedule(jsonb) to service_role;

-- The public schedule: every event of a season, played or not. No results, only the plan.
-- Runs as its owner so draft events show here while their results stay hidden.
create function public.season_schedule(p_year int)
returns table (id bigint, week bigint, name text, start_date date, end_date date, segment int,
  chart text, cut_type text, signature boolean, posted boolean)
language sql stable security definer set search_path = '' as $$
  -- Numbered by date, the same way as the schedule view.
  select ev.id, row_number() over (order by ev.start_date, ev.id), ev.name, ev.start_date, ev.end_date, ev.segment,
    c.name, ev.cut_type, ev.signature, ev.status = 'final'
  from public.events ev join public.seasons s on s.id = ev.season_id
  join public.point_charts c on c.id = ev.chart_id
  where s.year = p_year order by ev.start_date, ev.id;
$$;
revoke execute on function public.season_schedule(int) from public;
grant execute on function public.season_schedule(int) to anon, authenticated, service_role;

-- Contest loader: fill an event the schedule already made.
-- Saves one contest. All or nothing: any error undoes the whole thing.
create or replace function public.import_contest(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  ev jsonb := p->'event'; v_season bigint; v_event bigint; v_status text; v_chart bigint;
  v_other bigint; r jsonb; v_member bigint; v_golfer bigint; v_entry bigint; v_name text; v_n int;
begin
  perform pg_advisory_xact_lock(hashtext('import_contest'));
  select id into v_season from public.seasons where year = (ev->>'year')::int;
  if v_season is null then raise exception 'Season % is not set up', ev->>'year'; end if;
  select id, status into v_event, v_status from public.events
    where season_id = v_season and lower(name) = lower(ev->>'name');
  select event_id into v_other from public.imports where file_hash = p->>'file_hash';
  if v_other is not null then
    if v_other is distinct from v_event then raise exception 'This file was already imported for another event'; end if;
    return jsonb_build_object('event_id', v_event, 'result', 'already imported, nothing changed');
  end if;
  if v_event is not null and v_status = 'final' then raise exception 'Event is already published. Unpublish it first'; end if;
  -- An event made by the schedule has no file yet, so it can be filled without --replace.
  if v_event is not null and not coalesce((p->>'replace')::boolean, false)
    and exists (select 1 from public.imports i where i.event_id = v_event) then
    raise exception 'Event already has a different file. Use --replace to swap it'; end if;
  select id into v_chart from public.point_charts where season_id = v_season and lower(name) = lower(ev->>'chart');
  if v_chart is null then raise exception 'No point chart named %', ev->>'chart'; end if;

  if v_event is null then
    insert into public.events (season_id, name, start_date, end_date, segment, chart_id, has_cut, counts)
    values (v_season, ev->>'name', (ev->>'start_date')::date, (ev->>'end_date')::date,
      (ev->>'segment')::int, v_chart, (ev->>'has_cut')::boolean, (ev->>'counts')::boolean)
    returning id into v_event;
  else
    update public.events set start_date = (ev->>'start_date')::date, end_date = (ev->>'end_date')::date,
      segment = (ev->>'segment')::int, chart_id = v_chart, has_cut = (ev->>'has_cut')::boolean,
      counts = (ev->>'counts')::boolean where id = v_event;
    delete from public.lineup_golfers where event_id = v_event;
  end if;

  for r in select jsonb_array_elements(p->'golfers') loop
    v_golfer := null;
    select golfer_id into v_golfer from public.golfer_aliases where alias = r->>'name';
    if v_golfer is null then
      if r->>'name' like '%?%' then raise exception 'Broken golfer name: %', r->>'name'; end if;
      insert into public.golfers (name) values (r->>'name') on conflict (name) do nothing;
      select id into v_golfer from public.golfers where name = r->>'name';
    end if;
    insert into public.event_golfers (event_id, golfer_id, golfer_name, drafted_pct, dk_points)
    values (v_event, v_golfer, (select name from public.golfers where id = v_golfer),
      (r->>'drafted_pct')::numeric, (r->>'points')::numeric)
    on conflict (event_id, golfer_id) do update set drafted_pct = excluded.drafted_pct, dk_points = excluded.dk_points;
  end loop;

  for r in select jsonb_array_elements(p->'entries') loop
    v_member := null;
    select u.member_id into v_member from public.member_usernames u
      join public.season_members sm on sm.member_id = u.member_id and sm.season_id = v_season
      where lower(u.username) = lower(r->>'username');
    if v_member is null then raise exception 'Unknown username: %', r->>'username'; end if;
    insert into public.entries (event_id, member_id, username, dk_entry_id, dk_rank, dk_score)
    values (v_event, v_member, r->>'username', r->>'entry_id', (r->>'rank')::int, (r->>'score')::numeric)
    on conflict (event_id, member_id) do update set username = excluded.username,
      dk_entry_id = excluded.dk_entry_id, dk_rank = excluded.dk_rank, dk_score = excluded.dk_score
    returning id into v_entry;
    for v_name in select jsonb_array_elements_text(r->'golfers') loop
      insert into public.lineup_golfers (event_id, entry_id, event_golfer_id)
      select v_event, v_entry, g.id from public.event_golfers g where g.event_id = v_event and g.golfer_id =
        coalesce((select golfer_id from public.golfer_aliases where alias = v_name),
                 (select id from public.golfers where name = v_name));
      if not found then raise exception 'Golfer % is missing from the golfer list', v_name; end if;
    end loop;
    select count(*) into v_n from public.lineup_golfers where entry_id = v_entry;
    if v_n not in (0, 6) then raise exception '% has % golfers, not 6', r->>'username', v_n; end if;
  end loop;

  -- A replacement file may have dropped someone.
  delete from public.entries e where e.event_id = v_event and not exists
    (select 1 from jsonb_array_elements(p->'entries') x where x->>'username' = e.username);
  delete from public.event_golfers g where g.event_id = v_event and not exists
    (select 1 from jsonb_array_elements(p->'golfers') x
     left join public.golfer_aliases a on a.alias = x->>'name'
     left join public.golfers n on n.name = x->>'name'
     where coalesce(a.golfer_id, n.id) = g.golfer_id);
  insert into public.imports (event_id, file_name, file_hash, raw_text)
  values (v_event, p->>'file_name', p->>'file_hash', p->>'raw_text');
  return jsonb_build_object('event_id', v_event, 'result', 'saved as draft');
end $$;
