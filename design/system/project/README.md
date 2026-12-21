A fantasy golf league's results site, read mostly on phones. It borrows the calm of a professional golf leaderboard: a white page, black type, thin gray rules, small capital column labels, a black season badge and the league blue for what the visitor picks or should notice. Data is the hero; decoration is almost absent.

## Content

- Plain, short words. Sentence case for headings and buttons ("Past Seasons" and page names are the exceptions: they are names).
- Teams appear by their DraftKings username, exactly as typed ("birdiehunter", not "Birdiehunter").
- Numbers: up to two decimals, no trailing zeros (535.5, not 535.50). Ties show a T: "T3".
- Dates as "Mar 26 – Mar 29". Separate facts on one line with " · ".
- Missing values are an en dash "–", never blank and never "0" unless the value really is zero.
- No emoji, no exclamation marks.

## Color

- `surface` for every background. `ink` for text, `ink-strong` for what must win (selected tab, totals, the close ✕, the scorecard rule), `ink-muted` for labels and secondary text, `ink-faint` only for unselected tabs and missed rows.
- Separate things with `line` hairlines, not boxes or shadows. A black `border-track` rule marks the selected tab and the top of each table.
- `accent` is for badges only: the small Winner badge in a lineup, and the spare green season badge, with `on-accent` text. Do not use it for links or buttons.
- `brand-blue` (the league blue, with `on-brand-blue` text or icons) marks the tile in the season badge, the active pill, the message rows inside tables, the Sub badge and W/D credit row in a lineup, the icon tiles on player panel cards and the tournament winner on Events.
- Shadows only on things that float: `shadow-menu`, `shadow-sheet`, `shadow-raised`. `scrim` dims the page behind the player panel.

## Badges

- Five kinds: Season, Winner, Sub, Manual and Major winner. Names, meanings, places and classes are in Assets > Badges (`assets/Badges/README.md`). Read it before changing any badge, and change only the one asked for.

## Type

- Two families: `sans` (Inter) for everything, and `script` (Dancing Script) only for the red "Signature Event" tag (`t-signature`). Every text element takes exactly one `t-*` style; nothing sets font size or weight any other way.
- Styles ending in `-wide` replace their base style on screens at least `breakpoint-wide` wide (for example `t-title` 28px becomes `t-title-wide` 40px). Design for the base (phone) style first.
- Capitals are a component choice (column labels, badge, scorecard labels), not a type style.

## Space, shape, layout

- Spacing tokens are named by their size in pixels (`space-16` is 16px). Use the scale; to change one spot alone, give it its own token rather than a one-off number.
- Pills (`radius-pill`) for every control; `radius-xl` for the player panel; small radii for the badge and menu.
- Content is at most `content-max` wide with `space-16` gutters on phones and `space-24` on wider screens.
- Phones first. Tables keep about four or five columns on a phone; anything more belongs in the PlayerPanel. Events is the one exception: its nine columns scroll sideways, with Pos, Player and Points first.

## Interaction

- Keyboard focus is a soft `focus-ring` halo `focus-width` wide; mouse clicks show none.
- Hover darkens pill borders to `line-strong` and rows to `surface-hover`.
- The player panel slides up on phones; menus and panels close on Esc, outside taps and page changes.

## Changing the system

- Change a value by editing its token; every place that uses it follows.
- Change a component's look in `components/bundle.css`, using tokens only (`var(--name)`), never typed colors or sizes. A value that has no token gets a new token first.
- Text styling lives only in the `t-*` styles. To make one element's text different, give it a different style, or add a new style.
- Component markup (class names) is shared with the live site; keep the classes the README of each component lists.
