import { seasonStandings, seasonResults, seasonPayouts, schedule, movement, teamLineups, manualEntries, draftStyles } from '../data.js';
import { num, date, table, tiedRanks, moveColumn, el } from '../ui.js';
import { openSheet, emptyNote, labeledPicker, panelTabs, pillTabs, statTiles, statCards, summaryCards, cardGroup, scaleCard, verdictCards, highlightCard, cardNote } from '../sheet.js';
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
      rank: rank(r), winners, year,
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

// The player panel's five tabs: Overview, Results, Bonus, Lineups and Stats.
// mine: this team's result in each event. money: its prizes. winners: event id -> golfer who won it.
function profile(r, { rank, winners, year, mine, money }) {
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

  const lineupsBox = el('div', {}, emptyNote('Loading lineups…'));
  const statsBox = el('div', {}, emptyNote('Loading stats…'));
  // Lineups load once, the first time they're needed: opening Lineups or Stats, or tapping an event in a list.
  let loading = null;
  const loadLineups = () => (loading ??= Promise.all([teamLineups(year, r.member), manualEntries(r.member_id), draftStyles(year)])
    .then(([rows, manual, styles]) => {
      const built = lineups(rows, mine, new Set(manual.map((m) => m.event_id)), styles, r.member_id);
      lineupsBox.replaceChildren(...built.content);
      statsBox.replaceChildren(...built.stats);
      return built;
    })
    .catch(() => {
      loading = null;
      lineupsBox.replaceChildren(emptyNote("We can't load lineups right now."));
      statsBox.replaceChildren(emptyNote("We can't load stats right now."));
      return null;
    }));
  // Tapping an event row in Results or Bonus opens the Lineups tab on that event.
  const counted = new Set(mine.map((e) => e.event_id));
  const toLineup = { canOpen: (e) => counted.has(e.event_id),
    onOpen: (e) => { tabs.pick('Lineups'); loadLineups().then((built) => built?.select(e.event_id)); } };
  const tabs = panelTabs('Player profile', [
    { name: 'Overview', content: [
      statTiles([
        { value: rank, label: 'Position' },
        { value: num(r.points), label: 'Points' },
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
        ], 'No prize money yet this season.', earned, toLineup) },
        { name: 'Wins', content: list('Wins', wins, [played, event, points], 'No event wins yet this season.', null, toLineup) },
        { name: 'Top 10s', content: list('Top 10 finishes', top10, [
          { label: 'Pos', get: (e) => `${e.is_tied ? 'T' : ''}${e.finish}`, type: 'rank' }, event, points,
        ], 'No top 10s yet this season.', null, toLineup) },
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
        ], 'No winner bonuses yet this season.', plus(r.winner_bonus), toLineup) },
        { name: '6/6 bonus', content: list('6/6 bonus', sixes, [event, bonus('made_cut_bonus')],
          'No 6/6 bonuses yet this season.', plus(r.made_cut_bonus), toLineup) },
      ]),
    ] },
    { name: 'Lineups', content: lineupsBox },
    { name: 'Stats', content: statsBox },
  ]);
  for (const b of tabs.bar.children) if (['Lineups', 'Stats'].includes(b.textContent)) b.addEventListener('click', loadLineups);
  return tabs;
}

