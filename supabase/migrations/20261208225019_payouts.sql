-- Prize money actually won. One row per prize per person (a split prize = one row each).
-- Typed in from the owner's answers; nothing here is calculated from points.
create table public.payouts (
  id bigint generated always as identity primary key,
  season_id bigint not null,
  member_id bigint not null,
  amount numeric(10,2) not null check (amount > 0),
  -- event: one tournament. segment: segment finish. final: season finish.
  -- playoff: winners or losers bracket. side: anything else (e.g. Zurich worst lineup).
  kind text not null check (kind in ('event', 'segment', 'final', 'playoff', 'side')),
  reason text not null,          -- what it says on the site, e.g. "Masters - 1st"
  won_on date not null,
  event_id bigint references public.events on delete set null,
  segment int,
  foreign key (season_id, member_id) references public.season_members on delete cascade
);
create index on public.payouts (season_id, member_id);
create index on public.payouts (event_id);
revoke all on public.payouts from anon, authenticated;
grant all on public.payouts to service_role;
grant select on public.payouts to anon, authenticated;
alter table public.payouts enable row level security;
-- The owner chose to make prize money public, like the 2026 site.
create policy "Public can read" on public.payouts for select to anon, authenticated using (true);

-- Money won per person per season. Everyone in the season is listed, even with $0.
create view public.money_won with (security_invoker = true) as
select s.year, s.id season_id, m.id member_id, m.display_name member,
  rank() over (partition by s.id order by coalesce(sum(p.amount), 0) desc) rank,
  coalesce(sum(p.amount), 0) total,
  count(p.id) payouts
from public.seasons s
join public.season_members sm on sm.season_id = s.id
join public.members m on m.id = sm.member_id
left join public.payouts p on p.season_id = s.id and p.member_id = m.id
group by s.year, s.id, m.id, m.display_name;
grant select on public.money_won to anon, authenticated;
