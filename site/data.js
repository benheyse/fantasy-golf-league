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

export const seasonStandings = (year) =>
  read('season_standings', { year: `eq.${year}` }, 'rank,member');
export const segmentStandings = (year) =>
  read('segment_standings', { year: `eq.${year}` }, 'segment,rank,member');
export const schedule = (year) =>
  read('schedule', { year: `eq.${year}`, status: 'eq.final' }, 'week');
export const eventResults = (eventId) =>
  read('event_results', { event_id: `eq.${eventId}`, status: 'eq.final' }, 'finish.asc.nullslast,member');
