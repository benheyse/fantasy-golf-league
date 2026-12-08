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

// columns: { label, get: row => text, type: 'text' | 'number' | 'total' }
// options.rowClass: row => class name. options.onOpen: row => void makes each row
// tappable; the 'text' column becomes a button so keyboards and screen readers can use it.
export function table(caption, columns, rows, { rowClass = () => '', onOpen } = {}) {
  if (!rows.length) return el('p', { className: 'message' }, 'No results yet.');
  const kind = (column) => column.type ?? 'number';
  const cell = (column, row) => {
    const value = column.get(row);
    if (!onOpen || kind(column) !== 'text') return value;
    return el('button', { type: 'button', className: 'row-open', 'aria-haspopup': 'dialog' }, value);
  };
  return el('div', { className: 'table-wrap' }, el('table', {},
    el('caption', { className: 't-heading' }, caption),
    el('thead', {}, el('tr', {}, ...columns.map((c) =>
      el('th', { scope: 'col', className: `${kind(c)} t-label` }, c.label)))),
    el('tbody', {}, ...rows.map((row) => {
      const tr = el('tr', { className: [rowClass(row), onOpen ? 'tappable' : ''].join(' ').trim() },
        ...columns.map((c) => el('td', { className: `${kind(c)} t-cell` }, cell(c, row))));
      if (onOpen) tr.addEventListener('click', () => onOpen(row));
      return tr;
    })),
  ));
}

export function picker(label, options, selected, onPick) {
  const select = el('select', { className: 't-small' }, ...options.map(([value, text]) => el('option', { value }, text)));
  select.value = selected;
  select.addEventListener('change', () => onPick(select.value));
  return el('label', { className: 'picker t-button' }, label, select);
}
