-- Season members can be set again and again until the first event is loaded.
-- The owner's sheet is the list; this makes the season match it and resizes both point charts.
-- Once any event of the season has entries, the list is locked (members never change mid-season).

-- Points for one finish, given the number of members. Same formula make_point_chart has always used.
create function public.chart_points(p_kind text, p_finish int, p_members int)
returns numeric language sql immutable set search_path = '' as $$
  select p_members + case
    when p_kind = 'regular' then case p_finish when 1 then 3 when 2 then 1 when 3 then -1 when 4 then -3 else 1 - p_finish end
    else case p_finish when 1 then 5 when 2 then 3 when 3 then 1 when 4 then -2 when 5 then -3 else 1 - p_finish end end
$$;
revoke execute on function public.chart_points(text, int, int) from public, anon, authenticated;
grant execute on function public.chart_points(text, int, int) to service_role;

-- p = {"year": 2027, "members": ["username", ...]}. Creates the season if it is new. All or nothing.
create function public.set_season_members(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_year int := (p->>'year')::int; v_season bigint; v_created boolean := false;
  v_name text; v_member bigint; v_n int; v_chart record;
  v_list bigint[] := '{}'; v_new text[] := '{}'; v_added text[] := '{}'; v_removed text[];
begin
  perform pg_advisory_xact_lock(hashtext('set_season_members'));
  select count(*) into v_n from (select distinct lower(trim(x)) from jsonb_array_elements_text(p->'members') x) d;
  if v_n <> jsonb_array_length(p->'members') then raise exception 'A username is listed twice'; end if;
  if v_n < 2 then raise exception 'A season needs at least 2 members'; end if;

  select id into v_season from public.seasons where year = v_year;
  if v_season is null then
    insert into public.seasons (year, name, member_count, status)
    values (v_year, v_year || ' Season', v_n, 'upcoming') returning id into v_season;
    insert into public.bonus_rules (season_id, code, name, points) values
      (v_season, 'made_cut', 'All 6 golfers made the cut', 3),
      (v_season, 'winner', 'Picked the tournament winner', 3);
    v_created := true;
  elsif exists (select 1 from public.entries en join public.events ev on ev.id = en.event_id where ev.season_id = v_season) then
    raise exception 'Members for % are locked: the first event is already loaded', v_year;
  end if;

  -- Find each person by username; anyone never seen before gets a new member record.
  for v_name in select trim(x) from jsonb_array_elements_text(p->'members') x loop
    select member_id into v_member from public.member_usernames where lower(username) = lower(v_name);
    if v_member is null then
      insert into public.members (display_name) values (v_name) returning id into v_member;
      insert into public.member_usernames (username, member_id) values (v_name, v_member);
      v_new := v_new || v_name;
    end if;
    if v_member = any(v_list) then raise exception '% is the same person as another username in the list', v_name; end if;
    v_list := v_list || v_member;
  end loop;

  -- Leave the season: their member record and past seasons stay.
  with gone as (delete from public.season_members sm where sm.season_id = v_season and not sm.member_id = any(v_list)
                returning sm.member_id)
  select coalesce(array_agg(m.display_name order by lower(m.display_name)), '{}') into v_removed
  from gone join public.members m on m.id = gone.member_id;
  with added as (insert into public.season_members (season_id, member_id)
                 select v_season, x from unnest(v_list) x
                 where not exists (select 1 from public.season_members sm where sm.season_id = v_season and sm.member_id = x)
                 returning member_id)
  select coalesce(array_agg(m.display_name order by lower(m.display_name)), '{}') into v_added
  from added join public.members m on m.id = added.member_id;

  update public.seasons set member_count = v_n where id = v_season;

  -- Both charts follow the member count. Rows are rebuilt in place so events keep their chart.
  if v_created then
    perform public.make_point_chart(v_season, 'Regular', 'regular', v_n);
    perform public.make_point_chart(v_season, 'Major', 'major', v_n);
  else
    for v_chart in select id, lower(name) kind from public.point_charts
                   where season_id = v_season and lower(name) in ('regular', 'major') loop
      delete from public.point_chart_rows where chart_id = v_chart.id;
      insert into public.point_chart_rows (chart_id, finish, points)
      select v_chart.id, f, public.chart_points(v_chart.kind, f, v_n) from generate_series(1, v_n) f;
    end loop;
  end if;

  return jsonb_build_object('season_id', v_season, 'created', v_created, 'members', v_n,
    'added', to_jsonb(v_added), 'removed', to_jsonb(v_removed), 'new_people', to_jsonb(v_new));
end $$;
revoke execute on function public.set_season_members(jsonb) from public, anon, authenticated;
grant execute on function public.set_season_members(jsonb) to service_role;
