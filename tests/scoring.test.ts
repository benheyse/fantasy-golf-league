import { PGlite } from '@electric-sql/pglite';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { contest, entry, names, pool } from './fake.ts';

async function league(n = 31) {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'));
  await db.exec('set role service_role');
  await db.query('select setup_season($1)', [{ year: 2030, name: 'Test', members: names(n) }]);
  return {
    db,
    q: async (s: string, p: any[] = []) => (await db.query(s, p)).rows as any[],
    imp: async (c: any) => ((await db.query('select import_contest($1) r', [c])).rows as any[])[0].r,
    res: async () => Object.fromEntries(((await db.query('select * from event_results')).rows as any[]).map(r => [r.member, r])) as any,
  };
}
const chart = async (l: any, name: string) => (await l.q('select points from point_chart_rows r join point_charts c on c.id=r.chart_id where c.name=$1 order by finish', [name])).map((r: any) => +r.points);

test('charts for 31 and 25 members', async () => {
  const a = await league(31), b = await league(25);
  const r = await chart(a, 'Regular'), m = await chart(a, 'Major'), s = await chart(b, 'Regular');
  assert.deepEqual(r.slice(0, 6), [34, 32, 30, 28, 27, 26]); assert.equal(r[30], 1);
  assert.deepEqual(m.slice(0, 7), [36, 34, 32, 29, 28, 26, 25]); assert.equal(m[30], 1);
  assert.equal(s[0], 28); assert.equal(s[24], 1);
});

test('ties of 2, ties of 3, ties for last, and no lineup', async () => {
  const l = await league(7); // chart: 10 8 6 4 3 2 1
  await l.imp(contest([entry('team1', 100), entry('team2', 100), entry('team3', 90), entry('team4', 90), entry('team5', 90), entry('team6', 10)]));
  let r = await l.res();
  assert.equal(+r.team1.total, 9); assert.equal(+r.team2.total, 9);
  assert.equal(+r.team4.total, 4.33); assert.equal(+r.team4.finish, 3);
  assert.equal(+r.team6.total, 2); assert.equal(r.team7.missed, true); assert.equal(+r.team7.total, 0);
  const k = await league(7);
  await k.imp(contest([entry('team1', 100), entry('team2', 5), entry('team3', 5)]));
  r = await k.res(); assert.equal(+r.team2.total, 7); assert.equal(+r.team3.total, 7);
});

test('a withdrawal pays every team with that golfer and re-ranks', async () => {
  const l = await league(5);
  const other = [...pool.slice(6, 12)];
  await l.imp(contest([entry('team1', 100, other), entry('team2', 95), entry('team3', 90)]));
  await l.q("insert into withdrawals (event_golfer_id, points) select id, 12.5 from event_golfers where golfer_name='Golfer A'");
  const r = await l.res();
  assert.equal(+r.team2.finish, 1); assert.equal(+r.team2.adjusted_score, 107.5);
  assert.equal(+r.team3.finish, 2); assert.equal(+r.team1.finish, 3); assert.equal(+r.team1.wd_points, 0);
});

test('an exception removes a withdrawal credit for one team only', async () => {
  const l = await league(5);
  await l.imp(contest([entry('team1', 100, pool.slice(6, 12)), entry('team2', 95), entry('team3', 90)]));
  await l.q("insert into withdrawals (event_golfer_id, points) select id, 12.5 from event_golfers where golfer_name='Golfer A'");
  await l.q("insert into withdrawal_exceptions select w.id, e.id, 'test' from withdrawals w, entries e where e.username='team2'");
  await l.q("update events set status='final'");
  await l.db.exec('reset role; set role anon');
  const r = await l.res();
  assert.equal(+r.team2.wd_points, 0); assert.equal(+r.team2.adjusted_score, 95); assert.equal(+r.team2.finish, 3);
  assert.equal(+r.team3.adjusted_score, 102.5); assert.equal(+r.team3.finish, 1);
  const w = await l.q("select member, wd_points from lineups where golfer_name='Golfer A' order by member");
  assert.equal(w[0].wd_points, null); assert.equal(+w[1].wd_points, 12.5);
  await assert.rejects(l.q('delete from withdrawal_exceptions'), /permission denied/);
});

