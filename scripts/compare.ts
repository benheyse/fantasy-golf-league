// Compares one event with the 2026 answer key: node --env-file=.env scripts/compare.ts "Valspar"
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
const name = process.argv[2], keyName = process.argv[3] ?? name;
const key = JSON.parse(readFileSync('league/answer-key-2026.json', 'utf8')).find((e: any) => e.event.toLowerCase() === keyName?.toLowerCase());
if (!key) { console.error(`"${keyName}" is not in the answer key`); process.exit(1); }
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const { data, error } = await db.from('event_results').select('*').eq('year', 2026).ilike('event_name', name);
if (error || !data?.length) { console.error(error?.message ?? 'Event not loaded'); process.exit(1); }
let checked = 0; const bad: any[] = [];
for (const r of data) {
  const k = key.results.find((x: any) => x.player === r.member);
  if (!k) { bad.push({ team: r.member, what: 'team', ours: 'present', key: 'missing' }); continue; }
  const sides: [string, any, any][] = [['missed', r.missed, !!k.dns]];
  if (!r.missed && !k.dns) sides.push(['DK', r.dk_score, key.dkIncludesWd ? k.dk - k.wd : k.dk], ['WD', r.wd_points, k.wd], ['finish points', r.finish_points, k.lp],
    ['cut bonus', r.made_cut_bonus, k.ncb], ['winner bonus', r.winner_bonus, k.wb]);
  sides.push(['total', r.total, k.total]);
  for (const [what, ours, theirs] of sides) { checked++; if (typeof ours === 'boolean' ? ours !== theirs : Math.abs(Number(ours) - Number(theirs)) > 0.001) bad.push({ team: r.member, what, ours, key: theirs }); }
}
console.log(`${checked - bad.length} of ${checked} checks match, ${data.length} teams (answer key: ${key.results.length})`);
if (bad.length) console.table(bad);
