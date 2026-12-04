import { seasonStandings } from '../data.js';
import { num, table, tiedRanks } from '../ui.js';
import { openSheet, detailList } from '../sheet.js';

export default async function standings({ year }) {
  const rows = await seasonStandings(year);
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
    { label: 'Rank', get: rank, type: 'rank' },
    { label: 'Team', get: (r) => r.member, type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
    { label: 'Wins', get: (r) => num(r.wins) },
  ], rows, { onOpen: open })];
}