test('a replacement golfer gives one team its points instead of the withdrawal credit', async () => {
  const l = await league(5);
  const c = contest([entry('team1', 100, pool.slice(6, 12)), entry('team2', 95), entry('team3', 90)]);
  c.golfers = pool.map((name, i) => ({ name, drafted_pct: 10, points: i === 0 ? 0 : 10 + i }));
  await l.imp(c);
  await l.q("insert into withdrawals (event_golfer_id, points) select id, 12.5 from event_golfers where golfer_name='Golfer A'");
  // team3 swaps Golfer A for Golfer B (11 points), a golfer it already has
  await l.q(`insert into replacement_golfers (event_id, entry_id, withdrawn_event_golfer_id, replacement_event_golfer_id, note)
    select e.event_id, e.id, a.id, b.id, 'test' from entries e, event_golfers a, event_golfers b
    where e.username='team3' and a.golfer_name='Golfer A' and b.golfer_name='Golfer B'`);
  let r = await l.res();
  assert.equal(+r.team2.wd_points, 12.5); assert.equal(+r.team3.wd_points, 11);
  assert.equal(+r.team3.adjusted_score, 101); assert.equal(+r.team3.finish, 2); assert.equal(+r.team1.wd_points, 0);
  await assert.rejects(l.q(`insert into replacement_golfers (event_id, entry_id, withdrawn_event_golfer_id, replacement_event_golfer_id)
    select e.event_id, e.id, g.id, g.id from entries e, event_golfers g where e.username='team1' and g.golfer_name='Golfer A'`), /foreign key/);
  await l.q("update events set status='final'");
  await l.db.exec('reset role; set role anon');
  const w = await l.q("select member, wd_points, replaced_by, replacement_points from lineups where golfer_name='Golfer A' order by member");
  assert.equal(+w[0].wd_points, 12.5); assert.equal(w[0].replaced_by, null);
  assert.equal(w[1].wd_points, null); assert.equal(w[1].replaced_by, 'Golfer B'); assert.equal(+w[1].replacement_points, 11);
  assert.equal(+(await l.res()).team3.wd_points, 11);
  await assert.rejects(l.q('delete from replacement_golfers'), /permission denied/);
});

test('a substitute replaces the withdrawn golfer\'s points and can earn the winner bonus', async () => {
  const l = await league(5);
  const c = contest([entry('team1', 100, pool.slice(6, 12)), entry('team2', 95)]);
  c.golfers = pool.map((name, i) => ({ name, drafted_pct: 10, points: i === 0 ? 4 : 10 + i }));
  await l.imp(c);
  // team2 had Golfer A (4 points before withdrawing) and subs in Golfer L (21 points), who won
  await l.q(`insert into replacement_golfers (event_id, entry_id, withdrawn_event_golfer_id, replacement_event_golfer_id)
    select e.event_id, e.id, a.id, b.id from entries e, event_golfers a, event_golfers b
    where e.username='team2' and a.golfer_name='Golfer A' and b.golfer_name='Golfer L'`);
  await l.q("update events set winner_golfer_id=(select id from golfers where name='Golfer L')");
  const r = await l.res();
  assert.equal(+r.team2.wd_points, 17); assert.equal(+r.team2.adjusted_score, 112);
  assert.equal(+r.team2.winner_bonus, 3); assert.equal(+r.team1.winner_bonus, 3);
});

test('winner, cut, no-cut, and extra bonuses; old weeks keep old amounts', async () => {
  const l = await league(5);
  await l.imp(contest([entry('team1', 100), entry('team2', 90, pool.slice(6, 12))]));
  await l.q("update events set winner_golfer_id=(select id from golfers where name='Golfer A')");
  await l.q('update entries set all_made_cut=true');
  await l.q("insert into bonus_awards (entry_id, points) select id, -2 from entries where username='team2'");
  await l.q("update bonus_rules set points=50");
  let r = await l.res();
  assert.equal(+r.team1.total, 8 + 3 + 3); assert.equal(+r.team2.total, 6 + 3 - 2);
  await l.q('update events set has_cut=false');
  r = await l.res(); assert.equal(+r.team1.total, 11);
});

test('drafts stay out of standings; any date order works', async () => {
  const l = await league(3);
  await l.imp(contest([entry('team1', 9)], { name: 'Late', start_date: '2030-05-01', end_date: '2030-05-04' }));
  await l.imp(contest([entry('team2', 9)], { name: 'Early', start_date: '2030-01-01', end_date: '2030-01-04' }));
  assert.equal(+(await l.q("select sum(points) p from season_standings"))[0].p, 0);
  assert.deepEqual((await l.q('select name, week from schedule order by week')).map(e => e.name), ['Early', 'Late']);
  await l.q("update events set status='final' where name='Late'");
  const s = await l.q('select * from season_standings order by rank, member');
  assert.equal(s[0].member, 'team1'); assert.equal(+s[0].points, 6); assert.equal(+s[1].missed, 1);
  assert.equal((await l.q('select * from segment_standings')).length, 3);
});

