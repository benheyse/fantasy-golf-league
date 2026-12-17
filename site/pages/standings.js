import { seasonStandings, seasonResults, seasonPayouts, schedule, movement } from '../data.js';
import { num, date, table, tiedRanks, moveColumn, moveMark, el } from '../ui.js';
import { openSheet, emptyNote, panelTabs, pillTabs, statTiles, statCards, summaryCards } from '../sheet.js';
import config from '../config.js';

export default async function standings({ year }) {
  const [rows, results, events] = await Promise.all([seasonStandings(year), seasonResults(year), schedule(year)]);
  // Before the first event every team has 0 points; show a message, not a table of ties.
  if (!results.length) return [el('p', { className: 'message' }, 'No results yet.')];
  const payouts = rows.length ? await seasonPayouts(rows[0].season_id) : [];
  const change = movement(results);
  const playoff = config.seasons[year]?.playoffLine;
  const rank = tiedRanks(rows);
  const badges = majorBadges(results);
  const winners = new Map(events.map((e) => [e.id, e.winner?.name]));
  const open = (r) => openSheet({
    title: [r.member, ...(badges.get(r.member_id) ?? []).map((b) => b.cloneNode())],
    tabs: profile(r, {
      rank: rank(r), move: change[r.member], winners,
      mine: results.filter((e) => e.member_id === r.member_id),
      money: payouts.filter((p) => p.member_id === r.member_id),
    }),
  });
  return [table('Season Standings', [
    { label: 'Pos', get: rank, type: 'rank' },
    moveColumn(change),
    { label: 'Player', get: (r) => [r.member, ...(badges.get(r.member_id) ?? [])], type: 'text' },
    { label: 'Points', get: (r) => num(r.points), type: 'total' },
  ], rows, { onOpen: open, line: [config.seasons[year]?.profileTip, playoff?.show ? playoff : null] })];
}

// Logo badges for teams that won a major (config.majorBadges), keyed by member_id.
function majorBadges(results) {
  const out = new Map();
  for (const h of results) {
    const logo = h.finish === 1 && config.majorBadges?.[h.event_name];
    if (!logo) continue;
    const { file, large } = typeof logo === 'string' ? { file: logo } : logo;
    const badge = el('img', { className: large ? 'major-badge large' : 'major-badge', src: `../assets/${file}`, alt: `${h.event_name} winner` });
    out.set(h.member_id, [...(out.get(h.member_id) ?? []), badge]);
  }
  return out;
}

const dollars = (amount) => `$${num(amount)}`;

