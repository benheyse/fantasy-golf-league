// The season's full schedule, read only: every event, posted or not, with its type and planned prizes.
import { fullSchedule, plannedPrizes } from '../data.js';
import { el, messageRow, num } from '../ui.js';

const TYPES = { cut: 'Cut', no_cut: 'No Cut', mini_cut: 'Mini Cut' };
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

// Short dates so the table fits a phone: "Jan 15–18", or "Jan 29–Feb 1" across months.
function days(start, end) {
  const part = (d, o) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${part(start, { month: 'short', day: 'numeric' })}–${part(end, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
}
// "1st $150" (kept on one line). A blank amount shows as TBD.
const prize = (p) => `${ORDINAL[p.place - 1]} ${p.amount === null ? 'TBD' : `$${num(p.amount)}`}`;

export default async function schedule({ year }) {
  const [events, prizes] = await Promise.all([fullSchedule(year), plannedPrizes(year)]);
  if (!events.length) return [el('p', { className: 'message' }, 'The schedule is not posted yet.')];
  const forEvent = (id) => prizes.filter((p) => p.event_id === id);
  const forSegment = (s) => prizes.filter((p) => p.event_id === null && p.segment === s);
  const columns = ['Event', 'Dates', 'Prizes'];
  const rows = events.flatMap((e, i) => {
    const paid = forEvent(e.id);
    const row = el('tr', {},
      // Numbered like the Events picker ("13. Masters"); no separate # column, so it fits a phone.
      el('td', { className: 'text t-cell' }, `${e.week}. ${e.name}`,
        ...(e.signature ? [el('span', { className: 'tag t-tag' }, 'Signature Event')] : [])),
      // The type sits under the dates so the table fits a phone.
      el('td', { className: 'text t-cell' }, days(e.start_date, e.end_date),
        el('span', { className: 'type t-tag' }, TYPES[e.cut_type] ?? '')),
      el('td', { className: 'text t-cell' }, ...(paid.length ? paid.map((p) => el('span', { className: 'prize' }, prize(p))) : ['–'])));
    // After a segment's last event, a row with that segment's prizes.
    const next = events[i + 1];
    if (e.segment === null || next?.segment === e.segment) return [row];
    const segmentPrizes = forSegment(e.segment).map(prize).join(' · ');
    return [row, messageRow(`End of Segment ${e.segment}${segmentPrizes ? ` · ${segmentPrizes}` : ''}`, columns.length)];
  });
  return [el('div', { className: 'table-wrap schedule' }, el('table', {},
    el('caption', { className: 't-heading' }, `${year} schedule`),
    el('thead', {}, el('tr', {}, ...columns.map((c) => el('th', { scope: 'col', className: 'text t-label' }, c)))),
    el('tbody', {}, ...rows)))];
}
