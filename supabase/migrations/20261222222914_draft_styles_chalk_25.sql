-- Draft Style: a popular pick ("chalk" on the site) now starts at 25% of the teams, up from 20%.
-- With 29 to 31 teams that is 8 or more. Nothing else in the view changes.
-- One row per team per season. Worked out live from lineups; nothing is stored and scoring is not touched.
-- Rare pick: a golfer on 3 or fewer teams that week. Popular pick: on 25% or more of the teams.
-- (In a very small league, rare also means under 20% of the teams.)
-- Uses the golfers each team drafted and their DraftKings points: no withdrawal credits, no substitutes.
create or replace view public.draft_styles with (security_invoker = true) as
with drafted as (
  select ev.season_id, ev.id event_id, ev.name event_name, ev.start_date, e.id entry_id, e.member_id,
    g.golfer_id, g.golfer_name, g.dk_points,
    count(*) over (partition by g.id) teams,
    -- points above or below that week's average pick, so easy and hard weeks compare fairly
    g.dk_points - avg(g.dk_points) over (partition by ev.id) edge
  from public.lineup_golfers l
  join public.entries e on e.id = l.entry_id
  join public.event_golfers g on g.id = l.event_golfer_id
  join public.events ev on ev.id = e.event_id
  where ev.status = 'final' and ev.counts
), field as (
  select event_id, count(distinct entry_id) lineups from drafted group by event_id
), picks as (
  select d.*, d.teams >= 0.25 * f.lineups popular, d.teams <= 3 and d.teams < 0.2 * f.lineups rare
  from drafted d join field f using (event_id)
), league as (
  select season_id, avg(edge) filter (where rare) rare_edge, avg(edge) filter (where popular) popular_edge
  from picks group by season_id
), teams as (
  select p.season_id, p.member_id, count(*) picks,
    count(*) filter (where p.rare) rare_picks,
    count(*) filter (where p.popular) popular_picks,
    count(*) filter (where p.teams = 1) solo_picks,
    count(distinct p.golfer_id) golfers_used,
    -- DK points per pick, better (+) or worse (-) than the league's average for the same kind of pick
    round(avg(p.edge) filter (where p.rare) - l.rare_edge, 1) rare_vs_league,
    round(avg(p.edge) filter (where p.popular) - l.popular_edge, 1) popular_vs_league,
    (array_agg(jsonb_build_object('golfer', p.golfer_name, 'event', p.event_name, 'points', p.dk_points, 'teams', p.teams)
      order by p.dk_points desc, p.teams, p.start_date) filter (where p.rare))[1] best_rare_pick
  from picks p join league l using (season_id)
  group by p.season_id, p.member_id, l.rare_edge, l.popular_edge
), ranked as (
  select t.*, 1.0 * rare_picks / picks share,
    rank() over (partition by season_id order by 1.0 * rare_picks / picks desc) place,
    count(*) over (partition by season_id) members
  from teams t
)
select s.year, r.member_id, m.display_name member,
  -- the league split in thirds by share of rare picks; equal shares get the same label
  case when r.rare_picks = 0 then 'Crowd Favorite'
    when (r.place - 1) * 3 < r.members then 'Contrarian'
    when (r.place - 1) * 3 < 2 * r.members then 'Balanced'
    else 'Crowd Favorite' end style,
  round(100 * r.share, 1) rare_share,
  round(100 * min(r.share) over (partition by r.season_id), 1) league_low_share,
  round(100 * max(r.share) over (partition by r.season_id), 1) league_high_share,
  r.picks, r.rare_picks, r.popular_picks, r.solo_picks, r.golfers_used,
  r.rare_vs_league,
  case when r.rare_vs_league >= 2 then 'Paid off' when r.rare_vs_league <= -2 then 'Backfired'
    when r.rare_vs_league is not null then 'Broke even' end rare_result,
  r.popular_vs_league,
  case when r.popular_vs_league >= 2 then 'Paid off' when r.popular_vs_league <= -2 then 'Backfired'
    when r.popular_vs_league is not null then 'Broke even' end popular_result,
  r.best_rare_pick
from ranked r
join public.seasons s on s.id = r.season_id
join public.members m on m.id = r.member_id;
grant select on public.draft_styles to anon, authenticated, service_role;
