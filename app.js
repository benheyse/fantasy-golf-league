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
  // Other seasons, up to the current one (a season being set up stays hidden from the menu).
  ...Object.keys(config.seasons).filter((y) => Number(y) !== year && Number(y) <= config.currentSeason)
    .map((y) => ({ name: `${y} Season`, url: `../${y}/` })),
  ...config.pastSeasons.map((l) => ({ ...l, external: true })),
];
const tabs = Object.entries(pages).map(([key, [name]]) => el('a', { className: 't-tab', href: `#${key}` }, name));
const main = el('main', { id: 'main' });
// Down-arrow icon beside the Past Seasons badge.
const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
for (const [k, v] of Object.entries({ class: 'seasons-caret', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
  'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) caret.setAttribute(k, v);
caret.innerHTML = '<path d="M4 6l4 4 4-4"/>';

// Finished seasons get a badge with the year beside each page's first heading,
// so visitors notice they are looking at an old year. Active and upcoming seasons show none.
const complete = seasonStatus(year).then((s) => s === 'complete').catch(() => false);
// Two looks, set by config.seasonBadge: 'black' (golfer in a white circle) or 'green' (the original).
function seasonBadge() {
  if (config.seasonBadge === 'green') return el('span', { className: 'badge heading-badge t-badge' }, String(year));
  const golfer = el('span', { className: 'season-badge-tile' }, el('span', { className: 'season-badge-golfer' }));
  return el('span', { className: 'season-badge t-season-badge' },
    el('span', { className: 'season-badge-circle', 'aria-hidden': 'true' }, golfer), String(year));
}
function addBadge() {
  const heading = main.querySelector('caption, h2');
  if (!heading?.firstChild) return;
  // After the heading's own words (Events keeps its date line underneath).
  heading.insertBefore(seasonBadge(), heading.firstChild.nextSibling);
}

// A page may add one control to the title row (Events puts its picker there).
const heading1 = el('h1', { className: season.showTitle === false ? 'sr-only' : 't-title' }, config.leagueName);
const titleBlock = el('div', { className: 'inner title' }, heading1);
let titleExtra = null;
function setTitleExtra(node) {
  titleExtra?.remove();
  titleExtra = node ?? null;
  if (node) titleBlock.prepend(node);
  titleBlock.classList.toggle('title-with-picker', Boolean(node));
}

document.body.append(
  el('header', {}, el('div', { className: 'inner bar' },
    el('details', { className: 'seasons' },
      el('summary', { 'aria-label': 'Past seasons' }, el('span', { className: 'seasons-badge t-button' }, el('span', { className: 'seasons-icon', 'aria-hidden': 'true' })), caret),
      el('div', { className: 'menu' }, ...links.map((l) => el('a', { className: 't-menu', href: l.url,
        // Other websites (like the original 2026 site) open in a new tab; our own seasons stay in this tab.
        ...(l.external ? { target: '_blank', rel: 'noopener' } : {}) }, l.name))))),
    el('div', { className: 'inner page-nav' }, el('nav', { 'aria-label': 'Pages', className: 'tabs' }, ...tabs))),
  titleBlock,
);
// The Past Seasons menu closes on a tap or click anywhere outside it, or on Escape.
const seasonsMenu = document.querySelector('details.seasons');
document.addEventListener('click', (e) => { if (seasonsMenu.open && !seasonsMenu.contains(e.target)) seasonsMenu.open = false; });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && seasonsMenu.open) { seasonsMenu.open = false; seasonsMenu.querySelector('summary').focus(); }
});
if (season.notice) document.body.append(el('p', { className: 'inner notice t-small' }, season.notice));
document.body.append(main);

const go = (page, id) => { location.hash = `${page}/${id}`; };
let latest = 0;
let shown = null; // the page key on screen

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
  if (key !== shown) setTitleExtra(null); // a new page starts without the last page's title control
  shown = key;
  let content, title = null;
  try {
    // A page returns its content, or { title, content } to also put a control in the title row.
    const result = await pages[key][1]({ year, id, go });
    if (Array.isArray(result)) content = result;
    else ({ title, content } = result);
  } catch (error) {
    console.error(error);
    const retry = el('button', { type: 'button', className: 't-button' }, 'Try again');
    retry.addEventListener('click', show);
    content = [el('div', { className: 'message', role: 'alert' },
      el('p', {}, "We can't load the results right now. Please try again later."), retry)];
  }
  if (ticket !== latest) return;
  setTitleExtra(title);
  main.replaceChildren(...content);
  if (await complete && ticket === latest) addBadge();
}

addEventListener('hashchange', show);
show();
