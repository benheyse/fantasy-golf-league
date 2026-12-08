import { segmentStandings, seasonResults, movement } from '../data.js';
import config from '../config.js';
import { num, pills, table, tiedRanks, el, moveColumn } from '../ui.js';

export default async function segments({ year, id, go }) {
  const [all, results] = await Promise.all([segmentStandings(year), seasonResults(year)]);
  const list = [...new Set(all.map((r) => r.segment))];
  if (!list.length) return [el('p', { className: 'message' }, 'No results yet.')];
  const segment = list.find((s) => String(s) === id) ?? list.at(-1);
  const rows = all.filter((r) => r.segment === segment);
  const rank = tiedRanks(rows);
  const change = movement(results.filter((r) => r.segment === segment));
  return [
    pills('Segment', list.map((s) => [s, `Segment ${s}`]), segment, (v) => go('segments', v)),
    table(`Segment ${segment} standings`, [
      { label: 'Pos', get: rank, type: 'rank' },
      moveColumn(change),
      { label: 'Player', get: (r) => r.member, type: 'text' },
      { label: 'Points', get: (r) => num(r.points), type: 'total' },
      { label: 'Wins', get: (r) => num(r.wins) },
      { label: 'Missed', get: (r) => (Number(r.missed) ? num(r.missed) : '–') },
    ], rows, { line: config.seasons[year]?.paidLine }),
  ];
}
