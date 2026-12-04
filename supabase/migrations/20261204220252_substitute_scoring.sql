-- Substitutes: the substitute's points replace the withdrawn golfer's points,
-- and a substitute who wins the tournament earns the winner bonus.
create or replace view public.event_results with (security_invoker = true) as
with scored as (
  select e.id entry_id, e.event_id, e.member_id, e.username, e.dk_score, e.dk_rank,
    coalesce((select sum(w.points) from public.lineup_golfers l
      join public.withdrawals w on w.event_golfer_id = l.event_golfer_id
      where l.entry_id = e.id and not exists (select 1 from public.withdrawal_exceptions x
        where x.withdrawal_id = w.id and x.entry_id = e.id)
      and not exists (select 1 from public.replacement_golfers r
        where r.entry_id = e.id and r.withdrawn_event_golfer_id = l.event_golfer_id)), 0)
    -- a substitute's points replace the withdrawn golfer's points
    + coalesce((select sum(g.dk_points - w.dk_points) from public.replacement_golfers r
      join public.event_golfers g on g.id = r.replacement_event_golfer_id
      join public.event_golfers w on w.id = r.withdrawn_event_golfer_id
      where r.entry_id = e.id), 0) wd_points,
    case when ev.has_cut and e.all_made_cut then ev.made_cut_points else 0 end made_cut_bonus,
    case when exists (select 1 from public.lineup_golfers l
      join public.event_golfers g on g.id = l.event_golfer_id
      where l.entry_id = e.id and g.golfer_id = ev.winner_golfer_id
        and not exists (select 1 from public.replacement_golfers r
          where r.entry_id = e.id and r.withdrawn_event_golfer_id = l.event_golfer_id))
      -- a substitute who wins counts too
      or exists (select 1 from public.replacement_golfers r
      join public.event_golfers g on g.id = r.replacement_event_golfer_id
      where r.entry_id = e.id and g.golfer_id = ev.winner_golfer_id)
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