test('imports are safe to repeat and all-or-nothing', async () => {
  const l = await league(3);
  const c = contest([entry('team1', 9), entry('team2', 8)]);
  await l.imp(c); assert.match((await l.imp(c)).result, /already/);
  assert.equal(+(await l.q('select count(*) n from lineup_golfers'))[0].n, 12);
  await assert.rejects(l.imp({ ...c, file_hash: 'b' }), /different file/);
  await assert.rejects(l.imp(contest([entry('team1', 9), entry('stranger', 8)], { name: 'Bad' })), /Unknown username/);
  assert.equal(+(await l.q("select count(*) n from events where name='Bad'"))[0].n, 0);
  await l.q("update entries set all_made_cut=true where username='team1'");
  await l.imp({ ...contest([entry('team1', 10)]), replace: true });
  const e = await l.q('select * from entries'); assert.equal(e.length, 1); assert.equal(e[0].all_made_cut, true); assert.equal(+e[0].dk_score, 10);
  await l.q("update events set status='final'");
  await assert.rejects(l.imp({ ...contest([entry('team1', 11)]), replace: true }), /already published/);
});

test('the public sees final results only and cannot write', async () => {
  const l = await league(3);
  await l.imp(contest([entry('team1', 9)], { name: 'Draft' }));
  await l.imp(contest([entry('team2', 9)], { name: 'Final' }));
  await l.q("update events set status='final' where name='Final'");
  for (const role of ['anon', 'authenticated']) {
    await l.db.exec('reset role; set role ' + role);
    for (const t of ['events', 'entries']) assert.equal((await l.q(`select * from ${t}`)).length, 1);
    assert.equal((await l.q('select * from lineups')).length, 6);
    assert.equal((await l.q('select * from event_results')).length, 3);
    for (const bad of ['select * from imports', 'update events set counts=false', 'delete from entries', "insert into golfers(name) values ('x')", "select setup_season('{}')", "select import_contest('{}')"])
      await assert.rejects(l.q(bad), /permission denied/, bad);
  }
});

test('money won: split prizes, everyone listed, public can read', async () => {
  const l = await league(4);
  const id = async (n: string) => (await l.q('select id from members where display_name=$1', [n]))[0].id;
  const s = (await l.q('select id from seasons'))[0].id;
  const add = (m: any, amt: number, kind: string, reason: string) =>
    l.q('insert into payouts (season_id, member_id, amount, kind, reason, won_on) values ($1,$2,$3,$4,$5,$6)', [s, m, amt, kind, reason, '2030-03-01']);
  await add(await id('team1'), 250, 'segment', 'Seg 1 - 1st');
  await add(await id('team2'), 62.5, 'event', 'Masters - 2nd (tie)');
  await add(await id('team1'), 62.5, 'event', 'Masters - 2nd (tie)');
  await assert.rejects(add(await id('team3'), 0, 'event', 'zero'));
  await assert.rejects(add(await id('team3'), 10, 'bribe', 'bad kind'));
  await l.db.exec('set role anon');
  const r = Object.fromEntries((await l.q('select * from money_won')).map((x: any) => [x.member, x]));
  assert.equal(+r.team1.total, 312.5); assert.equal(+r.team1.payouts, 2); assert.equal(+r.team1.rank, 1);
  assert.equal(+r.team2.total, 62.5); assert.equal(+r.team4.total, 0);
  assert.equal((await l.q('select * from payouts')).length, 3);
  await assert.rejects(l.q("insert into payouts (season_id, member_id, amount, kind, reason, won_on) values (1,1,5,'side','x','2030-01-01')"));
});

