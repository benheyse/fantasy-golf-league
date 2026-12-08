// A panel that slides up from the bottom (phones) or opens in the middle (computers).
// Pages fill it with any content. Closes with the X, Esc, a tap outside, or a page change.
import { el } from './ui.js';

const close = el('button', { type: 'button', className: 'sheet-close t-icon', 'aria-label': 'Close' });
const body = el('div', { className: 'sheet-body' });
const dialog = el('dialog', { className: 'sheet' }, el('div', { className: 'sheet-grip' }), close, body);
document.body.append(dialog);

close.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => document.documentElement.classList.remove('sheet-open'));
addEventListener('hashchange', () => dialog.open && dialog.close());

// title: big heading. stats: [label, value] pairs shown under it. content: anything else.
export function openSheet({ title, stats = [], content = [] }) {
  const heading = el('h2', { id: 'sheet-title', className: 't-sheet-title' }, title);
  body.replaceChildren(
    el('header', { className: 'sheet-head' }, heading,
      el('p', { className: 'sheet-stats t-sheet-stat' }, ...stats.map(([label, value]) =>
        el('span', {}, el('span', { className: 'label t-sheet-stat-label' }, label), ' ', value)))),
    ...content,
  );
  dialog.setAttribute('aria-labelledby', 'sheet-title');
  document.documentElement.classList.add('sheet-open');
  dialog.showModal();
  body.scrollTop = 0;
}

// A list of [label, value] rows, styled like a golf scorecard. title is optional.
export function detailList(title, items) {
  return el('section', { className: 'sheet-section' },
    ...(title ? [el('h3', { className: 't-sheet-heading' }, title)] : []),
    el('dl', { className: 'details' }, ...items.flatMap(([label, value]) =>
      [el('dt', { className: 't-detail-label' }, label), el('dd', { className: 't-body' }, value)])));
}

// Tabs inside the panel, styled like the page tabs. sections: [{ name, content }].
// The first tab starts selected; tapping a tab shows its content. All tabs take the
// height of the longest one, so the panel doesn't jump when switching.
export function sheetTabs(label, sections) {
  const buttons = sections.map(({ name }) => el('button', { type: 'button', role: 'tab', className: 't-tab' }, name));
  const panels = sections.map(({ content }) => el('div', { role: 'tabpanel' }, content));
  const pick = (index) => {
    buttons.forEach((b, i) => b.setAttribute('aria-selected', String(i === index)));
    panels.forEach((p, i) => { p.inert = i !== index; });
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  pick(0);
  return el('section', { className: 'sheet-tabs' },
    el('div', { role: 'tablist', 'aria-label': label, className: 'tabs' }, ...buttons),
    el('div', { className: 'sheet-tab-panels' }, ...panels));
}
