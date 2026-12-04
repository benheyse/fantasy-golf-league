import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addManual, missedCutBonus, parseContest, rowsToCsv, wdFloor } from '../scripts/lib/parse.ts';

const head = 'Rank,EntryId,EntryName,TimeRemaining,Points,Lineup,,Player,Roster Position,%Drafted,FPTS\n';
const right = ['A a', 'B b', 'C c', 'D d', 'E e', 'F f'];
const file = (score = 60, who = 'bob', lineup = right.map(g => 'G ' + g).join(' ')) =>
  head + right.map((g, i) => `${i ? ',,,,,' : `1,9,${who},0,${score},${lineup}`},,${g},G,50.00%,10`).join('\n');

test('good file', () => {
  const c = parseContest(file());
  assert.deepEqual(c.problems, []); assert.equal(c.entries[0].golfers.length, 6); assert.equal(c.golfers[0].drafted_pct, 50);
});
test('bad score, missing golfer, wrong file', () => {
  assert.match(parseContest(file(61)).problems[0], /add up/);
  assert.match(parseContest(file(60, 'bob', 'G A a G B b')).problems.join(), /2 golfers/);
  assert.match(parseContest(file(60, 'bob', 'G A a G B b G C c G D d G E e G Z z')).problems.join(), /no points listed for Z z/);
  assert.throws(() => parseContest('a,b\n1,2'), /not a DraftKings/);
});
test('empty lineup is a missed week', () => assert.equal(parseContest(file(0, 'bob', '')).entries.length, 0));
test('duplicate team', () => assert.match(parseContest(file() + `\n2,8,BOB,0,60,${right.map(g => 'G ' + g).join(' ')},,,,,`).problems.join(), /more than one/));
test('spots teams that should also have the cut bonus', () => {
  assert.deepEqual(missedCutBonus([{ name: 'x', golfers: right, ticked: true }, { name: 'y', golfers: right, ticked: false }, { name: 'z', golfers: [...right.slice(1), 'Q'], ticked: false }]), ['y']);
});
test('Excel rows give the same result as a CSV', () => {
  const rows = [head.trim().split(','), ...right.map((g, i) => [...(i ? [null, null, null, null, null, null] : [1, 9, 'bob', 0, 60, right.map(x => 'G ' + x).join(' ')]), null, g, 'G', 0.5, 10])];
  assert.deepEqual(parseContest(rowsToCsv(rows)), parseContest(file()));
});
test('manual entries: score check, new golfer, and score with no lineup', () => {
  const start = () => parseContest(file() + '\n2,,kim,0,55,,,,,,');
  const g = [...right.slice(0, 5).map(name => ({ name })), { name: 'New Guy', points: 5 }];
  let c = start(); addManual(c, []); assert.match(c.problems.join(), /kim has a score/);
  c = start(); addManual(c, [{ username: 'kim3', replaces: 'kim', golfers: g }]);
  assert.deepEqual(c.problems, []); assert.equal(c.entries[1].score, 55); assert.equal(c.golfers.length, 7);
  c = start(); addManual(c, [{ username: 'kim', golfers: [...g.slice(0, 5), { name: 'New Guy' }] }]); assert.match(c.problems.join(), /points are needed/);
  c = start(); addManual(c, [{ username: 'kim', golfers: [...g.slice(0, 5), { name: 'New Guy', points: 6 }] }]); assert.match(c.problems.join(), /add up to 56, not 55/);
});

test('withdrawal floor: 18% or 27% of the winner, rounded to 0.5, minus own points', () => {
  assert.deepEqual(wdFloor(158.5, true, 12), { pct: 18, target: 28.5, credit: 16.5 });
  assert.deepEqual(wdFloor(109.5, true, 0.5), { pct: 18, target: 19.5, credit: 19 });
  assert.deepEqual(wdFloor(124, false, 0), { pct: 27, target: 33.5, credit: 33.5 });
  assert.equal(wdFloor(100, true, 40).credit, 0); // already scored more than the floor
});

test('a blank rank is allowed', () => {
  const t = file().split('\n'); t[1] = ',' + t[1].split(',').slice(1).join(',');
  const c = parseContest(t.join('\n'));
  assert.equal(c.problems.length, 0); assert.equal(c.entries[0].rank, null);
});
