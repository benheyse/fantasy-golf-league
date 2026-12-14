import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import readExcel from 'read-excel-file/node';
import { addManual, missedCutBonus, parseContest, parseMembers, parseSchedule, rowsToCsv, wdFloor } from './lib/parse.ts';

const HELP = `Commands (add --year and --event to all weekly ones):
  setup league/2026.json                 create a season
  members FILE.xlsx --year               set the season's members from the sheet (Status = Committed); creates
                                         the season if new and resizes the points charts. Safe to run again
                                         until the first event is loaded; then members are locked
  schedule FILE.xlsx --year              save the season's schedule and planned prizes (safe to run again)
  preview FILE  --year --event           check a file, save nothing
  save FILE     --year --event --start 2026-01-15 --end 2026-01-18 --segment 1
                [--chart Major] [--no-cut] [--no-count] [--replace]
                (event already on the schedule? dates, segment, chart and cut come from there)
                [--manual FILE.json]       lineups for people who could not use DraftKings
  winner "Golfer" --year --event         set the tournament winner
  cut team1 team2 --year --event         set the full list of 6-of-6 teams (none = clear)
  wd "Golfer" floor [--points WINNER_PTS]       qualified withdrawal: 18% (cut) or 27% (no cut) of the winner's
                                         DK points, rounded to 0.5, minus the golfer's own points.
                                         --points only if nobody drafted the winner
  wd "Golfer" unqualified                unqualified withdrawal: 0 points
  wd "Golfer" POINTS [--note]            type a credit yourself ("remove" undoes it)
  bonus TEAM POINTS --note "why"         one-off points or penalty
  replace TEAM "Withdrawn" "Substitute" [--note "why"]   substitute's DK points replace the withdrawn golfer's
                                         ("remove" undoes it). Nobody drafted the substitute? add
                                         --points SUB_PTS (and --new-golfer if never seen before)
  money TEAM AMOUNT "Reason" --year --date 2026-03-15 [--event "Masters" | --segment 1 | --kind final|playoff|side]
                                         record prize money won (a split prize = one line per person)
  money list --year | money remove ID    see or undo prize money
  show | publish | unpublish             --year --event
  alias "Bad ?ame" "Real Name"           fix a golfer's spelling
  username NEW EXISTING                  add another username for a member
  backup                                 save every table to backups/`;

const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: { year: { type: 'string' }, event: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' },
    segment: { type: 'string' }, chart: { type: 'string' }, note: { type: 'string' },
    'no-cut': { type: 'boolean' }, 'no-count': { type: 'boolean' }, replace: { type: 'boolean' }, manual: { type: 'string' },
    points: { type: 'string' }, 'new-golfer': { type: 'boolean' }, kind: { type: 'string' }, date: { type: 'string' } },
});
const [cmd, ...args] = positionals;
if (!cmd) { console.log(HELP); process.exit(0); }
const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) fail('Fill in SUPABASE_URL and SUPABASE_SECRET_KEY in the .env file first.');
const db = createClient(url!, key!, { auth: { persistSession: false } });

function fail(msg: string): never { console.error('STOP: ' + msg); process.exit(1); }
async function run<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await q;
  if (error) fail(error.message);
  return data as NonNullable<T>;
}
const need = (v: string | undefined, what: string) => v ?? fail(`Missing ${what}`);

async function getEvent() {
  const year = need(o.year, '--year'), name = need(o.event, '--event');
  const list: any[] = await run(db.from('schedule').select('*').eq('year', year)) as any[];
  return list.find(e => e.name.toLowerCase() === name.toLowerCase()) ?? fail(`No event called "${name}" in ${year}`);
}
async function getDraft() {
  const ev = await getEvent();
  if (ev.status === 'final') fail('This event is published. Run unpublish before changing it.');
  return ev;
}
async function findEntry(eventId: number, team: string) {
  const es: any[] = await run(db.from('entries').select('id, username, member:members(display_name)').eq('event_id', eventId)) as any[];
  const t = team.toLowerCase();
  return es.find(e => e.username.toLowerCase() === t || e.member.display_name.toLowerCase() === t) ?? fail(`No entry for "${team}"`);
}

