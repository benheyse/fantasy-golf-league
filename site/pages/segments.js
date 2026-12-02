import { segmentStandings } from '../data.js';
import { num, picker, table, tiedRanks, el } from '../ui.js';

export default async function segments({ year, id, go }) {
  const all = await segmentStandings(year);
  const list = [...new Set(all.map((r) => r.segment))];
  if (!list.length) return [el('p', { className: 'message' }, 'No results yet.')];
  const segment = list.find((s) => String(s) === id) ?? list.at(-1);
  const rows = all.filter((r) => r.segment === segment);
  const rank = tiedRanks(rows);
  return [
    picker('Segment', list.map((s) => [s, `Segment ${s}`]), segment, (v) => go('segments', v)),
    table(`Segment ${segment} standings`, [
      { label: 'Rank', get: rank, type: 'rank' },
      { label: 'Team', get: (r) => r.member, type: 'text' },
      { label: 'Points', get: (r) => num(r.points), type: 'total' },
      { label: 'Wins', get: (r) => num(r.wins) },
      { label: 'Missed', get: (r) => num(r.missed) },
    ], rows),
  ];
}
