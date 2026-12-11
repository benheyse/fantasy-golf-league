// Draws the page frame and shows the chosen page.
// Addresses look like: /2026/#standings, /2026/#events/12
import config from './config.js';
import { el } from './ui.js';
import { seasonStatus } from './data.js';
import standings from './pages/standings.js';
import segments from './pages/segments.js';
import events from './pages/events.js';
import schedule from './pages/schedule.js';
import rules from './pages/rules.js';

const pages = {
  standings: ['Standings', standings],
  segments: ['Segments', segments],
  events: ['Events', events],
  schedule: ['Schedule', schedule],
  rules: ['Rules', rules],
};
const year = Number(document.documentElement.dataset.season);
const season = config.seasons[year] ?? {};

document.title = `${config.leagueName} ${year}`;

const links = [
  ...Object.keys(config.seasons).filter((y) => Number(y) !== year)
    .map((y) => ({ name: `${y} season`, url: `../${y}/` })),
  ...config.pastSeasons,
];
const tabs = Object.entries(pages).map(([key, [name]]) => el('a', { className: 't-tab', href: `#${key}` }, name));
const main = el('main', { id: 'main' });
// Down-arrow icon beside the Past Seasons badge.
const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
for (const [k, v] of Object.entries({ class: 'seasons-caret', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
  'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) caret.setAttribute(k, v);
caret.innerHTML = '<path d="M4 6l4 4 4-4"/>';

// The season badge shows only on finished seasons, so visitors notice they are looking at an old year.
const badge = el('p', { className: 'badge t-badge', hidden: true }, `${year} Season`);
seasonStatus(year).then((s) => { badge.hidden = s !== 'complete'; }).catch(() => {});

document.body.append(
  el('header', {}, el('div', { className: 'inner bar' },
    el('details', { className: 'seasons' },
      el('summary', { 'aria-label': 'Past seasons' }, el('span', { className: 'seasons-badge t-button' }, 'PS'), caret),
      el('div', { className: 'menu' }, ...links.map((l) => el('a', { className: 't-menu', href: l.url }, l.name))))),
    el('div', { className: 'inner page-nav' }, el('nav', { 'aria-label': 'Pages', className: 'tabs' }, ...tabs))),
  el('div', { className: 'inner title' },
    badge,
    el('h1', { className: season.showTitle === false ? 'sr-only' : 't-title' }, config.leagueName)),
);
if (season.notice) document.body.append(el('p', { className: 'inner notice t-small' }, season.notice));
document.body.append(main);

const go = (page, id) => { location.hash = `${page}/${id}`; };
let latest = 0;

async function show() {
  document.querySelector('details').open = false;
  const ticket = ++latest; // ignore slow answers for a page the visitor already left
  const [asked, id] = location.hash.slice(1).split('/');
  const key = Object.hasOwn(pages, asked) ? asked : 'standings';
  for (const tab of tabs) {
    if (tab.hash === `#${key}`) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  main.replaceChildren(el('p', { className: 'message', role: 'status' }, 'Loading…'));
  let content;
  try {
    content = await pages[key][1]({ year, id, go });
  } catch (error) {
    console.error(error);
    const retry = el('button', { type: 'button', className: 't-button' }, 'Try again');
    retry.addEventListener('click', show);
    content = [el('div', { className: 'message', role: 'alert' },
      el('p', {}, "We can't load the results right now. Please try again later."), retry)];
  }
  if (ticket === latest) main.replaceChildren(...content);
}

addEventListener('hashchange', show);
show();
