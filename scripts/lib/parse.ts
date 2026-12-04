import { parse } from 'csv-parse/sync';

// CSV files say "35.48%". Excel stores the same thing as 0.3548.
function percent(v: string | undefined): number | null {
  const s = (v ?? '').trim();
  if (!s) return null;
  return s.endsWith('%') ? Number(s.slice(0, -1)) : Math.round(Number(s) * 10000) / 100;
}

// Turns Excel rows into CSV text, so both kinds of file go through the same checks.
export function rowsToCsv(rows: unknown[][]): string {
  return rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
}

export type Golfer = { name: string; drafted_pct: number | null; points: number };
export type Entry = { username: string; entry_id: string; rank: number | null; score: number; golfers: string[] };
export type Contest = { entries: Entry[]; golfers: Golfer[]; problems: string[]; noLineup: { username: string; score: number }[] };
// Typed in for someone who could not use DraftKings. Give points only for golfers missing from the file.
export type Manual = { username: string; replaces?: string; score?: number; golfers: { name: string; points?: number }[] };

// A DraftKings file is two tables side by side: teams on the left, golfers on the right.
export function parseContest(text: string): Contest {
  const rows: string[][] = parse(text, { bom: true, relax_column_count: true, skip_empty_lines: true });
  const head = (rows.shift() ?? []).map(h => h.trim());
  const col = (n: string) => {
    const i = head.indexOf(n);
    if (i < 0) throw new Error(`This is not a DraftKings contest file: no "${n}" column`);
    return i;
  };
  const c = { rank: col('Rank'), id: col('EntryId'), user: col('EntryName'), score: col('Points'),
    lineup: col('Lineup'), player: col('Player'), pct: col('%Drafted'), pts: col('FPTS') };
  const problems: string[] = [];
  const num = (v: string | undefined, what: string) => {
    const s = (v ?? '').trim();
    const n = Number(s);
    if (s === '' || !Number.isFinite(n)) { problems.push(`${what}: "${s}" is not a number`); return NaN; }
    return n;
  };
  const golfers = new Map<string, Golfer>();
  const entries: Entry[] = [];
  const noLineup: Contest['noLineup'] = [];
  for (const r of rows) {
    const name = (r[c.player] ?? '').trim();
    if (!name) continue;
    const g = { name, drafted_pct: percent(r[c.pct]), points: num(r[c.pts], name) };
    if (golfers.has(name)) problems.push(`${name} is listed twice`);
    golfers.set(name, g);
  }
  const seen = new Set<string>();
  for (const r of rows) {
    // DraftKings adds "(1/2)" when someone has more than one entry
    const username = (r[c.user] ?? '').trim().replace(/\s*\(\d+\/\d+\)$/, '');
    if (!username) continue;
    if (seen.has(username.toLowerCase())) problems.push(`${username} has more than one entry`);
    seen.add(username.toLowerCase());
    const picks = ` ${r[c.lineup] ?? ''}`.split(' G ').map(s => s.trim()).filter(s => s && s !== 'LOCKED');
    if (picks.length === 0) { // no lineup = missed week, unless it has a score
      const s = Number((r[c.score] ?? '').trim() || 0);
      if (s !== 0) noLineup.push({ username, score: s });
      continue;
    }
    const score = num(r[c.score], username);
    if (picks.length !== 6) problems.push(`${username} has ${picks.length} golfers, not 6`);
    if (new Set(picks).size !== picks.length) problems.push(`${username} has the same golfer twice`);
    const missing = picks.filter(p => !golfers.has(p));
    if (missing.length) problems.push(`${username}: no points listed for ${missing.join(', ')}`);
    else {
      const sum = picks.reduce((t, p) => t + golfers.get(p)!.points, 0);
      if (Math.abs(sum - score) > 0.01) problems.push(`${username}: golfers add up to ${sum}, but the score says ${score}`);
    }
    // Rank is only for show, and some files leave it blank
    const rank = (r[c.rank] ?? '').trim() === '' ? null : num(r[c.rank], username);
    entries.push({ username, entry_id: (r[c.id] ?? '').trim(), rank, score, golfers: picks });
  }
  if (!entries.length) problems.push('No teams found');
  return { entries, golfers: [...golfers.values()], problems, noLineup };
}

// Adds manual entries to the contest. The score is always the sum of the golfers.
export function addManual(c: Contest, manual: Manual[]): void {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  for (const m of manual) {
    if (c.entries.some(e => same(e.username, m.username))) { c.problems.push(`${m.username} is already in the file`); continue; }
    if (m.golfers.length !== 6 || new Set(m.golfers.map(g => g.name)).size !== 6) c.problems.push(`${m.username} needs 6 different golfers`);
    let score = 0;
    for (const g of m.golfers) {
      let known = c.golfers.find(k => k.name === g.name);
      if (!known) {
        if (g.points === undefined || !Number.isFinite(g.points)) { c.problems.push(`${m.username}: ${g.name} is not in the file, so points are needed`); continue; }
        known = { name: g.name, drafted_pct: null, points: g.points };
        c.golfers.push(known);
      } else if (g.points !== undefined && g.points !== known.points) c.problems.push(`${g.name}: you said ${g.points}, the file says ${known.points}`);
      score += known.points;
    }
    const row = c.noLineup.find(n => same(n.username, m.replaces ?? m.username));
    if (m.replaces && !row) c.problems.push(`No row named ${m.replaces} to replace`);
    for (const want of [m.score, row?.score]) if (want !== undefined && Math.abs(want - score) > 0.01) c.problems.push(`${m.username}: golfers add up to ${score}, not ${want}`);
    if (row) c.noLineup.splice(c.noLineup.indexOf(row), 1);
    c.entries.push({ username: m.username, entry_id: 'manual', rank: null, score, golfers: m.golfers.map(g => g.name) });
  }
  for (const n of c.noLineup) c.problems.push(`${n.username} has a score (${n.score}) but no lineup. Add a manual entry`);
}

// If we know some teams made 6 of 6 cuts, any team using only those golfers did too.
export function missedCutBonus(teams: { name: string; golfers: string[]; ticked: boolean }[]): string[] {
  const safe = new Set(teams.filter(t => t.ticked).flatMap(t => t.golfers));
  return teams.filter(t => !t.ticked && t.golfers.length === 6 && t.golfers.every(g => safe.has(g))).map(t => t.name);
}

// Withdrawal floor: 18% (cut week) or 27% (no-cut week) of the winner's DK points,
// rounded to the nearest 0.5. The credit is the floor minus the golfer's own points.
export function wdFloor(winnerPoints: number, hasCut: boolean, ownPoints: number) {
  const pct = hasCut ? 18 : 27;
  const target = Math.round(winnerPoints * pct / 100 * 2) / 2;
  return { pct, target, credit: Math.max(0, target - ownPoints) };
}