async function show(ev: any) {
  const rs: any[] = await run(db.from('event_results').select('*').eq('event_id', ev.id)) as any[];
  rs.sort((a, b) => (a.finish ?? 999) - (b.finish ?? 999) || a.member.localeCompare(b.member));
  const w: any = ev.winner_golfer_id && await run(db.from('golfers').select('name').eq('id', ev.winner_golfer_id).single());
  console.log(`${ev.name} ${ev.year} | week ${ev.week} | ${ev.start_date} to ${ev.end_date} | segment ${ev.segment} | ${ev.status} | winner: ${w?.name ?? 'NOT SET'}`);
  console.table(rs.map(r => ({ Finish: r.missed ? 'missed' : (r.is_tied ? 'T' : '') + r.finish, Team: r.member, DK: r.dk_score,
    WD: r.wd_points, Adjusted: r.adjusted_score, Points: r.finish_points, Cut: r.made_cut_bonus, Winner: r.winner_bonus, Other: r.other_bonus, TOTAL: r.total })));
  const ls: any[] = await run(db.from('lineups').select('member, golfer_name').eq('event_id', ev.id)) as any[];
  const teams = rs.filter(r => !r.missed).map(r => ({ name: r.member, ticked: r.made_cut_bonus > 0,
    golfers: ls.filter(l => l.member === r.member).map(l => l.golfer_name) }));
  const odd = missedCutBonus(teams);
  if (odd.length) console.log(`CHECK: these teams should also have 6 of 6: ${odd.join(', ')}`);
}

async function load(file: string) {
  const raw = readFileSync(file);
  if (!raw.length) fail('This file is empty.');
  let text = raw.toString('utf8');
  if (file.toLowerCase().endsWith('.xlsx')) {
    const sheets: any = await readExcel(raw);
    // Newer versions return a list of sheets; older ones return the first sheet's rows.
    text = rowsToCsv(sheets[0]?.data ?? sheets);
  }
  let c;
  try { c = parseContest(text); } catch (e) { fail((e as Error).message); }
  const extra = o.manual ? readFileSync(o.manual, 'utf8') : '';
  addManual(c, extra ? JSON.parse(extra) : []);
  if (extra) { text += '\n\nMANUAL ENTRIES\n' + extra; console.log('Manual entries: ' + c.entries.filter(e => e.entry_id === 'manual').map(e => `${e.username} ${e.score}`).join(', ')); }
  const year = need(o.year, '--year');
  const members: any[] = await run(db.from('season_members').select('member:members(display_name, member_usernames(username)), season:seasons!inner(year)').eq('season.year', year)) as any[];
  if (!members.length) fail(`Season ${year} is not set up`);
  const known = new Set(members.flatMap(m => m.member.member_usernames.map((u: any) => u.username.toLowerCase())));
  const played = new Set(c.entries.map(e => e.username.toLowerCase()));
  for (const e of c.entries) if (!known.has(e.username.toLowerCase())) c.problems.push(`Unknown username: ${e.username}`);
  const missed = members.filter(m => !m.member.member_usernames.some((u: any) => played.has(u.username.toLowerCase()))).map(m => m.member.display_name);
  const names: any[] = await run(db.from('golfers').select('name').limit(5000)) as any[];
  const aliases: any[] = await run(db.from('golfer_aliases').select('alias').limit(5000)) as any[];
  const have = new Set([...names.map(n => n.name), ...aliases.map(a => a.alias)]);
  const fresh = c.golfers.map(g => g.name).filter(n => !have.has(n));
  for (const n of fresh) if (n.includes('?') || n.includes('�')) c.problems.push(`Broken golfer name: ${n} (fix with the alias command)`);
  console.log(`${c.entries.length} teams, ${c.golfers.length} golfers. No lineup: ${missed.join(', ') || 'nobody'}`);
  console.log(`New golfers (check spelling): ${fresh.join(', ') || 'none'}`);
  if (c.problems.length) { console.log('PROBLEMS:\n- ' + c.problems.join('\n- ')); process.exitCode = 1; }
  else console.log('All checks passed: every team has 6 golfers and every score adds up.');
  return { c, text, hash: createHash('sha256').update(raw).update(extra).digest('hex') };
}

