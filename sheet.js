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

// A titled list of [label, value] rows, styled like a golf scorecard.
export function detailList(title, items) {
  return el('section', { className: 'sheet-section' },
    el('h3', { className: 't-sheet-heading' }, title),
    el('dl', { className: 'details' }, ...items.flatMap(([label, value]) =>
      [el('dt', { className: 't-detail-label' }, label), el('dd', { className: 't-body' }, value)])));
}