test('schedule: draft events, planned prizes, then a weekly file fills a scheduled event', async () => {
  const l = await league(5);
  const ev = (name: string, start_date: string, cut_type = 'cut', extra: any = {}) =>
    ({ name, start_date, end_date: start_date, segment: 1, chart: 'Regular', cut_type, signature: false, ...extra });
  const sched = { year: 2030, events: [ev('Test Open', '2030-02-01', 'mini_cut', { signature: true }), ev('Later Open', '2030-02-08', 'no_cut', { chart: 'Major' })],
    prizes: [{ event: 'Test Open', place: 1, amount: 150 }, { event: 'Test Open', place: 2, amount: null }, { segment: 1, place: 1, amount: 250 }] };
  const load = async (p: any) => ((await l.q('select load_schedule($1) r', [p]))[0].r);
  assert.deepEqual(await load(sched), { added: 2, updated: 0, prizes: 3 });
  assert.deepEqual(await load(sched), { added: 0, updated: 2, prizes: 3 }); // safe to run again
  const e = await l.q("select name, has_cut, cut_type, signature, status from events order by start_date");
  assert.deepEqual(e.map((r: any) => [r.has_cut, r.cut_type, r.signature, r.status]), [[true, 'mini_cut', true, 'draft'], [false, 'no_cut', false, 'draft']]);
  assert.equal((await l.q('select count(*)::int n from planned_prizes where amount is null'))[0].n, 1);

  // The weekly file fills the scheduled event without --replace and keeps Mini Cut.
  await l.imp(contest([entry('team1', 100), entry('team2', 90)]));
  assert.equal((await l.q("select count(*)::int n from events"))[0].n, 2);
  assert.equal((await l.q("select cut_type from events where name='Test Open'"))[0].cut_type, 'mini_cut');
  await assert.rejects(l.imp(contest([entry('team1', 100)])), /--replace/);

  // Once played, the sheet must agree with it.
  await assert.rejects(load({ ...sched, events: [ev('Test Open', '2030-02-02', 'mini_cut'), sched.events[1]] }), /does not match/);
  await assert.rejects(load({ ...sched, events: [sched.events[1]] }), /missing from the sheet/);

  // The public sees the whole schedule, but not draft events or their results.
  await l.db.exec('reset role; set role anon');
  assert.equal((await l.q('select count(*)::int n from events'))[0].n, 0);
  const s = await l.q('select * from season_schedule(2030)');
  assert.deepEqual(s.map((r: any) => [Number(r.week), r.name, r.chart, r.posted]), [[1, 'Test Open', 'Regular', false], [2, 'Later Open', 'Major', false]]);
  assert.equal((await l.q('select count(*)::int n from planned_prizes'))[0].n, 3);
  await assert.rejects(l.q('select load_schedule($1)', [sched]), /permission denied/);
});

test('draft styles: rare, popular and solo picks, and nothing from drafts', async () => {
  const l = await league(20);
  const points = Object.fromEntries(pool.map((g, i) => [g, i === 11 ? 100 : 50])); // Golfer L scores 100, the rest 50
  const lineup = (...last: number[]) => [...pool.slice(0, 6 - last.length), ...last.map(i => pool[i])];
  // team1 has L alone, team2 has K alone, team3 and team4 share J. Everyone else drafts A to F.
  const picks: any = { team1: lineup(11), team2: lineup(10), team3: lineup(9), team4: lineup(9) };
  await l.imp(contest(names(20).map(n => entry(n, 300, picks[n] ?? lineup())), {},
    { golfers: pool.map(name => ({ name, drafted_pct: 10, points: points[name] })) }));
  assert.equal((await l.q('select * from draft_styles')).length, 0); // still a draft
  await l.q("update events set status='final'");
  await l.db.exec('reset role; set role anon');
  const r = Object.fromEntries((await l.q('select * from draft_styles')).map(x => [x.member, x]));
  assert.equal(Object.keys(r).length, 20);
  assert.deepEqual([+r.team1.picks, +r.team1.rare_picks, +r.team1.solo_picks, +r.team1.popular_picks, +r.team1.golfers_used], [6, 1, 1, 5, 6]);
  assert.deepEqual([+r.team3.rare_picks, +r.team3.solo_picks], [1, 0]);
  // Rare picks averaged 62.5 (100, 50, 50, 50): team1 was 37.5 better, team2 12.5 worse.
  assert.deepEqual([+r.team1.rare_vs_league, r.team1.rare_result], [37.5, 'Paid off']);
  assert.deepEqual([+r.team2.rare_vs_league, r.team2.rare_result], [-12.5, 'Backfired']);
  assert.deepEqual([+r.team1.popular_vs_league, r.team1.popular_result], [0, 'Broke even']);
  assert.deepEqual(r.team1.best_rare_pick, { golfer: 'Golfer L', event: 'Test Open', points: 100, teams: 1 });
  assert.deepEqual([r.team1.style, r.team4.style, r.team5.style], ['Contrarian', 'Contrarian', 'Crowd Favorite']);
  assert.deepEqual([r.team5.rare_vs_league, r.team5.rare_result, r.team5.best_rare_pick], [null, null, null]);
});

test('draft styles: chalk starts at 25% of the teams', async () => {
  const l = await league(20);
  // 5 of 20 teams have Golfer K (25%), 4 have Golfer L (20%), 11 have Golfer F.
  await l.imp(contest(names(20).map((n, i) => entry(n, 300, [...pool.slice(0, 5), pool[i < 5 ? 10 : i < 9 ? 11 : 5]]))));
  await l.q("update events set status='final'");
  const r = Object.fromEntries((await l.q('select * from draft_styles')).map(x => [x.member, x]));
  assert.deepEqual([+r.team1.popular_picks, +r.team6.popular_picks, +r.team6.rare_picks], [6, 5, 0]);
});