switch (cmd) {
  case 'setup': {
    const id = await run(db.rpc('setup_season', { p: JSON.parse(readFileSync(need(args[0], 'file'), 'utf8')) }));
    console.log(`Season created (id ${id})`); break;
  }
  case 'members': {
    const year = need(o.year, '--year'), file = need(args[0], 'file');
    const sheets: any = await readExcel(readFileSync(file));
    const sheet = Array.isArray(sheets) && sheets[0]?.data ? (sheets.find((x: any) => x.sheet === 'Members') ?? sheets[0]).data : sheets;
    const m = parseMembers(sheet);
    if (m.problems.length) fail('Nothing was saved.\n- ' + m.problems.join('\n- '));
    console.log(`Sheet: ${m.committed.length} committed, ${m.maybe.length} maybe, ${m.notReturning.length} not returning, ${m.notAsked.length} not asked yet.`);
    const res: any = await run(db.rpc('set_season_members', { p: { year: Number(year), members: m.committed } }));
    console.log(`${res.created ? 'Created' : 'Updated'} the ${year} season: ${res.members} members (points charts sized for ${res.members}).`);
    console.log(`Added: ${res.added.join(', ') || 'nobody'}`);
    console.log(`Removed: ${res.removed.join(', ') || 'nobody'}`);
    if (res.new_people.length) console.log(`Never seen before (check spelling): ${res.new_people.join(', ')}`);
    break;
  }
  case 'preview': await load(need(args[0], 'file')); break;
  case 'schedule': {
    const year = need(o.year, '--year'), file = need(args[0], 'file');
    const sheets: any = await readExcel(readFileSync(file));
    const s = parseSchedule(sheets[0]?.data ?? sheets);
    console.log(`${s.events.length} events, ${s.prizes.length} planned prizes. Skipped: ${s.skipped.join(', ') || 'nothing'}`);
    if (s.problems.length) fail('Nothing was saved.\n- ' + s.problems.join('\n- '));
    const res: any = await run(db.rpc('load_schedule', { p: { year: Number(year), events: s.events, prizes: s.prizes } }));
    console.log(`Saved: ${res.added} new events, ${res.updated} updated, ${res.prizes} planned prizes.`);
    const rows: any[] = await run(db.rpc('season_schedule', { p_year: Number(year) })) as any[];
    console.table(rows.map(r => ({ '#': r.week, Event: r.name, Start: r.start_date, Seg: r.segment, Points: r.chart,
      Type: r.cut_type, Signature: r.signature ? 'yes' : '', Posted: r.posted ? 'yes' : '' })));
    break;
  }
  case 'save': {
    const event = need(o.event, '--event');
    // An event already on the schedule supplies its own dates, segment, chart and cut.
    const planned: any[] = await run(db.from('events').select('name, start_date, end_date, segment, has_cut, counts, chart:point_charts(name), season:seasons!inner(year)')
      .eq('season.year', need(o.year, '--year'))) as any[];
    const p = planned.find(e => e.name.toLowerCase() === event.toLowerCase());
    if (p) for (const [flag, mine, theirs] of [['--start', o.start, p.start_date], ['--end', o.end, p.end_date], ['--segment', o.segment, String(p.segment)],
      ['--chart', o.chart?.toLowerCase(), p.chart.name.toLowerCase()], ['--no-cut', o['no-cut'] ? 'no cut' : undefined, p.has_cut ? 'cut' : 'no cut']])
      if (mine !== undefined && mine !== theirs) fail(`${flag} says ${mine}, but the schedule says ${theirs}. Fix one of them.`);
    const start = p?.start_date ?? need(o.start, '--start'), end = p?.end_date ?? need(o.end, '--end');
    const segment = p ? String(p.segment) : need(o.segment, '--segment');
    const chart = p?.chart.name ?? o.chart ?? 'Regular', hasCut = p ? p.has_cut : !o['no-cut'];
    const file = need(args[0], 'file');
    const { c, text, hash } = await load(file);
    if (c.problems.length) fail('Nothing was saved.');
    const res: any = await run(db.rpc('import_contest', { p: { file_name: basename(file), file_hash: hash, raw_text: text, replace: o.replace ?? false,
      event: { year: Number(o.year), name: p?.name ?? event, start_date: start, end_date: end, segment: Number(segment), chart, has_cut: hasCut, counts: p ? (o['no-count'] ? false : p.counts) : !o['no-count'] },
      entries: c.entries, golfers: c.golfers } }));
    console.log(res.result); await show(await getEvent()); break;
  }
  case 'winner': {
    const ev = await getDraft(), name = need(args[0], 'golfer name');
    const al: any[] = await run(db.from('golfer_aliases').select('golfer:golfers(name)').eq('alias', name)) as any[];
    if (al[0]) fail(`Use the saved spelling: ${al[0].golfer.name}`);
    const gs: any[] = await run(db.from('golfers').select('id').eq('name', name)) as any[];
    // The winner may be someone nobody drafted.
    const g: any = gs[0] ?? (o.note === 'new' ? await run(db.from('golfers').insert({ name }).select('id').single())
      : fail(`No golfer spelled "${name}". If nobody drafted the winner, add --note new`));
    await run(db.from('events').update({ winner_golfer_id: g.id }).eq('id', ev.id).select());
    await show(await getEvent()); break;
  }
  case 'cut': {
    const ev = await getDraft();
    if (!ev.has_cut && args.length) fail('This event has no cut, so there is no cut bonus.');
    const ids: number[] = [];
    for (const t of args) ids.push((await findEntry(ev.id, t)).id);
    await run(db.from('entries').update({ all_made_cut: false }).eq('event_id', ev.id).select('id'));
    if (ids.length) await run(db.from('entries').update({ all_made_cut: true }).in('id', ids).select('id'));
    await show(ev); break;
  }
  case 'wd': {
    const ev = await getDraft(), name = need(args[0], 'golfer name'), pts = need(args[1], 'points or floor or unqualified');
    const gs: any[] = await run(db.from('event_golfers').select('id, dk_points').eq('event_id', ev.id).eq('golfer_name', name)) as any[];
    if (!gs[0]) fail(`Nobody drafted "${name}" this week`);
    let row: any;
    if (pts === 'remove') { await run(db.from('withdrawals').delete().eq('event_golfer_id', gs[0].id).select()); await show(ev); break; }
    else if (pts === 'unqualified') row = { points: 0, how_calculated: 'Unqualified withdrawal: 0 points' };
    else if (pts === 'floor') {
      if (!ev.winner_golfer_id) fail('Set the tournament winner first.');
      const ws: any[] = await run(db.from('event_golfers').select('dk_points').eq('event_id', ev.id).eq('golfer_id', ev.winner_golfer_id)) as any[];
      const winPts = ws[0] ? Number(ws[0].dk_points) : o.points !== undefined ? Number(o.points) : fail("Nobody drafted the winner. Add --points with the winner's DK points.");
      if (!Number.isFinite(winPts)) fail('--points must be a number');
      const f = wdFloor(winPts, ev.has_cut, Number(gs[0].dk_points));
      row = { points: f.credit, how_calculated: `${f.pct}% of winner's ${winPts} = ${f.target}, minus own ${gs[0].dk_points}` };
      console.log('Floor: ' + row.how_calculated + ` = ${f.credit}`);
    } else {
      if (pts.trim() === '' || !Number.isFinite(Number(pts))) fail('Points must be a number');
      row = { points: Number(pts), how_calculated: 'typed in' };
    }
    await run(db.from('withdrawals').upsert({ event_golfer_id: gs[0].id, ...row, note: o.note }, { onConflict: 'event_golfer_id' }).select());
    await show(ev); break;
  }
  case 'replace': {
    const ev = await getDraft(), e = await findEntry(ev.id, need(args[0], 'team'));
    const gid = async (n: string) => {
      const gs: any[] = await run(db.from('event_golfers').select('id').eq('event_id', ev.id).eq('golfer_name', n)) as any[];
      return gs[0]?.id;
    };
    const out = await gid(need(args[1], 'withdrawn golfer')) ?? fail(`"${args[1]}" is not in this event's file. Check the spelling.`);
    if (args[2] === 'remove') { await run(db.from('replacement_golfers').delete().eq('entry_id', e.id).eq('withdrawn_event_golfer_id', out).select()); await show(ev); break; }
    const subName = need(args[2], 'substitute golfer');
    let sub = await gid(subName);
    if (!sub) {
      // Nobody drafted the substitute, so DraftKings left them out of the file.
      if (o.points === undefined) fail(`Nobody drafted "${subName}". Add --points with their DK points for this event.`);
      const p = Number(o.points); if (!Number.isFinite(p)) fail('--points must be a number');
      const al: any[] = await run(db.from('golfer_aliases').select('golfer_id').eq('alias', subName)) as any[];
      const gs: any[] = await run(db.from('golfers').select('id, name').eq('name', subName)) as any[];
      const g: any = al[0] ? { id: al[0].golfer_id } : gs[0] ?? (o['new-golfer'] ? await run(db.from('golfers').insert({ name: subName }).select('id').single())
        : fail(`No golfer spelled "${subName}". Check the spelling, or add --new-golfer.`));
      const name: any = await run(db.from('golfers').select('name').eq('id', g.id).single());
      sub = ((await run(db.from('event_golfers').insert({ event_id: ev.id, golfer_id: g.id, golfer_name: name.name, drafted_pct: 0, dk_points: p }).select('id').single())) as any).id;
    }
    await run(db.from('replacement_golfers').upsert({ event_id: ev.id, entry_id: e.id, withdrawn_event_golfer_id: out,
      replacement_event_golfer_id: sub, note: o.note }, { onConflict: 'entry_id,withdrawn_event_golfer_id' }).select());
    await show(ev); break;
  }
  case 'bonus': {
    const ev = await getDraft(), e = await findEntry(ev.id, need(args[0], 'team'));
    const pts = Number(need(args[1], 'points')); if (!Number.isFinite(pts)) fail('Points must be a number');
    await run(db.from('bonus_awards').insert({ entry_id: e.id, points: pts, note: need(o.note, '--note') }).select());
    await show(ev); break;
  }
  case 'money': {
    const year = need(o.year, '--year');
    const season: any = await run(db.from('seasons').select('id').eq('year', year).single());
    const list = async () => {
      const ps: any[] = await run(db.from('payouts').select('id, amount, kind, reason, won_on, member_id').eq('season_id', season.id).order('won_on').order('id')) as any[];
      const all: any[] = await run(db.from('money_won').select('rank, member_id, member, total, payouts').eq('season_id', season.id).order('rank')) as any[];
      const name = Object.fromEntries(all.map(x => [x.member_id, x.member]));
      console.table(ps.map(p => ({ ID: p.id, Date: p.won_on, Team: name[p.member_id], Amount: +p.amount, Kind: p.kind, Reason: p.reason })));
      const t = all.filter(x => +x.total > 0);
      console.table(t.map(x => ({ Rank: x.rank, Team: x.member, Total: +x.total, Prizes: x.payouts })));
      console.log(`League total paid: $${t.reduce((a, x) => a + +x.total, 0)}`);
    };
    if (args[0] === 'list') { await list(); break; }
    if (args[0] === 'remove') {
      await run(db.from('payouts').delete().eq('id', Number(need(args[1], 'ID'))).eq('season_id', season.id).select());
      await list(); break;
    }
    const team = need(args[0], 'team'), amount = Number(need(args[1], 'amount')), reason = need(args[2], 'reason');
    if (!(amount > 0)) fail('Amount must be a number above 0');
    const date = need(o.date, '--date'); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Date must look like 2026-03-15');
    const t = team.toLowerCase();
    const ms: any[] = await run(db.from('season_members').select('member:members(id, display_name, member_usernames(username))').eq('season_id', season.id)) as any[];
    const m = ms.map(x => x.member).find(m => m.display_name.toLowerCase() === t || m.member_usernames.some((u: any) => u.username.toLowerCase() === t))
      ?? fail(`No team "${team}" in ${year}`);
    let event_id = null, segment = o.segment ? Number(o.segment) : null, kind = o.kind;
    if (o.event) { const ev = await getEvent(); event_id = ev.id; segment ??= ev.segment; kind ??= 'event'; }
    else if (segment && !kind) kind = 'segment';
    if (!kind) fail('Add --event, --segment, or --kind final|playoff|side');
    await run(db.from('payouts').insert({ season_id: season.id, member_id: m.id, amount, kind, reason, won_on: date, event_id, segment }).select());
    await list(); break;
  }
  case 'show': await show(await getEvent()); break;
  case 'publish': case 'unpublish': {
    const ev = await getEvent();
    if (cmd === 'publish' && !ev.winner_golfer_id) fail('Set the tournament winner first.');
    await run(db.from('events').update({ status: cmd === 'publish' ? 'final' : 'draft' }).eq('id', ev.id).select());
    console.log(`${ev.name}: ${cmd}ed`); break;
  }
  case 'alias': {
    const real = need(args[1], 'real name');
    await run(db.from('golfers').upsert({ name: real }, { onConflict: 'name', ignoreDuplicates: true }).select());
    const g: any = await run(db.from('golfers').select('id').eq('name', real).single());
    await run(db.from('golfer_aliases').insert({ alias: need(args[0], 'bad spelling'), golfer_id: g.id }).select());
    console.log(`${args[0]} now means ${real}`); break;
  }
  case 'username': {
    const m: any = await run(db.from('member_usernames').select('member_id').ilike('username', need(args[1], 'existing username').replace(/[_%\\]/g, '\\$&')).single());
    await run(db.from('member_usernames').insert({ username: args[0], member_id: m.member_id }).select());
    console.log(`${args[0]} added`); break;
  }
  case 'backup': {
    const out: Record<string, unknown[]> = {};
    const keys: Record<string, string[]> = { member_usernames: ['username'], season_members: ['season_id', 'member_id'],
      point_chart_rows: ['chart_id', 'finish'], golfer_aliases: ['alias'], lineup_golfers: ['entry_id', 'event_golfer_id'],
      withdrawal_exceptions: ['withdrawal_id', 'entry_id'], replacement_golfers: ['entry_id', 'withdrawn_event_golfer_id'] };
    for (const t of ['seasons','members','member_usernames','season_members','point_charts','point_chart_rows','bonus_rules','golfers','golfer_aliases','events','imports','entries','event_golfers','lineup_golfers','withdrawals','withdrawal_exceptions','replacement_golfers','bonus_awards','payouts','planned_prizes']) {
      out[t] = [];
      for (let i = 0; ; i += 500) {
        let q = db.from(t).select('*');
        for (const k of keys[t] ?? ['id']) q = q.order(k);
        const page: any[] = await run(q.range(i, i + 499)) as any[];
        out[t].push(...page); if (page.length < 500) break;
      }
    }
    mkdirSync('backups', { recursive: true });
    const f = `backups/${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    writeFileSync(f, JSON.stringify(out)); console.log(`Saved ${f}`); break;
  }
  default: console.log(HELP);
}
