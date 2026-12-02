-- Everything here is calculated live. Nobody types into these.
create view public.event_results with (security_invoker = true) as
with scored as (
  select e.id entry_id, e.event_id, e.member_id, e.username, e.dk_score, e.dk_rank,
    coalesce((select sum(w.points) from public.lineup_golfers l
      join public.withdrawals w on w.event_golfer_id = l.event_golfer_id
      where l.entry_id = e.id), 0) wd_points,
    case when ev.has_cut and e.all_made_cut then ev.made_cut_points else 0 end made_cut_bonus,
    case when exists (select 1 from public.lineup_golfers l
      join public.event_golfers g on g.id = l.event_golfer_id
      where l.entry_id = e.id and g.golfer_id = ev.winner_golfer_id)
      then ev.winner_points else 0 end winner_bonus,
    coalesce((select sum(b.points) from public.bonus_awards b where b.entry_id = e.id), 0) other_bonus
  from public.entries e join public.events ev on ev.id = e.event_id
), ranked as (
  select *, dk_score + wd_points adjusted_score,
    rank() over (partition by event_id order by dk_score + wd_points desc) finish,
    count(*) over (partition by event_id, dk_score + wd_points) tied
  from scored
), pointed as (
  select r.*, round(coalesce((select sum(c.points) from public.point_chart_rows c
    join public.events ev on ev.chart_id = c.chart_id
    where ev.id = r.event_id and c.finish between r.finish and r.finish + r.tied - 1), 0) / r.tied, 2) finish_points
  from ranked r
)
select ev.season_id, s.year, ev.id event_id, ev.name event_name, ev.start_date, ev.end_date,
  ev.segment, ev.status, ev.counts, m.id member_id, m.display_name member, p.entry_id,
  p.finish, coalesce(p.tied > 1, false) is_tied, p.dk_rank, p.dk_score, coalesce(p.wd_points,0) wd_points,
  p.adjusted_score, coalesce(p.finish_points,0) finish_points,
  coalesce(p.made_cut_bonus,0) made_cut_bonus, coalesce(p.winner_bonus,0) winner_bonus,
  coalesce(p.other_bonus,0) other_bonus,
  coalesce(p.finish_points + p.made_cut_bonus + p.winner_bonus + p.other_bonus, 0) total,
  p.entry_id is null missed
from public.events ev
join public.seasons s on s.id = ev.season_id
join public.season_members sm on sm.season_id = ev.season_id
join public.members m on m.id = sm.member_id
left join pointed p on p.event_id = ev.id and p.member_id = m.id;

create view public.season_standings with (security_invoker = true) as
select s.year, s.id season_id, m.id member_id, m.display_name member,
  rank() over (partition by s.id order by coalesce(sum(r.total),0) desc) rank,
  coalesce(sum(r.total),0) points,
  count(*) filter (where r.finish = 1) wins,
  count(*) filter (where r.missed) missed,
  coalesce(sum(r.made_cut_bonus),0) made_cut_bonus,
  coalesce(sum(r.winner_bonus),0) winner_bonus,
  coalesce(sum(r.other_bonus),0) other_bonus
from public.seasons s
join public.season_members sm on sm.season_id = s.id
join public.members m on m.id = sm.member_id
left join public.event_results r on r.season_id = s.id and r.member_id = m.id
  and r.status = 'final' and r.counts
group by s.year, s.id, m.id, m.display_name;

create view public.segment_standings with (security_invoker = true) as
select year, season_id, segment, member_id, member,
  rank() over (partition by season_id, segment order by sum(total) desc) rank,
  sum(total) points, count(*) filter (where finish = 1) wins, count(*) filter (where missed) missed
from public.event_results
where status = 'final' and counts and segment is not null
group by year, season_id, segment, member_id, member;

-- Week number comes from the date, so files can be loaded in any order.
create view public.schedule with (security_invoker = true) as
select s.year, ev.*, row_number() over (partition by ev.season_id order by ev.start_date, ev.id) week
from public.events ev join public.seasons s on s.id = ev.season_id;

create view public.lineups with (security_invoker = true) as
select s.year, ev.id event_id, ev.name event_name, ev.status, m.display_name member,
  g.golfer_name, g.dk_points, g.drafted_pct, w.points wd_points,
  coalesce(g.golfer_id = ev.winner_golfer_id, false) won_tournament
from public.lineup_golfers l
join public.entries e on e.id = l.entry_id
join public.members m on m.id = e.member_id
join public.event_golfers g on g.id = l.event_golfer_id
join public.events ev on ev.id = e.event_id
join public.seasons s on s.id = ev.season_id
left join public.withdrawals w on w.event_golfer_id = g.id;