// Draft Style on the Stats tab: does this team pick golfers few others have, and did it pay off?
// The definitions live in the draft_styles view; the note below repeats them in words.
// The league says "low owned", "chalk" and "Chalky" for what the view calls rare, popular and Crowd Favorite.
// everyone: all teams' rows, to name who is at each end of the line.
function draftStyleCards(s, everyone) {
  const tone = { 'Paid off': 'good', Backfired: 'bad' };
  const verdict = (title, result, points) => {
    const n = Number(points);
    const note = n === 0 ? ['Same as', 'the league'] : [`${Math.abs(n).toFixed(1)} DK pts`, `${n < 0 ? 'worse' : 'better'} per pick`];
    return result ? { title, verdict: result, tone: tone[result] ?? '', note } : { title, verdict: '–', tone: '', note: ['No picks yet'] };
  };
  // The left end is the league's highest share of low-owned picks, the right end its lowest.
  const [low, high] = [Number(s.league_low_share), Number(s.league_high_share)];
  const position = high > low ? (100 * (high - Number(s.rare_share))) / (high - low) : 50;
  const holder = (share) => {
    const names = everyone.filter((o) => Number(o.rare_share) === share).map((o) => o.member);
    // The % is black and the name gray, so the number stands out.
    return [el('span', { className: 'stat-value' }, `${Math.round(share)}%`), names.length === 1 ? names[0] : `${names.length} tied`];
  };
  const best = s.best_rare_pick;
  return cardGroup('Draft Style', [
    scaleCard({ value: s.style === 'Crowd Favorite' ? 'Chalky' : s.style, note: `${Math.round(s.rare_share)}% of picks were low owned`, position, 
      ends: [['Low owned', [holder(high)[0], ' ', holder(high)[1]]], ['Chalk', [holder(low)[1], ' ', holder(low)[0]]]] }),
    verdictCards([verdict('Low-owned picks', s.rare_result, s.rare_vs_league), verdict('Chalk picks', s.popular_result, s.popular_vs_league)]),
    statTiles([{ value: num(s.golfers_used), label: 'Golfers used' }, { value: num(s.solo_picks), label: 'Solo picks' }]),
    ...(best ? [highlightCard({ label: 'Best low-owned pick', name: best.golfer,
      detail: `${best.event} · ${best.teams === 1 ? 'Only team to pick him' : `On ${best.teams} teams`}`, value: num(best.points), unit: 'DK pts' })] : []),
    cardNote(['Low owned: on 3 or fewer teams. Chalk: 25% or more.']),
  ], { line: true });
}

// The Lineups tab (one event's golfers, picked from a list) and the Stats tab (the two most-picked golfers, then Draft Style).
// rows: this team's lineups. mine: its events that count, oldest first. manual: event ids typed in by the owner.
// styles: every team's row from draft_styles. memberId: this team.
// Returns { content, stats, select }; select(eventId) shows that event's lineup.
function lineups(rows, mine, manual, styles, memberId) {
  const style = styles.find((s) => s.member_id === memberId);
  const counted = new Set(mine.map((e) => e.event_id));
  const used = rows.filter((g) => counted.has(g.event_id));
  if (!used.length) return { content: [emptyNote('No lineups yet this season.')], stats: [emptyNote('No stats yet this season.')], select: () => {} };
  // Picks and average DK points per golfer. Ties go to the higher average.
  const golfers = new Map();
  for (const g of used) {
    const t = golfers.get(g.golfer_name) ?? { name: g.golfer_name, picks: 0, points: 0 };
    t.picks += 1;
    t.points += Number(g.dk_points);
    golfers.set(g.golfer_name, t);
  }
  const top = [...golfers.values()].sort((a, b) => b.picks - a.picks || b.points / b.picks - a.points / a.picks).slice(0, 2);
  const box = el('div');
  const finish = el('p', { className: 'lineup-finish t-small' });
  const manualBadge = el('span', { className: 'badge lineup-badge manual-badge t-tag' }, 'Manual');
  const heading = el('h3', { className: 't-sheet-heading' });
  const show = (id) => {
    const event = mine.find((e) => String(e.event_id) === String(id));
    // Under a golfer who withdrew: their substitute's row, or a W/D credit row.
    const six = used.filter((g) => g.event_id === event.event_id).flatMap((g) => {
      if (g.replaced_by) return [g, { golfer_name: g.replaced_by, dk_points: g.replacement_points, drafted_pct: null, sub: true }];
      if (g.wd_points !== null) return [g, { golfer_name: 'W/D credit', dk_points: g.wd_points, drafted_pct: null, credit: true }];
      return [g];
    });
    // A missed week has no lineup and no finish.
    heading.replaceChildren(event.event_name, ...(manual.has(event.event_id) ? [manualBadge] : []));
    finish.textContent = `Finish: ${event.missed ? 'DQ' : `${event.is_tied ? 'T' : ''}${event.finish}`}`;
    if (!six.length) return box.replaceChildren(emptyNote('No Lineup Submitted'));
    box.replaceChildren(table(`${event.event_name} lineup`, [
      { label: 'Golfer', get: golferCell, type: 'text' },
      { label: 'Drafted', get: (g) => (g.drafted_pct === null ? '–' : `${Math.round(g.drafted_pct)}%`) },
      { label: 'DK pts', get: (g) => (g.credit ? `+${num(g.dk_points)}` : num(g.dk_points)), type: 'total' },
    ], six, { rowClass: (g) => (withdrew(g) ? 'wd' : g.credit ? 'credit' : ''),
      // The column's sum: DK score plus W/D points (the Adjusted score on Events).
      total: { label: 'DK points', value: num(event.adjusted_score) },
      styles: { caption: 'sr-only', cell: 't-sheet-cell', total: 't-detail-total' } }));
  };
  const first = mine[0].event_id;
  // Oldest first; the season's first event starts selected.
  const choose = labeledPicker('Event', mine.map((e) => [e.event_id, e.event_name]),
    first, show);
  show(first);
  // The event list, then the event's name (and a Manual badge if the owner typed it in) and the finish, then the lineup.
  const content = [choose.node, el('div', { className: 'lineup-title' }, heading, finish), box];
  const stats = [
    cardGroup('Most Drafted', [
      summaryCards(top.map((t) => ({ title: t.name, stats: [[num(t.picks), 'Picks'], [num(Math.round((t.points / t.picks) * 10) / 10), 'Avg DK pts']] }))),
    ]),
    ...(style ? [draftStyleCards(style, styles)] : []),
  ];
  const select = (id) => { choose.set(id); show(id); };
  return { content, stats, select };
}

