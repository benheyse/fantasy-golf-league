import { seasonStandings, seasonResults, seasonHighlights, seasonPayouts, movement } from '../data.js';
import { num, date, table, tiedRanks, moveColumn } from '../ui.js';
import { openSheet, detailList, sheetTabs } from '../sheet.js';
import config from '../config.js';

export default async function standings({ year }) {
  const [rows, results, highlights] = await Promise.all([seasonStandings(year), seasonResults(year), seasonHighlights(year)]);
  const payouts = rows.length ? await seasonPayouts(rows[0].season_id) : [];
  const change = movement(results);
  const playoff = config.seasons[year]?.playoffLine;
  const rank = tiedRanks(rows);
  const open = (r) => {
    const mine = highlights.filter((h) => h.member_id === r.member_id);
    const money = payouts.filter((p) => p.member_id === r.member_id);
    const earned = money.reduce((sum, p) => sum + Number(p.amount), 0);
    const wins = mine.filter((h) => h.finish === 1);
    const bonus = (key) => {
      const got = mine.filter((h) => Number(h[key]) > 0);
      return list(got.map((h) => [h.event_name, `+${num(h[key])}`]), got.length && `${got.length} (+${num(r[key])})`);
    };
    openSheet({
      title: r.member,
      stats: [['Pos', rank(r)], ['Pts', num(r.points)], ['Wins', num(r.wins)], ['Earned', dollars(earned)], ['Missed', num(r.missed)]],
      content: [sheetTabs(`${year} season details`, [
        { name: 'Money', content: list(money.map((p) => [p.reason, dollars(p.amount)]), earned && dollars(earned)) },
        { name: '6/6 Bonus', content: bonus('made_cut_bonus') },
        { name: 'Winner Bonus', content: bonus('winner_bonus') },
        { name: 'Wins', content: list(wins.map((h) => [h.event_name, date(h.end_date, h.end_date)]), wins.length) },
      ])],
    });
  };
  return [table(`${year} season standings`, [
    { label: 'Pos', get: rank, type: 'rank' },
    moveColumn(change),
    { label: 'Player', get: (r) => r.member, type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
  ], rows, { onOpen: open, line: playoff?.show ? playoff : null })];
}

const dollars = (amount) => `$${num(amount)}`;

// One tab's list, with a Total row when given; "None yet" when empty.
function list(items, total) {
  if (!items.length) return detailList(null, [['None yet', '']]);
  return detailList(null, total ? [...items, ['Total', total]] : items);
}
