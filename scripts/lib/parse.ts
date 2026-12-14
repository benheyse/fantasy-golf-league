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

// ---- Season schedule sheet ----------------------------------------------------------
// Columns: Event #, Name, Date (start), Segment, Signature Event?, Points, Type, 1st..10th.
// Rows without an Event # are skipped (side contests, playoffs), except "Seg N ..." prize rows.
// Prize cell: a number = amount, TBD = not decided yet, blank = no prize.
export type ScheduleEvent = { num: number; name: string; start_date: string; end_date: string; segment: number;
  chart: string; cut_type: 'cut' | 'no_cut' | 'mini_cut'; signature: boolean };
export type PlannedPrize = { event?: string; segment?: number; place: number; amount: number | null };
export type Schedule = { events: ScheduleEvent[]; prizes: PlannedPrize[]; skipped: string[]; problems: string[] };

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (typeof v === 'number') return new Date(Date.UTC(1899, 11, 30) + v * 86400000); // Excel day number
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(v.slice(0, 10) + 'T00:00:00Z');
  return null;
}
export function cutType(v: unknown): ScheduleEvent['cut_type'] | null {
  const t = String(v ?? '').trim().toLowerCase();
  if (/^no[\s-]*cut/.test(t)) return 'no_cut';
  if (/^mini/.test(t)) return 'mini_cut';
  if (/^cut/.test(t)) return 'cut';
  return null;
}

export function parseSchedule(rows: unknown[][]): Schedule {
  const out: Schedule = { events: [], prizes: [], skipped: [], problems: [] };
  const head = (rows[0] ?? []).map(h => String(h ?? '').trim().toLowerCase());
  const col = (re: RegExp) => head.findIndex(h => re.test(h));
  const c = { num: col(/^event\s*#/), name: col(/^name$/), date: col(/^date$/), seg: col(/^segment$/),
    sig: col(/^signature/), pts: col(/^points?$|^pts$/), type: col(/^type$/) };
  const missing = Object.entries(c).filter(([k, i]) => i < 0 && !['sig', 'pts'].includes(k)).map(([k]) => k);
  if (missing.length) { out.problems.push(`Missing columns: ${missing.join(', ')}`); return out; }
  const places = head.flatMap((h, i) => { const m = h.match(/^(\d+)(st|nd|rd|th)$/); return m ? [{ i, place: +m[1] }] : []; });

  const prizesOf = (r: unknown[], label: string, where: { event?: string; segment?: number }) => {
    for (const { i, place } of places) {
      const v = r[i];
      if (v == null || v === '') continue;
      if (typeof v === 'number') out.prizes.push({ ...where, place, amount: v });
      else if (/^tbd$/i.test(String(v).trim())) out.prizes.push({ ...where, place, amount: null });
      else out.problems.push(`${label}: prize "${v}" is not a number or TBD`);
    }
  };

  for (const r of rows.slice(1)) {
    const name = String(r[c.name] ?? '').trim();
    const num = r[c.num];
    if (typeof num === 'number' || /^\d+$/.test(String(num ?? '').trim())) {
      const start = toDate(r[c.date]);
      const segment = Number(String(r[c.seg] ?? '').match(/\d+/)?.[0]);
      const type = cutType(r[c.type]);
      if (!name) { out.problems.push(`Event #${num}: no name`); continue; }
      if (!start) { out.problems.push(`${name}: date is missing or not a date`); continue; }
      if (!segment) out.problems.push(`${name}: segment is missing`);
      if (!type) out.problems.push(`${name}: type "${r[c.type] ?? ''}" must be Cut, No Cut or Mini Cut`);
      // Every tournament runs 4 days, so it ends 3 days after it starts.
      out.events.push({ num: Number(num), name, start_date: isoDay(start), end_date: isoDay(new Date(+start + 3 * 86400000)),
        segment, chart: String((c.pts >= 0 ? r[c.pts] : null) ?? '').trim() || 'Regular', cut_type: type ?? 'cut',
        signature: c.sig >= 0 && /^y/i.test(String(r[c.sig] ?? '').trim()) });
      prizesOf(r, name, { event: name });
    } else if (/^seg(ment)?\s*\d+/i.test(name)) {
      prizesOf(r, name, { segment: Number(name.match(/\d+/)![0]) });
    } else if (name) out.skipped.push(name);
  }

  const seen = new Set<string>();
  for (const e of out.events) {
    if (seen.has(e.name.toLowerCase())) out.problems.push(`${e.name} is listed twice`);
    seen.add(e.name.toLowerCase());
  }
  const byDate = [...out.events].sort((a, b) => a.start_date.localeCompare(b.start_date));
  byDate.forEach((e, i) => { if (e.num !== i + 1) out.problems.push(`${e.name}: Event # is ${e.num}, but by date it is ${i + 1}`); });
  if (!out.events.length) out.problems.push('No events found');
  return out;
}

// ---- Season members sheet --------------------------------------------------------------
// Columns: DraftKings username, Status (Committed / Maybe / Not returning / blank). Only Committed play.
export type MemberSheet = { committed: string[]; maybe: string[]; notReturning: string[]; notAsked: string[]; problems: string[] };

export function parseMembers(rows: unknown[][]): MemberSheet {
  const out: MemberSheet = { committed: [], maybe: [], notReturning: [], notAsked: [], problems: [] };
  const head = (rows[0] ?? []).map(h => String(h ?? '').trim().toLowerCase());
  const user = head.findIndex(h => /username/.test(h)), status = head.findIndex(h => /^status$/.test(h));
  if (user < 0 || status < 0) { out.problems.push('Missing columns: need "DraftKings username" and "Status"'); return out; }
  const seen = new Set<string>();
  rows.slice(1).forEach((r, i) => {
    const name = String(r[user] ?? '').trim(), st = String(r[status] ?? '').trim().toLowerCase();
    if (!name) { if (st) out.problems.push(`Row ${i + 2}: status "${r[status]}" has no username`); return; }
    if (seen.has(name.toLowerCase())) { out.problems.push(`${name} is listed twice`); return; }
    seen.add(name.toLowerCase());
    if (st === 'committed') out.committed.push(name);
    else if (st === 'maybe') out.maybe.push(name);
    else if (st === 'not returning') out.notReturning.push(name);
    else if (!st) out.notAsked.push(name);
    else out.problems.push(`${name}: status "${r[status]}" must be Committed, Maybe or Not returning`);
  });
  return out;
}
