// Rules page. Each season has its own rules file: site/<year>/rules.js.
// A season without that file shows "not posted yet".
import { el, linkIcon, table } from '../ui.js';

// **bold** and [link text](https://...) inside a line of text. Links open in a new tab.
const bold = (text) => text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? el('strong', {}, part) : part));
const rich = (text) => text.split(/\[([^\]]+)\]\((https:[^)\s]+)\)/).flatMap((part, i, all) => {
  if (i % 3 === 0) return bold(part);
  if (i % 3 === 1) return [el('a', { href: all[i + 1], target: '_blank', rel: 'noopener' }, part, linkIcon())];
  return [];
});

// A list item is text, or [text, [sub-items]].
const list = (items) => el('ul', {}, ...items.map((item) => Array.isArray(item)
  ? el('li', {}, ...rich(item[0]), list(item[1]))
  : el('li', {}, ...rich(item))));

function block(b) {
  if (typeof b === 'string') return el('p', {}, ...rich(b));
  if (b.heading) return el('h3', { className: 't-rules-subheading' }, b.heading);
  if (b.note) return el('p', { className: 'note t-rules-note' }, ...rich(b.note));
  if (b.list) return list(b.list);
  if (b.pairs) return el('dl', { className: 'details' }, ...b.pairs.flatMap(([k, v]) =>
    [el('dt', { className: 't-rules-detail' }, k), el('dd', { className: 't-rules-detail' }, v)]));
  if (b.table) {
    const { caption, columns, rows } = b.table;
    return table(caption, columns.map((label, i) => ({
      label, type: i ? 'number' : 'rank', get: (r) => r[i] ?? 'Out',
    })), rows, { styles: { caption: 't-rules-heading', label: 't-rules-label', cell: 't-rules-cell' } });
  }
  return '';
}

export default async function rules({ year }) {
  let sections;
  try {
    ({ default: sections } = await import(`../${year}/rules.js`));
  } catch (error) {
    console.info(error); // most often: no rules file for this season yet
    return [el('p', { className: 'message' }, `The ${year} rules aren't posted yet.`)];
  }
  return [el('div', { className: 'rules t-rules-body' }, ...sections.map((s) =>
    el('section', {}, s.title ? el('h2', { className: 't-rules-heading' }, s.title) : '', ...s.blocks.map(block))))];
}
