// Made-up league used by the tests. Nothing here is real.
export const names = (n: number) => Array.from({ length: n }, (_, i) => `team${i + 1}`);
export const pool = Array.from({ length: 12 }, (_, i) => `Golfer ${String.fromCharCode(65 + i)}`);
export const entry = (username: string, score: number, golfers = pool.slice(0, 6)) => ({ username, entry_id: username, rank: 1, score, golfers });
export const contest = (entries: any[], ev: any = {}, extra: any = {}) => ({
  file_name: 'x.csv', file_hash: 'hash' + Math.random(), raw_text: 'x',
  event: { year: 2030, name: 'Test Open', start_date: '2030-02-01', end_date: '2030-02-04', segment: 1, chart: 'Regular', has_cut: true, counts: true, ...ev },
  entries, golfers: pool.map(name => ({ name, drafted_pct: 10, points: 50 })), ...extra });
