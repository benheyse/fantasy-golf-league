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
const icons = {
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 15v5M8 21h8"/>',
  medal: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
  // Solid discs; the mark inside is cut out in the tile's blue.
  missed: disc('M8.5 8.5l7 7M15.5 8.5l-7 7'),
  plus: disc('M12 7.5v9M7.5 12h9'),
  check: disc('M7.5 12.5l3 3 6-6.5'),
};
function disc(mark) {
  return `<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="${mark}" stroke="var(--brand-blue)"/>`;
}

const close = el('button', { type: 'button', className: 'sheet-close', 'aria-label': 'Close' }, icon(icons.close));
const top = el('div', { className: 'sheet-top' });
const body = el('div', { className: 'sheet-body' });
const dialog = el('dialog', { className: 'sheet' }, el('div', { className: 'sheet-grip' }), close, top, body);
document.body.append(dialog);

close.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => document.documentElement.classList.remove('sheet-open'));
addEventListener('hashchange', () => dialog.open && dialog.close());

// title: big heading (text, or a list of text and nodes such as badges).
// tabs: a panelTabs() result. The name and tabs stay put; only the open tab scrolls.
export function openSheet({ title, tabs }) {
  top.replaceChildren(
    el('header', { className: 'sheet-head' }, el('h2', { id: 'sheet-title', className: 't-sheet-title' }, ...[title].flat())),
    tabs.bar);
  body.replaceChildren(tabs.panels);
  dialog.setAttribute('aria-labelledby', 'sheet-title');
  document.documentElement.classList.add('sheet-open');
  dialog.showModal();
  body.scrollTop = 0;
}

// Builds a row of tab buttons and the content each one shows. sections: [{ name, content }].
// Returns { bar, panels, pick }; pick(name) opens a tab. The first starts open.
function tabSet(label, sections, barClass, buttonClass, onPick = () => {}) {
  const buttons = sections.map(({ name }) => el('button', { type: 'button', role: 'tab', className: buttonClass }, name));
  const panels = sections.map(({ name, content }) => el('div', { role: 'tabpanel', 'aria-label': name }, ...[content].flat()));
  const pick = (name) => {
    sections.forEach((s, i) => {
      buttons[i].setAttribute('aria-selected', String(s.name === name));
      panels[i].hidden = s.name !== name;
    });
    onPick();
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => pick(sections[i].name)));
  pick(sections[0].name);
  return { bar: el('div', { role: 'tablist', 'aria-label': label, className: barClass }, ...buttons), panels: el('div', {}, ...panels), pick };
}

// The panel's main tabs (same look as the page tabs).
export const panelTabs = (label, sections) =>
  tabSet(label, sections, 'tabs sheet-nav', 't-tab', () => { body.scrollTop = 0; });

// Pills inside a tab, under a thin line; each shows one table.
export function pillTabs(label, sections) {
  const { bar, panels } = tabSet(label, sections, 'pills', 'pill t-pill');
  return el('section', { className: 'sheet-section' }, bar, panels);
}

// A pill dropdown that shows its label and the choice: "Event  Masters". The real select is
// invisible on top of the pill, so a tap anywhere opens the device's own list.
// options: [[value, text]]. Returns { node, set }; set(value) changes the choice without calling onPick.
export function labeledPicker(label, options, selected, onPick) {
  const select = el('select', { id: 'panel-picker', className: 't-picker' }, ...options.map(([value, text]) => el('option', { value }, text)));
  const choice = el('span', { className: 'picker-choice', 'aria-hidden': 'true' });
  const set = (value) => { select.value = value; choice.textContent = select.selectedOptions[0].text; };
  select.addEventListener('change', () => { set(select.value); onPick(select.value); });
  set(selected);
  return { set, node: el('div', { className: 'picker labeled-picker t-picker' },
    el('label', { htmlFor: 'panel-picker' }, label), choice, icon(icons.down), select) };
}

// A short gray message for an empty list.
export const emptyNote = (text) => el('p', { className: 'sheet-empty t-small' }, text);

