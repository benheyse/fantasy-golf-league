// The player panel: slides up from the bottom (phones) or opens in the middle (computers).
// Pages fill it with any content. Closes with the X, Esc, a tap outside, or a page change.
import { el } from './ui.js';

// Small line icons used in the panel (stroke follows the text color).
export function icon(path, size = 16) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  svg.innerHTML = path;
  return svg;
}
export const icons = {
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  medal: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
};

const close = el('button', { type: 'button', className: 'sheet-close', 'aria-label': 'Close' }, icon(icons.close));
const body = el('div', { className: 'sheet-body' });
const dialog = el('dialog', { className: 'sheet' }, el('div', { className: 'sheet-grip' }), close, body);
document.body.append(dialog);

close.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => document.documentElement.classList.remove('sheet-open'));
addEventListener('hashchange', () => dialog.open && dialog.close());

// title: big heading (text, or a list of text and nodes such as badges). stats: [label, value] pairs in one row under it. content: anything else.
export function openSheet({ title, stats = [], content = [] }) {
  body.replaceChildren(
    el('header', { className: 'sheet-head' }, el('h2', { id: 'sheet-title', className: 't-sheet-title' }, ...[title].flat())),
    el('dl', { className: 'sheet-stats' }, ...stats.map(([label, value]) =>
      el('div', {}, el('dt', { className: 't-label' }, label), el('dd', { className: 't-sheet-stat' }, value)))),
    ...content,
  );
  dialog.setAttribute('aria-labelledby', 'sheet-title');
  document.documentElement.classList.add('sheet-open');
  dialog.showModal();
  body.scrollTop = 0;
}

// A list of [label, value] rows, styled like a golf scorecard. title is optional;
// total adds a bold Total row at the end.
export function detailList(title, items, total) {
  const rows = items.flatMap(([label, value]) =>
    [el('dt', { className: 't-cell' }, label), el('dd', { className: 't-cell' }, value)]);
  if (total !== undefined) rows.push(el('dt', { className: 'total t-cell' }, 'Total'), el('dd', { className: 'total t-detail-total' }, total));
  return el('section', { className: 'sheet-section' },
    ...(title ? [el('h3', { className: 't-sheet-heading' }, title)] : []),
    el('dl', { className: 'details' }, ...rows));
}

// A short gray message for an empty list.
export const emptyNote = (text) => el('p', { className: 'sheet-empty t-small' }, text);

// Two-up cards with a headline number. cards: [{ title, value, unit, onOpen }].
export function statCards(cards) {
  return el('div', { className: 'stat-cards' }, ...cards.map(({ title, value, unit, onOpen }) => {
    const card = el('button', { type: 'button', className: 'stat-card', 'aria-label': `${title}: ${value} ${unit}. Show details` },
      el('span', { className: 'stat-card-head t-sheet-stat' }, title, icon(icons.chevron)),
      el('span', { className: 'stat-card-body' },
        el('span', { className: 'stat-card-icon' }, icon(icons.medal, 18)),
        el('span', {}, el('span', { className: 't-card-stat' }, value), el('span', { className: 'stat-card-unit t-card-unit' }, unit))));
    card.addEventListener('click', onOpen);
    return card;
  }));
}

// Pill tabs inside the panel (SegmentPills look). sections: [{ name, content }].
// Returns { node, pick }; pick(i) selects a tab (cards use it). The first tab starts
// selected. All tabs take the height of the longest one, so the panel doesn't jump.
export function sheetTabs(label, sections) {
  const buttons = sections.map(({ name }) => el('button', { type: 'button', role: 'tab', className: 'pill t-pill' }, name));
  const panels = sections.map(({ content }) => el('div', { role: 'tabpanel' }, content));
  const pick = (index) => {
    buttons.forEach((b, i) => b.setAttribute('aria-selected', String(i === index)));
    panels.forEach((p, i) => { p.inert = i !== index; });
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  pick(0);
  const node = el('section', { className: 'sheet-tabs' },
    el('div', { role: 'tablist', 'aria-label': label, className: 'pills' }, ...buttons),
    el('div', { className: 'sheet-tab-panels' }, ...panels));
  return { node, pick };
}
