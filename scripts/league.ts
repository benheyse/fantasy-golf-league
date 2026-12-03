import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import readExcel from 'read-excel-file/node';
import { addManual, missedCutBonus, parseContest, rowsToCsv } from './lib/parse.ts';

const HELP = `Commands (add --year and --event to all weekly ones):
  setup league/2026.json                 create a season
  preview FILE  --year --event           check a file, save nothing
  save FILE     --year --event --start 2026-01-15 --end 2026-01-18 --segment 1
                [--chart Major] [--no-cut] [--no-count] [--replace]
                [--manual FILE.json]       lineups for people who could not use DraftKings
  winner "Golfer" --year --event         set the tournament winner
  cut team1 team2 --year --event         set the full list of 6-of-6 teams (none = clear)
  wd "Golfer" POINTS [--note] --year --event    add or change a withdrawal (POINTS "remove" undoes it)
  bonus TEAM POINTS --note "why"         one-off points or penalty
  show | publish | unpublish             --year --event
  alias "Bad ?ame" "Real Name"           fix a golfer's spelling
  username NEW EXISTING                  add another username for a member
  backup                                 save every table to backups/`;

const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: { year: { type: 'string' }, event: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' },
    segment: { type: 'string' }, chart: { type: 'string', default: 'Regular' }, note: { type: 'string' },
    'no-cut': { type: 'boolean' }, 'no-count': { type: 'boolean' }, replace: { type: 'boolean' }, manual: { type: 'string' } },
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
  case 'preview': await load(need(args[0], 'file')); break;
  case 'save': {
    const start = need(o.start, '--start'), end = need(o.end, '--end'), segment = need(o.segment, '--segment'), event = need(o.event, '--event');
    const file = need(args[0], 'file');
    const { c, text, hash } = await load(file);
    if (c.problems.length) fail('Nothing was saved.');
    const res: any = await run(db.rpc('import_contest', { p: { file_name: basename(file), file_hash: hash, raw_text: text, replace: o.replace ?? false,
      event: { year: Number(o.year), name: event, start_date: start, end_date: end, segment: Number(segment), chart: o.chart, has_cut: !o['no-cut'], counts: !o['no-count'] },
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
    const ev = await getDraft(), name = need(args[0], 'golfer name'), pts = need(args[1], 'points');
    const gs: any[] = await run(db.from('event_golfers').select('id').eq('event_id', ev.id).eq('golfer_name', name)) as any[];
    if (!gs[0]) fail(`Nobody drafted "${name}" this week`);
    if (pts === 'remove') await run(db.from('withdrawals').delete().eq('event_golfer_id', gs[0].id).select());
    else {
      if (pts.trim() === '' || !Number.isFinite(Number(pts))) fail('Points must be a number');
      await run(db.from('withdrawals').upsert({ event_golfer_id: gs[0].id, points: Number(pts), how_calculated: 'typed in', note: o.note }, { onConflict: 'event_golfer_id' }).select());
    }
    await show(ev); break;
  }
  case 'bonus': {
    const ev = await getDraft(), e = await findEntry(ev.id, need(args[0], 'team'));
    const pts = Number(need(args[1], 'points')); if (!Number.isFinite(pts)) fail('Points must be a number');
    await run(db.from('bonus_awards').insert({ entry_id: e.id, points: pts, note: need(o.note, '--note') }).select());
    await show(ev); break;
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
      withdrawal_exceptions: ['withdrawal_id', 'entry_id'] };
    for (const t of ['seasons','members','member_usernames','season_members','point_charts','point_chart_rows','bonus_rules','golfers','golfer_aliases','events','imports','entries','event_golfers','lineup_golfers','withdrawals','withdrawal_exceptions','bonus_awards']) {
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
