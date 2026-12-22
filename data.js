// The only file that talks to Supabase. It only reads.
import config from './config.js';

const PAGE = 1000; // the most rows Supabase returns at once

async function read(view, filters, order) {
  const rows = [];
  for (;;) {
    const query = new URLSearchParams({ select: '*', ...filters, order, limit: PAGE, offset: rows.length });
    const response = await fetch(`${config.supabaseUrl}/rest/v1/${view}?${query}`, {
      headers: { apikey: config.supabaseKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Supabase returned ${response.status} for ${view}`);
    const page = await response.json();
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

// 'upcoming', 'active' or 'complete' (the owner changes it in the database when a season ends).
export const seasonStatus = async (year) =>
  (await read('seasons', { year: `eq.${year}`, select: 'status' }, 'year'))[0]?.status;
export const seasonStandings = (year) =>
  read('season_standings', { year: `eq.${year}` }, 'rank,member');
export const segmentStandings = (year) =>
  read('segment_standings', { year: `eq.${year}` }, 'segment,rank,member');
export const schedule = (year) =>
  read('schedule', { year: `eq.${year}`, status: 'eq.final', select: '*,winner:golfers(name)' }, 'week');
// Every event of a season, posted or not: dates, type and points chart only, no results.
export const fullSchedule = (year) =>
  read('rpc/season_schedule', { p_year: year }, 'week');
// Prizes the owner plans to pay. A blank amount means not decided yet.
export const plannedPrizes = (year) =>
  read('planned_prizes', { select: 'event_id,segment,place,amount,season:seasons!inner(year)', 'season.year': `eq.${year}` }, 'place');
export const eventResults = (eventId) =>
  read('event_results', { event_id: `eq.${eventId}`, status: 'eq.final' }, 'finish.asc.nullslast,member');

// Every team's result in every final event that counts: for working out movement and for
// the player panel. Only events that count, so the panel's lists add up to the standings.
export const seasonResults = (year) =>
  read('event_results', { year: `eq.${year}`, status: 'eq.final', counts: 'is.true',
    select: 'event_id,event_name,start_date,end_date,segment,member,member_id,finish,is_tied,missed,dk_score,adjusted_score,made_cut_bonus,winner_bonus,total' },
    'start_date,event_id,member');

// One team's six golfers in every published event of a season.
export const teamLineups = (year, member) =>
  read('lineups', { year: `eq.${year}`, member: `eq.${member}`, status: 'eq.final' }, 'event_id,dk_points.desc');

// How every team drafted over a season: low-owned and chalk picks, and how they did. One row per team with a lineup.
export const draftStyles = (year) =>
  read('draft_styles', { year: `eq.${year}` }, 'member');

// Events where this team's lineup was typed in by the owner (not sent through DraftKings).
export const manualEntries = (memberId) =>
  read('entries', { member_id: `eq.${memberId}`, dk_entry_id: 'eq.manual', select: 'event_id' }, 'event_id');

// Prize money won in a season, one row per prize.
export const seasonPayouts = (seasonId) =>
  read('payouts', { season_id: `eq.${seasonId}`, select: 'member_id,event_id,amount,reason,won_on' }, 'won_on,id');

// Places each team moved since the last event: { member: +2 } means up two.
// Ranks ties the same way the standings do (equal points share a place).
export function movement(results) {
  const events = [...new Set(results.map((r) => r.event_id))];
  if (events.length < 2) return {};
  const last = events.at(-1);
  const rankBy = (rows) => {
    const totals = {};
    for (const r of rows) totals[r.member] = (totals[r.member] ?? 0) + Number(r.total);
    const list = Object.entries(totals).map(([m, t]) => [m, Math.round(t * 100) / 100]);
    return Object.fromEntries(list.map(([m, t]) => [m, 1 + list.filter(([, o]) => o > t).length]));
  };
  const now = rankBy(results);
  const before = rankBy(results.filter((r) => r.event_id !== last));
  return Object.fromEntries(Object.keys(now).map((m) => [m, before[m] - now[m]]));
}
