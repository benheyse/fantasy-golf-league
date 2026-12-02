-- Makes a point chart from the number of members. Edit the rows afterward if you like.
create function public.make_point_chart(p_season_id bigint, p_name text, p_kind text, p_members int)
returns bigint language plpgsql set search_path = '' as $$
declare v_id bigint;
begin
  if p_kind not in ('regular','major') then raise exception 'Chart kind must be regular or major'; end if;
  insert into public.point_charts (season_id, name) values (p_season_id, p_name) returning id into v_id;
  insert into public.point_chart_rows (chart_id, finish, points)
  select v_id, f, p_members + case
    when p_kind = 'regular' then case f when 1 then 3 when 2 then 1 when 3 then -1 when 4 then -3 else 1 - f end
    else case f when 1 then 5 when 2 then 3 when 3 then 1 when 4 then -2 when 5 then -3 else 1 - f end end
  from generate_series(1, p_members) f;
  return v_id;
end $$;

-- Creates a season, its members, both charts, and both bonuses. Fails if the year exists.
create function public.setup_season(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare v_season bigint; v_member bigint; v_name text; v_n int;
begin
  select count(*) into v_n from jsonb_array_elements_text(p->'members');
  insert into public.seasons (year, name, member_count, status)
  values ((p->>'year')::int, p->>'name', v_n, coalesce(p->>'status','upcoming')) returning id into v_season;
  for v_name in select jsonb_array_elements_text(p->'members') loop
    select member_id into v_member from public.member_usernames where lower(username) = lower(v_name);
    if v_member is null then
      insert into public.members (display_name) values (v_name) returning id into v_member;
      insert into public.member_usernames (username, member_id) values (v_name, v_member);
    end if;
    insert into public.season_members (season_id, member_id) values (v_season, v_member);
  end loop;
  perform public.make_point_chart(v_season, 'Regular', 'regular', v_n);
  perform public.make_point_chart(v_season, 'Major', 'major', v_n);
  insert into public.bonus_rules (season_id, code, name, points) values
    (v_season, 'made_cut', 'All 6 golfers made the cut', 3),
    (v_season, 'winner', 'Picked the tournament winner', 3);
  return v_season;
end $$;

-- Saves one contest. All or nothing: any error undoes the whole thing.
create function public.import_contest(p jsonb) returns jsonb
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
  if v_event is not null and not coalesce((p->>'replace')::boolean, false) then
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
