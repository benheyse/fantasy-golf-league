// Makes the pictures in the design system's Assets > Badges.
//
//   npm run badges
//
// Run it after changing how a badge looks. Word badges are drawn by headless Chrome with
// the site's real CSS (all at the same scale, so their sizes compare); major winner logos are copied.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = 'design/system/project/assets/Badges';
const golfer = `data:image/svg+xml;base64,${readFileSync('site/assets/golfer.svg').toString('base64')}`;
const css = (readFileSync('site/tokens.css', 'utf8') + readFileSync('site/style.css', 'utf8')).replaceAll('assets/golfer.svg', golfer);

// Same classes and words as the site (site/app.js, site/pages/standings.js).
const words = {
  'season-badge': ['season-badge t-season-badge', '<span class="season-badge-circle"><span class="season-badge-tile"><span class="season-badge-golfer"></span></span></span>2026'],
  'season-badge-green': ['badge heading-badge t-badge', '2026'], // spare: config.seasonBadge = 'green'
  'winner-badge': ['badge lineup-badge t-tag', 'Winner'],
  'sub-badge': ['badge lineup-badge sub-badge t-tag', 'Sub'],
  'manual-badge': ['badge lineup-badge manual-badge t-tag', 'Manual'],
};
const logos = ['the-players', 'masters', 'pga-champ', 'us-open', 'the-open'];

const temp = mkdtempSync(join(tmpdir(), 'badges-'));
await Promise.all(Object.entries(words).map(async ([name, [classes, text]]) => {
  const page = join(temp, `${name}.html`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=block">
<style>${css}
html, body { margin: 0; background: none; } body { display: grid; place-items: center; width: 80px; height: 40px; }
.badge.badge, .season-badge.season-badge { margin: 0; }</style><span class="${classes}">${text}</span>`);
  await promisify(execFile)(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(temp, name)}`,
    '--window-size=80,40', '--force-device-scale-factor=8', '--default-background-color=00000000', '--virtual-time-budget=5000',
    `--screenshot=${out}/${name}.png`, `file://${page}`], { timeout: 45000 });
}));
rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
for (const logo of logos) copyFileSync(`site/assets/${logo}.svg`, `${out}/major-${logo}.svg`);
console.log(`wrote ${Object.keys(words).length + logos.length} badge pictures to ${out}/`);
