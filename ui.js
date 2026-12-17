// Small building blocks shared by the pages.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

export const num = (value) =>
  value === null ? '–' : Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });

export function date(start, end) {
  const format = (d) => new Date(`${d}T00:00:00Z`)
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return start === end ? format(start) : `${format(start)} – ${format(end)}`;
}

// Adds the "T" to tied ranks.
export function tiedRanks(rows) {
  const count = {};
  for (const row of rows) count[row.rank] = (count[row.rank] ?? 0) + 1;
  return (row) => (count[row.rank] > 1 ? `T${row.rank}` : `${row.rank}`);
}

// columns: { label, get: row => text or node, type: 'rank' | 'move' | 'text' | 'number' | 'total',
//   labelStyle: type style for the header (default styles.label) }
// A column's get may return a node, text, or a list of them (e.g. a name plus badges).
// options.styles: type styles for { caption, label, cell } (default t-heading, t-label, t-cell).
// options.rowClass: row => class name. options.onOpen: row => void makes each row
// tappable; the 'text' column becomes a button so keyboards and screen readers can use it.
// options.total: { label, value } adds a last row with the list's total.
// options.line: { place, text, link? } adds a message row under the last row ranked at or above place.
const TABLE_STYLES = { caption: 't-heading', label: 't-label', cell: 't-cell' };
export function table(caption, columns, rows, { rowClass = () => '', onOpen, line, total, styles = {} } = {}) {
  const s = { ...TABLE_STYLES, ...styles };
  if (!rows.length) return el('p', { className: 'message' }, 'No results yet.');
  const kind = (column) => column.type ?? 'number';
  const cell = (column, row) => {
    const value = column.get(row);
    if (!onOpen || kind(column) !== 'text') return [value].flat();
    return [el('button', { type: 'button', className: 'row-open', 'aria-haspopup': 'dialog' }, ...[value].flat())];
  };
  return el('div', { className: 'table-wrap' }, el('table', {},
    el('caption', { className: s.caption }, ...[caption].flat()),
    el('thead', {}, el('tr', {}, ...columns.map((c) =>
      el('th', { scope: 'col', className: `${kind(c)} ${c.labelStyle ?? s.label}` }, ...[c.label].flat())))),
    el('tbody', {}, ...rows.flatMap((row, i) => {
      const tr = el('tr', { className: [rowClass(row), onOpen ? 'tappable' : ''].join(' ').trim() },
        ...columns.map((c) => el('td', { className: `${kind(c)} ${s.cell}` }, ...cell(c, row))));
      if (onOpen) tr.addEventListener('click', () => onOpen(row));
      const next = rows[i + 1];
      const lineHere = line && row.rank <= line.place && next && next.rank > line.place;
      return lineHere ? [tr, messageRow(line.text, columns.length, line.link)] : [tr];
    })),
    ...(total ? [el('tfoot', {}, el('tr', {},
      el('th', { scope: 'row', colSpan: columns.length - 1, className: `text ${s.cell}` }, total.label),
      el('td', { className: `total ${s.cell}` }, total.value)))] : []),
  ));
}

// A full-width message row inside a table, such as the paid or playoff line.
// link: optional { text, url } shown under the message.
export function messageRow(text, span, link) {
  const more = link ? [el('a', { className: 'line-link', href: link.url }, link.text)] : [];
  return el('tr', { className: 'line-row' }, el('td', { className: 'line t-line', colSpan: span }, text, ...more));
}

// label shows above the pill, e.g. "Select Event".
export function picker(label, options, selected, onPick) {
  const select = el('select', { id: 'picker', className: 't-small' }, ...options.map(([value, text]) => el('option', { value }, text)));
  select.value = selected;
  select.addEventListener('change', () => onPick(select.value));
  return el('div', { className: 'field' },
    el('label', { className: 'sr-only', htmlFor: 'picker' }, label),
    el('span', { className: 'picker' }, select));
}

// A row of pill buttons; the pressed one is the one shown.
export function pills(label, options, selected, onPick) {
  return el('div', { className: 'pills', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
    const pill = el('button', { type: 'button', className: 'pill t-pill', 'aria-pressed': String(String(value) === String(selected)) }, text);
    pill.addEventListener('click', () => onPick(value));
    return pill;
  }));
}

// Places gained or lost since the last event: green ↑4, red ↓2, or a gray dash for no change.
export function moveMark(n) {
  if (!n) return el('span', {}, el('span', { 'aria-hidden': 'true' }, '–'), el('span', { className: 'sr-only' }, 'No change'));
  return el('span', { className: n > 0 ? 'up' : 'down' }, el('span', { 'aria-hidden': 'true' }, `${n > 0 ? '↑' : '↓'}${Math.abs(n)}`),
    el('span', { className: 'sr-only' }, `${n > 0 ? 'Up' : 'Down'} ${Math.abs(n)}`));
}

// Movement column for a table.
// change: { member: number } from data.js movement(); missing = no earlier event.
export function moveColumn(change) {
  return {
    label: [el('span', { 'aria-hidden': 'true' }, '↑↓'), el('span', { className: 'sr-only' }, 'Movement since last week')],
    labelStyle: 't-label-arrows',
    type: 'move',
    get: (r) => moveMark(change[r.member]),
  };
}
