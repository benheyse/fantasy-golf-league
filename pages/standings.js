import { seasonStandings } from '../data.js';
import { num, table, tiedRanks } from '../ui.js';

export default async function standings({ year }) {
  const rows = await seasonStandings(year);
  const rank = tiedRanks(rows);
  return [table(`${year} season standings`, [
    { label: 'Rank', get: rank, type: 'rank' },
    { label: 'Team', get: (r) => r.member, type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
    { label: 'Wins', get: (r) => num(r.wins) },
    { label: 'Missed', get: (r) => num(r.missed) },
    { label: 'Cut bonus', get: (r) => num(r.made_cut_bonus) },
    { label: 'Winner bonus', get: (r) => num(r.winner_bonus) },
    { label: 'Other bonus', get: (r) => num(r.other_bonus) },
  ], rows)];
}