// A row of two or three cards with one centered number each. tiles: [{ value (text or node), label }].
export const statTiles = (tiles) => el('div', { className: tiles.length === 3 ? 'stat-cards three' : 'stat-cards' }, ...tiles.map(({ value, label }) =>
  el('div', { className: 'stat-tile' }, el('span', { className: 'stat-value t-card-stat' }, value), el('span', { className: 'stat-unit t-card-unit' }, label))));

// Two-up cards that open a tab. cards: [{ title, onOpen, stats: [{ icon, value, unit }] }].
export function statCards(cards) {
  return el('div', { className: 'stat-cards' }, ...cards.map(({ title, onOpen, stats }) => {
    const summary = stats.map((s) => `${s.value} ${s.unit}`).join(', ');
    const card = el('button', { type: 'button', className: 'stat-card', 'aria-label': `${title}: ${summary}. Show details` },
      el('span', { className: 'stat-card-head t-sheet-stat' }, title, icon(icons.chevron)),
      ...stats.map((s) => el('span', { className: 'stat-card-body' },
        el('span', { className: 'stat-card-icon' }, icon(icons[s.icon], 18)),
        el('span', {}, el('span', { className: 'stat-value t-card-stat' }, s.value), el('span', { className: 'stat-unit t-card-unit' }, s.unit)))));
    card.addEventListener('click', onOpen);
    return card;
  }));
}

// Two-up cards with a centered title, a thin line, then numbers. cards: [{ title, stats: [[value, label]] }].
export const summaryCards = (cards) => el('div', { className: 'stat-cards' }, ...cards.map(({ title, stats }) =>
  el('section', { className: 'summary-card' }, el('h3', { className: 't-sheet-stat' }, title),
    el('div', { className: 'summary-stats' }, ...stats.map(([value, label]) =>
      el('div', {}, el('span', { className: 'stat-value t-sheet-stat' }, value), el('span', { className: 'stat-unit t-card-unit' }, label)))))));

// A titled group of cards. line: true puts a thin line above it.
export const cardGroup = (title, cards, { line = false } = {}) => el('section', { className: line ? 'card-group sheet-section' : 'card-group' },
  el('h3', { className: 't-sheet-heading' }, title), ...cards);

// Full-width card: a label, a short note and a dot on a line between two ends. position: 0 (left) to 100 (right). ends: [[lines], [lines]]; a line is text or a list of text and nodes.
export const scaleCard = ({ value, note, position, ends }) => el('div', { className: 'scale-card' },
  el('span', { className: 'stat-value t-card-stat' }, value), el('span', { className: 'stat-unit t-card-unit' }, note),
  el('div', { className: 'scale-line', 'aria-hidden': 'true' }, el('span', { className: 'scale-dot', style: `left: ${position}%` })),
  el('div', { className: 'scale-ends stat-unit t-card-unit' }, ...ends.map((lines) => el('div', {}, ...lines.flatMap((l) => [' ', el('span', {}, ...[l].flat())])))));

// Two-up cards with a title, a thin line, then a verdict in words. cards: [{ title, verdict, tone: 'good' | 'bad' | '', note: [lines] }].
export const verdictCards = (cards) => el('div', { className: 'stat-cards' }, ...cards.map(({ title, verdict, tone, note }) =>
  el('section', { className: 'summary-card verdict-card' }, el('h3', { className: 't-sheet-stat' }, title),
    el('span', { className: `verdict ${tone} t-card-stat` }, verdict),
    ...note.flatMap((line) => [' ', el('span', { className: 'stat-unit t-card-unit' }, line)]))));

// Full-width card: a label, a name and a detail on the left, one number on the right.
export const highlightCard = ({ label, name, detail, value, unit }) => el('div', { className: 'highlight-card' },
  el('div', {}, el('span', { className: 'stat-unit t-card-unit' }, label), el('span', { className: 'stat-value t-sheet-stat' }, name), el('span', { className: 'stat-unit t-card-unit' }, detail)),
  el('div', {}, el('span', { className: 'stat-value t-card-stat' }, value), el('span', { className: 'stat-unit t-card-unit' }, unit)));

// Small gray centered text under a group of cards. lines: a list of short lines.
export const cardNote = (lines) => el('p', { className: 'card-note t-card-unit' }, ...lines.flatMap((l) => [' ', el('span', {}, l)]));
