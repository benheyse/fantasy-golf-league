-- LEAGUE SETUP ---------------------------------------------------------------
create table public.seasons (
  id bigint generated always as identity primary key,
  year int not null unique,
  name text not null,
  member_count int not null check (member_count > 0),
  status text not null default 'upcoming' check (status in ('upcoming','active','complete'))
);
create table public.members (
  id bigint generated always as identity primary key,
  display_name text not null unique
);
-- One person can have several DraftKings usernames over the years.
create table public.member_usernames (
  username text primary key,
  member_id bigint not null references public.members on delete cascade
);
create unique index member_usernames_ci on public.member_usernames (lower(username));
create index on public.member_usernames (member_id);
create table public.season_members (
  season_id bigint not null references public.seasons on delete cascade,
  member_id bigint not null references public.members,
  primary key (season_id, member_id)
);
create index on public.season_members (member_id);
create table public.point_charts (
  id bigint generated always as identity primary key,
  season_id bigint not null references public.seasons on delete cascade,
  name text not null,
  unique (season_id, name),
  unique (id, season_id)
);
create table public.point_chart_rows (
  chart_id bigint not null references public.point_charts on delete cascade,
  finish int not null check (finish > 0),
  points numeric not null,
  primary key (chart_id, finish)
);
create table public.bonus_rules (
  id bigint generated always as identity primary key,
  season_id bigint not null references public.seasons on delete cascade,
  code text not null,          -- 'made_cut' and 'winner' are built in; add any others you like
  name text not null,
  points numeric not null,
  enabled boolean not null default true,
  unique (season_id, code)
);

-- EACH WEEK ------------------------------------------------------------------
create table public.golfers (
  id bigint generated always as identity primary key,
  name text not null unique
);
create table public.golfer_aliases (
  alias text primary key,
  golfer_id bigint not null references public.golfers on delete cascade
);
create index on public.golfer_aliases (golfer_id);
create table public.events (
  id bigint generated always as identity primary key,
  season_id bigint not null references public.seasons,
  name text not null,
  start_date date not null,
  end_date date not null,
  segment int,
  chart_id bigint not null,
  has_cut boolean not null default true,
  counts boolean not null default true,
  status text not null default 'draft' check (status in ('draft','final')),
  winner_golfer_id bigint references public.golfers,
  -- Copied from bonus_rules when the event is made, so rule changes never alter past weeks.
  made_cut_points numeric not null,
  winner_points numeric not null,
  foreign key (chart_id, season_id) references public.point_charts (id, season_id),
  unique (season_id, name),
  check (end_date >= start_date)
);
create index on public.events (chart_id, season_id);
create index on public.events (winner_golfer_id);
create table public.imports (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events on delete cascade,
  file_name text not null,
  file_hash text not null unique,
  raw_text text not null,
  imported_at timestamptz not null default now()
);
create index on public.imports (event_id);
create table public.entries (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events on delete cascade,
  member_id bigint not null references public.members,
  username text not null,
  dk_entry_id text,
  dk_rank int,
  dk_score numeric not null,
  all_made_cut boolean not null default false,  -- tick this: all 6 golfers made the cut
  unique (event_id, member_id),
  unique (id, event_id)
);
create index on public.entries (member_id);
create table public.event_golfers (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events on delete cascade,
  golfer_id bigint not null references public.golfers,
  golfer_name text not null,
  drafted_pct numeric,
  dk_points numeric not null,
  unique (event_id, golfer_id),
  unique (id, event_id)
);
create index on public.event_golfers (golfer_id);
create table public.lineup_golfers (
  event_id bigint not null,
  entry_id bigint not null,
  event_golfer_id bigint not null,
  primary key (entry_id, event_golfer_id),
  -- Both links carry the event, so a lineup can never use a golfer from another week.
  foreign key (entry_id, event_id) references public.entries (id, event_id) on delete cascade,
  foreign key (event_golfer_id, event_id) references public.event_golfers (id, event_id) on delete cascade
);
create index on public.lineup_golfers (event_golfer_id, event_id);
create index on public.lineup_golfers (entry_id, event_id);
-- Points go to EVERY team that had this golfer.
create table public.withdrawals (
  id bigint generated always as identity primary key,
  event_golfer_id bigint not null unique references public.event_golfers on delete cascade,
  points numeric not null,
  how_calculated text,
  note text
);
-- Extra points (or penalties) for one team. For any rule besides made-cut and winner.
create table public.bonus_awards (
  id bigint generated always as identity primary key,
  entry_id bigint not null references public.entries on delete cascade,
  bonus_rule_id bigint references public.bonus_rules,
  points numeric not null,
  note text
);
create index on public.bonus_awards (entry_id);
create index on public.bonus_awards (bonus_rule_id);

-- A new event copies the season's current bonus amounts.
create function public.fill_event_bonus_points() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.made_cut_points := coalesce(new.made_cut_points, (select r.points from public.bonus_rules r
    where r.season_id = new.season_id and r.code = 'made_cut' and r.enabled), 0);
  new.winner_points := coalesce(new.winner_points, (select r.points from public.bonus_rules r
    where r.season_id = new.season_id and r.code = 'winner' and r.enabled), 0);
  return new;
end $$;
create trigger fill_event_bonus_points before insert on public.events
  for each row execute function public.fill_event_bonus_points();
