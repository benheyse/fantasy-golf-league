import { seasonStandings, seasonResults, movement } from '../data.js';
import { num, table, tiedRanks, moveColumn } from '../ui.js';
import { openSheet, detailList } from '../sheet.js';
import config from '../config.js';

export default async function standings({ year }) {
  const [rows, results] = await Promise.all([seasonStandings(year), seasonResults(year)]);
  const change = movement(results);
  const playoff = config.seasons[year]?.playoffLine;
  const rank = tiedRanks(rows);
  const open = (r) => openSheet({
    title: r.member,
    stats: [['Pos', rank(r)], ['Pts', num(r.points)], ['Wins', num(r.wins)]],
    content: [detailList(`${year} season`, [
      ['Missed weeks', num(r.missed)],
      ['Cut bonus', num(r.made_cut_bonus)],
      ['Winner bonus', num(r.winner_bonus)],
    ])],
  });
  return [table(`${year} season standings`, [
    { label: 'Pos', get: rank, type: 'rank' },
    moveColumn(change),
    { label: 'Player', get: (r) => r.member, type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
  ], rows, { onOpen: open, line: playoff?.show ? playoff : null })];
}
