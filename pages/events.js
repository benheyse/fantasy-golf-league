import { schedule, eventResults } from '../data.js';
import { date, el, num, picker, table } from '../ui.js';

export default async function events({ year, id, go }) {
  const list = await schedule(year);
  if (!list.length) return [el('p', { className: 'message' }, 'No results yet.')];
  const event = list.find((e) => String(e.id) === id) ?? list.at(-1);
  const rows = await eventResults(event.id);
  const score = (key) => (r) => (r.missed ? '–' : num(r[key]));
  const parts = [date(event.start_date, event.end_date)];
  if (event.segment !== null) parts.push(`Segment ${event.segment}`);
  if (!event.counts) parts.push('Does not count toward the season');
  return [
    picker('Event', list.map((e) => [e.id, `${e.week}. ${e.name}`]), event.id, (v) => go('events', v)),
    el('p', { className: 'detail' }, parts.join(' · ')),
    table(`${event.name} results`, [
      { label: 'Finish', get: (r) => (r.missed ? '–' : `${r.is_tied ? 'T' : ''}${r.finish}`), type: 'rank' },
      { label: 'Team', get: (r) => r.member + (r.missed ? ' (missed)' : ''), type: 'text' },
      { label: 'DK score', get: score('dk_score') },
      { label: 'WD points', get: score('wd_points') },
      { label: 'Adjusted', get: score('adjusted_score') },
      { label: 'League points', get: score('finish_points') },
      { label: 'Cut bonus', get: score('made_cut_bonus') },
      { label: 'Winner bonus', get: score('winner_bonus') },
      { label: 'Other bonus', get: score('other_bonus') },
      { label: 'Total', get: (r) => num(r.total), type: 'total' },
    ], rows, (r) => (r.missed ? 'missed' : '')),
  ];
}
