import { seasonStandings, seasonResults, seasonHighlights, seasonPayouts, movement } from '../data.js';
import { num, date, table, tiedRanks, moveColumn, el } from '../ui.js';
import { openSheet, detailList, emptyNote, statCards, sheetTabs } from '../sheet.js';
import config from '../config.js';

export default async function standings({ year }) {
  const [rows, results, highlights] = await Promise.all([seasonStandings(year), seasonResults(year), seasonHighlights(year)]);
  // Before the first event every team has 0 points; show a message, not a table of ties.
  if (!results.length) return [el('p', { className: 'message' }, 'No results yet.')];
  const payouts = rows.length ? await seasonPayouts(rows[0].season_id) : [];
  const change = movement(results);
  const playoff = config.seasons[year]?.playoffLine;
  const rank = tiedRanks(rows);
  const badges = majorBadges(highlights);
  // The player panel: headline stats, two bonus cards, then tabs with the details.
  const open = (r) => {
    const mine = highlights.filter((h) => h.member_id === r.member_id);
    const money = payouts.filter((p) => p.member_id === r.member_id);
    const earned = money.reduce((sum, p) => sum + Number(p.amount), 0);
    const wins = mine.filter((h) => h.finish === 1);
    const bonus = (key, none) => list(mine.filter((h) => Number(h[key]) > 0).map((h) => [h.event_name, `+${num(h[key])}`]),
      `+${num(r[key])}`, none);
    const tabs = sheetTabs(`${year} season details`, [
      { name: 'Money', content: list(money.map((p) => [p.reason.replace(' - ', ' · '), dollars(p.amount)]), dollars(earned),
        'No prize money yet this season.') },
      { name: '6/6 bonus', content: bonus('made_cut_bonus', 'No 6/6 bonuses yet this season.') },
      { name: 'Winner bonus', content: bonus('winner_bonus', 'No winner bonuses yet this season.') },
      { name: 'Wins', content: list(wins.map((h) => [h.event_name, date(h.end_date, h.end_date)]), num(wins.length),
        'No event wins yet this season.') },
    ]);
    openSheet({
      title: [r.member, ...(badges.get(r.member_id) ?? []).map((b) => b.cloneNode())],
      stats: [['Pos', rank(r)], ['Pts', num(r.points)], ['Wins', num(r.wins)], ['Missed', num(r.missed)], ['Earned', dollars(earned)]],
      content: [
        statCards([
          { title: '6/6 bonus', value: num(r.made_cut_bonus), unit: 'Points', onOpen: () => tabs.pick(1) },
          { title: 'Winner bonus', value: num(r.winner_bonus), unit: 'Points', onOpen: () => tabs.pick(2) },
        ]),
        tabs.node,
      ],
    });
  };
  return [table('Season Standings', [
    { label: 'Pos', get: rank, type: 'rank' },
    moveColumn(change),
    { label: 'Player', get: (r) => [r.member, ...(badges.get(r.member_id) ?? [])], type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
  ], rows, { onOpen: open, line: playoff?.show ? playoff : null })];
}

// Logo badges for teams that won a major (config.majorBadges), keyed by member_id.
function majorBadges(highlights) {
  const out = new Map();
  for (const h of highlights) {
    const logo = h.finish === 1 && config.majorBadges?.[h.event_name];
    if (!logo) continue;
    const { file, large } = typeof logo === 'string' ? { file: logo } : logo;
    const badge = el('img', { className: large ? 'major-badge large' : 'major-badge', src: `../assets/${file}`, alt: `${h.event_name} winner` });
    out.set(h.member_id, [...(out.get(h.member_id) ?? []), badge]);
  }
  return out;
}

const dollars = (amount) => `$${num(amount)}`;

// One tab's list with its Total row, or a short message when empty.
function list(items, total, none) {
  return items.length ? detailList(null, items, total) : emptyNote(none);
}
