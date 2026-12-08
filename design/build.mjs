// Design system build and check. Run with `npm run design` (or `npm run design:check`).
//
// 1. Reads design/system/project/tokens.json (the one source for every design value).
// 2. Writes site/tokens.css and design/system/project/tokens.css from it.
// 3. Copies site/style.css to design/system/project/components/bundle.css, so Claude
//    Design previews use the site's real component styles.
// 4. Checks site/style.css for one-off values (see the rules at the top of that file).
//
// --check: change nothing; fail if a generated file is out of date or a rule is broken.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => join(root, p);
const SYSTEM = 'design/system/project';
const checkOnly = process.argv.includes('--check');
const problems = [];

const tokens = JSON.parse(readFileSync(at(`${SYSTEM}/tokens.json`), 'utf8'));
const title = tokens.name;

// ---- validate tokens -------------------------------------------------------
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const seen = new Set();
const claim = (name, where) => {
  if (!NAME.test(name)) problems.push(`tokens.json ${where}: bad name "${name}"`);
  if (seen.has(name)) problems.push(`tokens.json ${where}: "${name}" is used twice`);
  seen.add(name);
};
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgba?|hsla?|oklch|oklab|lab|lch)\([0-9.,%\s/-]+\)|\{[A-Za-z0-9_.-]+\})$/i;
const UNSAFE = /[;{}<>\\]|url\(|var\(|expression/i;

const themes = tokens.color?.themes ?? [];
if (!themes.length) problems.push('tokens.json: color.themes is empty');
const first = themes[0]?.id;
const colorValue = (t, theme) => (typeof t.value === 'string' ? (theme === first ? t.value : undefined) : t.value?.[theme]);
const cssColor = (v) => (v.startsWith('{') ? `var(--${v.slice(1, -1)})` : v.toLowerCase().startsWith('#') ? v.toLowerCase() : v);

for (const t of tokens.color?.tokens ?? []) {
  claim(t.name, 'color');
  for (const th of themes) {
    const v = colorValue(t, th.id);
    if (v !== undefined && !COLOR.test(v)) problems.push(`tokens.json color "${t.name}" (${th.id}): "${v}" is not a color the design system can read`);
  }
}
const families = Object.entries(tokens).filter(([k, v]) => !['name', 'version', 'meta', 'color', 'type'].includes(k) && Array.isArray(v?.tokens));
for (const [fam, { tokens: list }] of families) {
  for (const t of list) {
    claim(t.name, fam);
    const v = typeof t.value === 'string' ? t.value : t.value?.[first];
    if (typeof v !== 'string' && typeof v !== 'number') problems.push(`tokens.json ${fam} "${t.name}": missing value`);
    else if (UNSAFE.test(String(v))) problems.push(`tokens.json ${fam} "${t.name}": "${v}" has characters a token can't hold`);
  }
}
const styles = (tokens.type?.groups ?? []).flatMap((g) => g.styles.map((s) => ({ ...s, family: s.family ?? g.family })));
const styleNames = new Set();
for (const s of styles) {
  if (!NAME.test(s.name)) problems.push(`tokens.json type: bad style name "${s.name}"`);
  if (styleNames.has(s.name)) problems.push(`tokens.json type: style "${s.name}" is used twice`);
  styleNames.add(s.name);
  if (!tokens.type.families?.[s.family]) problems.push(`tokens.json type "${s.name}": no font family "${s.family}"`);
}
const breakpoint = families.flatMap(([, f]) => f.tokens).find((t) => t.name === 'breakpoint-wide')?.value;
if (!/^\d+px$/.test(breakpoint ?? '')) problems.push('tokens.json: layout token "breakpoint-wide" must be a px value');

// ---- tokens.css --------------------------------------------------------------
const px = (v) => (typeof v === 'number' ? `${v}px` : v);
const shadows = tokens.shadow?.tokens ?? [];
const block = (sel, lines) => (lines.length ? `${sel} {\n${lines.map((l) => `  ${l}`).join('\n')}\n}\n` : '');
const themeLines = (theme) => [
  ...(tokens.color?.tokens ?? []).map((t) => [t.name, colorValue(t, theme)]),
  ...shadows.map((t) => [t.name, typeof t.value === 'string' ? (theme === first ? t.value : undefined) : t.value?.[theme]]),
].filter(([, v]) => v !== undefined).map(([n, v]) => `--${n}: ${cssColor(v)};`);

let css = `/* ${title} — generated from tokens.json */\n`;
css += block(`:root, [data-theme="${first}"]`, themeLines(first));
for (const th of themes.slice(1)) css += block(`[data-theme="${th.id}"]`, themeLines(th.id));
css += block(':root', [
  ...families.filter(([k]) => k !== 'shadow').flatMap(([, f]) => f.tokens.map((t) => `--${t.name}: ${px(t.value)};`)),
  ...Object.entries(tokens.type?.families ?? {}).map(([k, v]) => `--font-${k}: ${v};`),
]);
const typeRule = (s) => [
  `font-family: var(--font-${s.family});`,
  `font-size: ${px(s.fontSize)};`,
  s.lineHeight !== undefined && `line-height: ${s.lineHeight};`,
  s.fontWeight !== undefined && `font-weight: ${s.fontWeight};`,
  s.letterSpacing !== undefined && `letter-spacing: ${px(s.letterSpacing)};`,
  s.fontStyle && `font-style: ${s.fontStyle};`,
].filter(Boolean);
for (const s of styles) css += block(`.${s.name}`, typeRule(s));
// A style named X-wide replaces X on screens at least breakpoint-wide wide.
const wide = styles.filter((s) => s.name.endsWith('-wide') && styleNames.has(s.name.slice(0, -5)));
if (wide.length) {
  css += `@media (min-width: ${breakpoint}) {\n`;
  for (const s of wide) css += block(`.${s.name.slice(0, -5)}`, typeRule(s)).replace(/^/gm, '  ').trimEnd() + '\n';
  css += '}\n';
}

// ---- check style.css for one-off values -------------------------------------
const style = readFileSync(at('site/style.css'), 'utf8');
const bp = Number.parseInt(breakpoint, 10);
const declared = new Set([...seen, ...Object.keys(tokens.type?.families ?? {}).map((k) => `font-${k}`)]);
// Blank out comments (keeping line numbers) so only real CSS is checked.
const code = style.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).split('\n');
style.split('\n').forEach((raw, i) => {
  const where = `site/style.css:${i + 1}`;
  if (raw.includes('token-exempt')) return;
  const line = code[i];
  for (const m of line.matchAll(/var\(--([A-Za-z0-9_.-]+)\)/g)) {
    if (!declared.has(m[1])) problems.push(`${where}: var(--${m[1]}) is not a token`);
  }
  for (const m of line.matchAll(/@media[^{]*\((min|max)-width:\s*(\d+)px\)/g)) {
    const want = m[1] === 'min' ? bp : bp - 1;
    if (Number(m[2]) !== want) problems.push(`${where}: ${m[1]}-width should be ${want}px to match breakpoint-wide`);
  }
  if (/^\s*@(media|import)/.test(line)) return;
  if (/#[0-9a-fA-F]{3,8}\b/.test(line) || /\b(rgba?|hsla?|oklch|oklab|lab|lch)\(/.test(line)) problems.push(`${where}: a color must be a token`);
  if (/(^|[\s;{])(font|font-size|font-weight|font-family|line-height|letter-spacing)\s*:/.test(line)) problems.push(`${where}: text styles come from t-* classes, not style.css`);
  if (/(^|[^\w.-])(\d*\.)?\d+(px|rem|em)\b/.test(line.replace(/var\([^)]*\)/g, ''))) problems.push(`${where}: a length must be a token`);
});
for (const m of style.matchAll(/\.(t-[A-Za-z0-9_-]+)/g)) {
  if (!styleNames.has(m[1])) problems.push(`site/style.css: .${m[1]} is not a type style`);
}

// ---- write or compare ----------------------------------------------------------
// A pulled bundle.css with edits from Claude Design must be copied into site/style.css
// first; refuse to overwrite it while it has uncommitted changes (unless --force).
const bundlePath = `${SYSTEM}/components/bundle.css`;
if (!checkOnly && !process.argv.includes('--force') && existsSync(at(bundlePath))
    && readFileSync(at(bundlePath), 'utf8') !== style) {
  try {
    execFileSync('git', ['diff', '--quiet', '--', bundlePath], { cwd: root });
  } catch {
    problems.push(`${bundlePath} has design edits not yet copied into site/style.css. Copy them, then run again with --force`);
  }
}

const outputs = {
  'site/tokens.css': css,
  [`${SYSTEM}/tokens.css`]: css,
  [`${SYSTEM}/components/bundle.css`]: style,
};
for (const [path, text] of Object.entries(outputs)) {
  const now = existsSync(at(path)) ? readFileSync(at(path), 'utf8') : null;
  if (now === text) continue;
  if (problems.length) break;
  if (checkOnly) problems.push(`${path} is out of date: run npm run design`);
  else { writeFileSync(at(path), text); console.log(`wrote ${relative(root, at(path))}`); }
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(checkOnly ? 'design check passed' : 'design build done, check passed');