const withdrew = (g) => !g.sub && !g.credit && (Boolean(g.replaced_by) || g.wd_points !== null);

// A golfer's name. The tournament winner gets a green Winner badge; a substitute a blue Sub badge.
// A golfer who withdrew keeps their row (red, with their own DK points); the row under it is the
// substitute or the W/D credit (blue).
function golferCell(g) {
  const badge = g.sub ? 'Sub' : g.won_tournament ? 'Winner' : null;
  return [g.golfer_name, ...(badge ? [el('span', { className: `badge lineup-badge t-tag${g.sub ? ' sub-badge' : ''}` }, badge)] : [])];
}

// "+3"; a plain 0 when there is none.
const plus = (points) => (Number(points) > 0 ? `+${num(points)}` : num(points));

// A prize's reason is "Masters - 1st". Prizes without a place ("BMW - winners bracket")
// show a dash under Pos and their full words under Event.
// "Seg 1" reads as "Segment 1" and "Final" as "Playoffs".
function prize({ reason, amount, event_id }) {
  const [, name, place] = reason.match(/^(.*) - (\d+(?:st|nd|rd|th))$/) ?? [];
  const words = (name ?? reason.replace(' - ', ' · ')).replace(/^Seg (\d+)/, 'Segment $1').replace(/^Final\b/, 'Playoffs');
  return { place: place ?? '–', name: words, amount: dollars(amount), event_id }; // event_id: null for non-event prizes
}

// One pill's table (the title is for screen readers), or a short message when empty.
// open: { onOpen, canOpen } makes rows tappable (an event row opens its lineup).
function list(title, rows, columns, none, total, open = {}) {
  if (!rows.length) return emptyNote(none);
  return table(title, columns, rows, { ...open, total: total && { label: 'Total', value: total },
    styles: { caption: 'sr-only', cell: 't-sheet-cell', total: 't-detail-total' } });
}