// The player panel's three tabs: Overview, Results and Bonus.
// mine: this team's result in each event. money: its prizes. winners: event id -> golfer who won it.
function profile(r, { rank, move, winners, mine, money }) {
  const earned = dollars(money.reduce((sum, p) => sum + Number(p.amount), 0));
  const missed = mine.filter((e) => e.missed);
  const wins = mine.filter((e) => e.finish === 1);
  const top10 = mine.filter((e) => !e.missed && e.finish <= 10);
  const winner = mine.filter((e) => Number(e.winner_bonus) > 0);
  const sixes = mine.filter((e) => Number(e.made_cut_bonus) > 0);

  const event = { label: 'Event', get: (e) => e.event_name, type: 'text' };
  const played = { label: 'Date', get: (e) => date(e.end_date, e.end_date), type: 'text' };
  const points = { label: 'Points', get: (e) => num(e.total), type: 'total' };
  const bonus = (key) => ({ label: 'Points', get: (e) => plus(e[key]), type: 'total' });

  const tabs = panelTabs('Player profile', [
    { name: 'Overview', content: [
      statTiles([
        { value: rank, label: `Points: ${num(r.points)}` },
        { value: moveMark(move), label: 'Last event' },
        { value: earned, label: 'Earnings' },
      ]),
      statCards([
        { title: 'Results', onOpen: () => tabs.pick('Results'), stats: [
          { icon: 'trophy', value: num(wins.length), unit: 'Wins' },
          { icon: 'medal', value: num(top10.length), unit: 'Top 10s' },
          { icon: 'missed', value: num(missed.length), unit: 'Missed' },
        ] },
        { title: 'Bonus', onOpen: () => tabs.pick('Bonus'), stats: [
          { icon: 'plus', value: num(Number(r.winner_bonus) + Number(r.made_cut_bonus)), unit: 'Total points' },
          { icon: 'trophy', value: num(r.winner_bonus), unit: 'Winner points' },
          { icon: 'check', value: num(r.made_cut_bonus), unit: '6/6 points' },
        ] },
      ]),
    ] },
    { name: 'Results', content: [
      summaryCards([
        { title: 'Starts', stats: [[num(mine.length - missed.length), 'Events'], [num(missed.length), 'Missed']] },
        { title: 'Earnings', stats: [[earned, 'Total']] },
      ]),
      pillTabs('Results lists', [
        { name: 'Money', content: list('Prize money', money.map(prize), [
          { label: 'Pos', get: (p) => p.place, type: 'rank' },
          { label: 'Event', get: (p) => p.name, type: 'text' },
          { label: 'Earnings', get: (p) => p.amount, type: 'total' },
        ], 'No prize money yet this season.', earned) },
        { name: 'Wins', content: list('Wins', wins, [played, event, points], 'No event wins yet this season.') },
        { name: 'Top 10s', content: list('Top 10 finishes', top10, [
          { label: 'Pos', get: (e) => `${e.is_tied ? 'T' : ''}${e.finish}`, type: 'rank' }, event, points,
        ], 'No top 10s yet this season.') },
        { name: 'Missed', content: list('Missed events', missed, [event, { ...played, type: 'total' }], 'No missed events this season.') },
      ]),
    ] },
    { name: 'Bonus', content: [
      summaryCards([
        { title: 'Winner', stats: [[num(winner.length), 'Events'], [plus(r.winner_bonus), 'Points']] },
        { title: '6/6', stats: [[num(sixes.length), 'Events'], [plus(r.made_cut_bonus), 'Points']] },
      ]),
      pillTabs('Bonus lists', [
        { name: 'Winner bonus', content: list('Winner bonus', winner, [
          event, { label: 'Winner', get: (e) => winners.get(e.event_id) ?? '–', type: 'text' }, bonus('winner_bonus'),
        ], 'No winner bonuses yet this season.', plus(r.winner_bonus)) },
        { name: '6/6 bonus', content: list('6/6 bonus', sixes, [event, bonus('made_cut_bonus')],
          'No 6/6 bonuses yet this season.', plus(r.made_cut_bonus)) },
      ]),
    ] },
  ]);
  return tabs;
}

// "+3"; a plain 0 when there is none.
const plus = (points) => (Number(points) > 0 ? `+${num(points)}` : num(points));

// A prize's reason is "Masters - 1st". Prizes without a place ("BMW - winners bracket")
// show a dash under Pos and their full words under Event.
// "Seg 1" reads as "Segment 1" and "Final" as "Playoffs".
function prize({ reason, amount }) {
  const [, name, place] = reason.match(/^(.*) - (\d+(?:st|nd|rd|th))$/) ?? [];
  const words = (name ?? reason.replace(' - ', ' · ')).replace(/^Seg (\d+)/, 'Segment $1').replace(/^Final\b/, 'Playoffs');
  return { place: place ?? '–', name: words, amount: dollars(amount) };
}

// One pill's table (the title is for screen readers), or a short message when empty.
function list(title, rows, columns, none, total) {
  if (!rows.length) return emptyNote(none);
  return table(title, columns, rows, { total: total && { label: 'Total', value: total },
    styles: { caption: 'sr-only', cell: 't-sheet-cell', total: 't-detail-total' } });
}
